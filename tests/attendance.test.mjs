import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCommand, initialWorkspace, viewFor } from "../src/lib/server/commands.ts";
import { restoreData } from "../src/lib/features/workforce/workforce.model.ts";
import { attendanceInput, localDate, parseAttendanceInput } from "../src/lib/features/workforce/workspace-time.ts";
import { workedMinutes, openAttendance } from "../src/lib/features/attendance/attendance.model.ts";

const admin = {id:1,email:"admin@example.test",role:"admin",employeeId:null};
const employee = {id:2,email:"employee@example.test",role:"employee",employeeId:1};
const other = {id:3,email:"other@example.test",role:"employee",employeeId:3};
const start = new Date("2027-01-05T03:30:15.123Z"); // 09:00 IST
const end = new Date("2027-01-05T12:00:15.123Z");
const day = "2027-01-05";
const fixture = () => ({...initialWorkspace(true), attendance: [], attendanceCorrections: [], leave: []});
const run = (data, actor, command, now = start) => applyCommand(data, actor, command, undefined, now);
const correct = (data, overrides = {}) => ({
    kind: "correctAttendance", employeeId: 1, date: day, status: "present",
    checkIn: "2027-01-05T09:00", checkOut: "2027-01-05T17:30",
    expected: JSON.stringify(data.attendance.find(a => a.employeeId === 1 && a.date === day) ?? null),
    ...overrides,
});

test("workspace dates respect IST midnight and reject malformed correction times", () => {
    assert.equal(localDate(new Date("2027-01-04T18:29:59Z")), "2027-01-04");
    assert.equal(localDate(new Date("2027-01-04T18:30:00Z")), day);
    assert.equal(attendanceInput(start.toISOString()), "2027-01-05T09:00");
    assert.equal(parseAttendanceInput("2027-01-05T09:00"), "2027-01-05T03:30:00.000Z");
    assert.equal(parseAttendanceInput("2027-02-30T09:00"), null);
    assert.equal(parseAttendanceInput("2027-01-05T25:00"), null);
});

test("check-in reuses admin-marked remote status; checkout stores the actual server time", () => {
    const data = fixture();
    data.attendance.push({ employeeId: 1, date: day, status: "remote" });
    run(data, employee, {kind:"checkIn"});
    assert.equal(data.attendance.length,1);
    assert.deepEqual(data.attendance[0],{employeeId:1,date:day,status:"remote",checkInAt:start.toISOString()});
    assert.throws(() => run(data,employee,{kind:"checkIn"}), {status:409});
    run(data, employee, {kind:"checkOut"}, end);
    assert.equal(data.attendance[0].checkOutAt,end.toISOString());
    assert.equal(workedMinutes(data.attendance[0]),510);
    assert.equal(workedMinutes(data.attendance[0],start.getTime()),510);
    assert.throws(() => run(data,employee,{kind:"checkOut"},end), {status:409});
    assert.throws(() => run(data,employee,{kind:"checkIn"},end), {status:409});
});

test("self-service cannot punch for another employee or provide arbitrary times", () => {
    const data = fixture();
    assert.throws(() => run(data,admin,{kind:"checkIn"}), {status:403});
    assert.throws(() => run(data,employee,{kind:"checkIn",employeeId:3}), {status:400});
    assert.throws(() => run(data,employee,{kind:"checkIn",checkInAt:"2000-01-01"}), {status:400});
    assert.throws(() => run(data,employee,{kind:"checkOut"}), {status:409});
    run(data,employee,{kind:"checkIn"});
    assert.equal(viewFor(data,other).attendance.length,0);
    assert.throws(() => run(data,employee,{kind:"setAttendance",employeeId:3,date:day,status:"present"}), {status:403});
    data.employees[0].status = "inactive";
    assert.throws(() => run(data,employee,{kind:"checkOut"},end), {status:403});
});

test("an open record survives midnight; next-day check-in is allowed only after checkout", () => {
    const data = fixture();
    run(data,employee,{kind:"checkIn"},new Date("2027-01-05T17:30:00Z"));
    const next = new Date("2027-01-05T20:30:00Z");
    assert.throws(() => run(data,employee,{kind:"checkIn"},next),{status:409});
    run(data,employee,{kind:"checkOut"},next);
    assert.equal(data.attendance[0].date,day);
    assert.equal(workedMinutes(data.attendance[0]),180);
    run(data,employee,{kind:"checkIn"},new Date("2027-01-06T03:30:00Z"));
    assert.equal(openAttendance(data.attendance).date,"2027-01-06");
});

