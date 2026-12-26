import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
const dir = mkdtempSync(join(tmpdir(), "vorn-http-"));
const port = "4180", origin = "http://127.0.0.1:" + port;
const child = spawn(process.execPath, ["build"], { env: { ...process.env, HOST:"127.0.0.1", PORT:port, ORIGIN:origin, VORN_DEMO_MODE:"1", VORN_DB_PATH:join(dir,"smoke.sqlite") }, stdio:["ignore","pipe","pipe"] });
let logs = ""; child.stdout.on("data",x=>logs+=x);child.stderr.on("data",x=>logs+=x);
const status = async (path, expected, cookie) => { const res=await fetch(origin+path,{redirect:"manual", headers:cookie?{cookie}:undefined});assert.equal(res.status,expected,path);return res; };
const form = (path, fields, cookie, requestOrigin=origin) => fetch(origin+path,{method:"POST",redirect:"manual",headers:{"content-type":"application/x-www-form-urlencoded",accept:"text/html",origin:requestOrigin,...(cookie?{cookie}:{})},body:new URLSearchParams(fields)});
const login = async (email,password) => {
    const res = await form("/login",{email,password});
    assert.equal(res.status,303,await res.text());
    const cookie=res.headers.getSetCookie().find(x=>x.startsWith("vorn_session="));
    assert.ok(cookie?.includes("HttpOnly"));
    assert.ok(cookie?.includes("SameSite=Lax"));
    return {cookie:cookie.split(";")[0],where:res.headers.get("location")};
};
const command=(cookie,body,requestOrigin=origin)=>fetch(origin+"/api/workforce",{method:"POST",headers:{"content-type":"application/json",origin:requestOrigin,cookie},body:JSON.stringify(body)});
try{
    for(let i=0;i<80;i++){try{if((await fetch(origin+"/login")).ok)break;}catch{} await new Promise(r=>setTimeout(r,100));}
    await status("/login",200);
    assert.equal((await status("/",303)).headers.get("location"),"/login");
    await status("/api/workforce",401);
    const invalid=await form("/login",{email:"admin@vorn.test",password:"wrong"});assert.equal(invalid.status,400);
    const a=await login("admin@vorn.test","VornDemo123!");
    const e=await login("arun@vorn.test","VornDemo123!");
    assert.equal(a.where,"/");assert.equal(e.where,"/employee");
    for(const path of ["/","/employees","/departments","/attendance","/leave","/coverage","/reports","/settings","/accounts","/account"]) {await status(path,200,a.cookie);console.log("Admin",path,"200");}
    const empHtml=await (await status("/employee",200,e.cookie)).text();assert.match(empHtml,/Welcome, Arun/);assert.doesNotMatch(empHtml,/Welcome, Priya/);
    for(const path of ["/","/employees","/accounts","/reports","/coverage"])assert.equal((await status(path,303,e.cookie)).headers.get("location"),"/employee");
    assert.equal((await status("/employee",303,a.cookie)).headers.get("location"),"/");
    const employeeResponse=await (await status("/api/workforce",200,e.cookie)).json();
    assert.equal("activity" in employeeResponse,false);
    const mine=employeeResponse.data;
    assert.equal(mine.employees.length,1);assert.ok(mine.attendance.every(r=>r.employeeId===mine.employees[0].id));
    assert.equal((await command(e.cookie,{kind:"removeEmployee",id:2})).status,403);
    assert.equal((await command(a.cookie,{kind:"removeEmployee",id:2},"https://evil.example")).status,403);
    assert.equal((await command(e.cookie,{kind:"addLeave",draft:{employeeId:2,type:"annual",startDate:"2030-01-01",endDate:"2030-01-02",reason:"Cross-user"}})).status,403);
    const created=await command(e.cookie,{kind:"addLeave",draft:{employeeId:1,type:"annual",startDate:"2030-01-01",endDate:"2030-01-02",reason:"Smoke test"}});
    assert.equal(created.status,200,await created.clone().text());const request=(await created.json()).data.leave.find(l=>l.reason==="Smoke test");
    assert.equal(request.status,"pending");
    const leaveHtml=await (await status("/leave",200,a.cookie)).text();
    assert.match(leaveHtml,/Decision history/);
    assert.match(leaveHtml,/Review impact/);
    const approval=await command(a.cookie,{kind:"decideLeave",id:request.id,decision:"approved"});
    assert.equal(approval.status,200);
    const afterApproval=await approval.json();
    assert.equal(afterApproval.activity[0].requestId,request.id);
    assert.equal(afterApproval.activity[0].event,"approved");
    const activity=(await (await status("/api/workforce",200,a.cookie)).json()).activity;
    assert.deepEqual(activity.filter(event=>event.requestId===request.id).map(event=>event.event),["approved","submitted"]);
    assert.equal((await (await status("/api/workforce",200,e.cookie)).json()).data.leave.find(l=>l.id===request.id).status,"approved");
    const provision=await form("/accounts?/create",{employeeId:"3",email:"rahul@vorn.test",password:"NewDemoPass123!"},a.cookie);
    assert.equal(provision.status,200,await provision.clone().text());assert.match(await provision.text(),/Employee account created/);
    const third=await login("rahul@vorn.test","NewDemoPass123!");
    assert.equal((await (await status("/api/workforce",200,third.cookie)).json()).data.employees[0].name,"Rahul");
    const logout=await form("/logout",{},third.cookie);assert.equal(logout.status,303);await status("/api/workforce",401,third.cookie);
    const newPassword=await form("/account",{current:"VornDemo123!",password:"AnotherDemo123!",confirm:"AnotherDemo123!"},e.cookie);assert.equal(newPassword.status,303,await newPassword.clone().text());
    await status("/api/workforce",401,e.cookie);
    const changed=await login("arun@vorn.test","AnotherDemo123!");assert.equal(changed.where,"/employee");
    console.log("HTTP smoke: Login, role separation, all admin pages, filtered employee data, protected APIs, leave approval, account provisioning, logout and password change passed.");
} catch(error){console.error(logs);throw error;}
finally{if(child.exitCode===null && child.signalCode===null){child.kill();await once(child,"exit");}rmSync(dir,{recursive:true,force:true});}
