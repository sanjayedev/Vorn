import { test } from "node:test";
import assert from "node:assert/strict";
import { Database } from "../src/lib/server/database.ts";
import { applyCommand, viewFor, initialWorkspace } from "../src/lib/server/commands.ts";
import { offsetDate } from "../src/lib/features/workforce/workforce.model.ts";
const admin = {id:1,email:"admin@example.test",role:"admin",employeeId:null};
const employee = {id:2,email:"arun@example.test",role:"employee",employeeId:1};
const draft = {employeeId:1,type:"annual",startDate:"2027-01-03",endDate:"2027-01-04",reason:"Sample"};
test("employee view filters roster, attendance and leave records, including inactive profiles", () => {
    const data = initialWorkspace(true);
    assert.equal(viewFor(data, employee).employees.length, 1);
    assert.ok(viewFor(data, employee).attendance.every(a => a.employeeId === 1));
    assert.ok(viewFor(data, employee).leave.every(l => l.employeeId === 1));
    assert.equal(viewFor(data, admin).employees.length, 8);
    data.employees[0].status = "inactive";
    assert.equal(viewFor(data, employee).employees.length, 0);
    assert.equal(viewFor(data, employee).attendance.length, 0);
});
test("employees cannot execute admin commands or impersonate another employee", () => {
    const data = initialWorkspace(true);
    assert.throws(() => applyCommand(data, employee, {kind:"removeEmployee",id:2}), {status:403});
    assert.throws(() => applyCommand(data, employee, {kind:"addLeave",draft:{...draft,employeeId:2}}), {status:403});
    assert.throws(() => applyCommand(data, employee, {kind:"decideLeave",id:2,decision:"approved"}), {status:403});
    assert.throws(() => applyCommand(data, employee, {kind:"cancelLeave",id:2}), {status:404});
});
test("employee request -> admin decision, and invalid requests are rejected", () => {
    const data = initialWorkspace(true);
    assert.equal(applyCommand(data, employee, {kind:"addLeave",draft}), "Leave request created.");
    const request = data.leave.at(-1);
    assert.equal(request.status,"pending");
    assert.equal(applyCommand(data, admin, {kind:"decideLeave",id:request.id,decision:"approved"}),"Leave approved.");
    assert.equal(viewFor(data,employee).leave.at(-1).status, "approved");
    assert.throws(() => applyCommand(data, employee, {kind:"cancelLeave",id:request.id}), {status:404});
    assert.throws(() => applyCommand(data, admin, {kind:"addEmployee",draft:{name:42}}), {status:400});
});
test("database authenticates both roles, revokes access on deactivation, and rejects default credentials in real mode", () => {
    const db = new Database(":memory:",true);
    try {
        assert.equal(db.login("arun@vorn.test","incorrect","127.0.0.1"),null);
        const a=db.login("admin@vorn.test","VornDemo123!","127.0.0.1");
        const b=db.login("arun@vorn.test","VornDemo123!","127.0.0.1");
        assert.equal(a.actor.role,"admin");
        assert.equal(b.actor.role,"employee");
        assert.equal(db.session(b.token).employeeId,1);
        assert.throws(()=>db.mutate(b.actor,{kind:"removeEmployee",id:2}),{status:403});
        db.mutate(b.actor,{kind:"addLeave",draft:{...draft,startDate:offsetDate(20),endDate:offsetDate(21)}});
        const request=db.view(a.actor).leave.at(-1);
        db.mutate(a.actor,{kind:"decideLeave",id:request.id,decision:"approved"});
        assert.equal(db.view(b.actor).leave.at(-1).status,"approved");
        db.mutate(a.actor,{kind:"editEmployee",id:1,draft:{...db.read().employees[0],status:"inactive"}});
        assert.equal(db.session(b.token),null);
        db.logout(a.token);
        assert.equal(db.session(a.token),null);
    } finally{db.close();}
    const real = new Database(":memory:",false,{email:"owner@example.test",password:"VeryPrivate123!"});
    try {
        assert.equal(real.read().employees.length,0);
        assert.equal(real.login("admin@vorn.test","VornDemo123!","127.0.0.1"),null);
        assert.equal(real.login("owner@example.test","VeryPrivate123!","127.0.0.1").actor.role,"admin");
    } finally{real.close();}
});

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("file-backed workspace survives restart and revoked accounts lose every session", () => {
    const root=mkdtempSync(join(tmpdir(),"vorn-db-test-"));
    const file=join(root,"test.sqlite");
    try {
        let db=new Database(file,true);
        const a=db.login("admin@vorn.test","VornDemo123!","127.0.0.1");
        db.createEmployeeAccount(a.actor,"rahul@vorn.test","DemoPassword123!",3);
        const b=db.login("rahul@vorn.test","DemoPassword123!","127.0.0.1");
        db.mutate(a.actor,{kind:"saveSettings",settings:{name:"Persisted workspace",pageSize:5}});
        db.mutate(b.actor,{kind:"checkIn"});
        db.mutate(b.actor,{kind:"checkOut"});
        const recorded = db.view(b.actor).attendance.find(r=>r.checkInAt);
        db.mutate(b.actor,{kind:"requestAttendanceCorrection",date:recorded.date,reason:"Persistence test"});
        db.close();
        db=new Database(file,true);
        try {
            assert.equal(db.read().settings.name,"Persisted workspace");
            assert.equal(db.session(b.token).employeeId,3);
            assert.ok(db.view(b.actor).attendance.find(r=>r.checkInAt && r.checkOutAt));
            assert.equal(db.view(b.actor).attendanceCorrections[0].reason,"Persistence test");
            db.revokeEmployee(db.session(a.token),b.actor.id);
            assert.equal(db.session(b.token),null);
            assert.equal(db.login("rahul@vorn.test","DemoPassword123!","127.0.0.1"),null);
        } finally {db.close();}
        assert.throws(()=>new Database(file,false,{email:"owner@example.test",password:"PrivatePassword123!"}), /separate database/);
    } finally {rmSync(root,{recursive:true,force:true});}
});

test("leave activity is transactional, admin-only and excludes reasons", () => {
    const db = new Database(":memory:", true);
    try {
        const a = db.login("admin@vorn.test","VornDemo123!","127.0.0.1").actor;
        const e = db.login("arun@vorn.test","VornDemo123!","127.0.0.1").actor;
        const response = db.mutate(e,{kind:"addLeave",draft:{...draft,startDate:offsetDate(20),endDate:offsetDate(21)}});
        assert.equal("activity" in response, false);
        assert.equal("activity" in db.snapshot(e), false);
        assert.throws(() => db.leaveActivity(e), {status:403});
        const request = db.view(e).leave.at(-1);
        assert.equal(db.leaveActivity(a)[0].event, "submitted");
        assert.equal(db.leaveActivity(a)[0].actorRole, "employee");
        assert.equal(db.leaveActivity(a)[0].requestId, request.id);
        assert.equal("reason" in db.leaveActivity(a)[0], false);
        const approval = db.mutate(a,{kind:"decideLeave",id:request.id,decision:"approved"});
        assert.equal(approval.activity[0].event, "approved");
        assert.equal(approval.activity[0].actorRole, "admin");
        assert.equal(approval.activity[0].requestId, request.id);
        assert.throws(() => db.mutate(a,{kind:"decideLeave",id:request.id,decision:"approved"}));
        assert.equal(db.leaveActivity(a).length, 2);
    } finally { db.close(); }
});