test("absence, approved leave and non-active status block check-in; admin quick changes preserve punches", () => {
    const data = fixture();
    data.attendance.push({employeeId:1,date:day,status:"absent"});
    assert.throws(() => run(data,employee,{kind:"checkIn"}),{status:409});
    data.attendance[0].status = "present";
    data.leave.push({id:1,employeeId:1,type:"annual",startDate:day,endDate:day,status:"approved",reason:"Sample"});
    assert.throws(() => run(data,employee,{kind:"checkIn"}),{status:409});
    data.leave = [];
    data.employees[0].status = "on-leave";
    assert.throws(() => run(data,employee,{kind:"checkIn"}),{status:409});
    data.employees[0].status = "active";
    run(data,employee,{kind:"checkIn"});
    run(data,admin,{kind:"setAttendance",employeeId:1,date:day,status:"remote"});
    assert.equal(data.attendance[0].checkInAt,start.toISOString());
    assert.throws(() => run(data,admin,{kind:"setAttendance",employeeId:1,date:day,status:"unmarked"}),{status:409});
});

test("correction requests cannot be impersonated or duplicated; admin resolution is atomic in command", () => {
    const data = fixture();
    assert.throws(() => run(data,employee,{kind:"requestAttendanceCorrection",date:"2027-01-06",reason:"Future"}),{status:400});
    assert.throws(() => run(data,employee,{kind:"requestAttendanceCorrection",date:day,reason:"Missing",employeeId:3}), {status:400});
    run(data,employee,{kind:"requestAttendanceCorrection",date:day,reason:"Missing check-out"});
    assert.throws(() => run(data,employee,{kind:"requestAttendanceCorrection",date:day,reason:"Duplicate"}),{status:409});
    const request = data.attendanceCorrections[0];
    assert.equal(viewFor(data,other).attendanceCorrections.length,0);
    assert.throws(() => run(data,employee,correct(data,{correctionId:request.id}),end),{status:403});
    assert.throws(() => run(data,admin,correct(data,{correctionId:request.id,checkOut:"2027-01-05T08:00"}),end),{status:400});
    assert.equal(request.status,"pending");
    assert.equal(data.attendance.length,0);
    run(data,admin,correct(data,{correctionId:request.id}),end);
    assert.equal(request.status,"resolved");
    assert.equal(request.resolvedAt,end.toISOString());
    assert.equal(workedMinutes(data.attendance[0]),510);
    assert.equal(restoreData(JSON.stringify(data)).attendanceCorrections[0].status,"resolved");
});

test("stale administrator corrections cannot overwrite recent punches; unchanged timestamps retain precision", () => {
    const data = fixture();
    const stale = correct(data);
    run(data,employee,{kind:"checkIn"});
    assert.throws(() => run(data,admin,stale,end),{status:409});
    run(data,employee,{kind:"checkOut"},end);
    run(data,admin,correct(data,{status:"remote"}),end);
    assert.equal(data.attendance[0].checkInAt,start.toISOString());
    assert.equal(data.attendance[0].checkOutAt,end.toISOString());
    assert.equal(data.attendance[0].status,"remote");
    assert.throws(() => run(data,admin,correct(data,{checkOut:"2027-01-05T18:00"}),end),{status:400});
});

test("dismissed corrections leave attendance unchanged; old workspace documents remain readable", () => {
    const data = fixture();
    delete data.attendanceCorrections;
    const migrated = restoreData(JSON.stringify(data));
    assert.deepEqual(migrated.attendanceCorrections,[]);
    run(migrated,employee,{kind:"requestAttendanceCorrection",date:day,reason:"Test"});
    const request = migrated.attendanceCorrections[0];
    run(migrated,admin,{kind:"dismissAttendanceCorrection",id:request.id},end);
    assert.equal(request.status,"dismissed");
    assert.equal(migrated.attendance.length,0);
    assert.throws(() => run(migrated,admin,{kind:"dismissAttendanceCorrection",id:request.id},end),{status:409});
});
