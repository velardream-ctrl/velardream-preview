import test from "node:test";
import assert from "node:assert/strict";
import {database} from "../server/local.mjs";
import worker,{password} from "../server/worker.mjs";

test("staff roles, protected owner, block, unblock and archival removal",async()=>{
 const db=database(),run=(q,...a)=>db.prepare(q).bind(...a).run(),one=(q,...a)=>db.prepare(q).bind(...a).first();
 const origin="https://pilot.example.invalid",secret="test-owner-secret-not-a-real-password-000",pass="test-user-password-000";
 const env={MODE:"synthetic",DB:db,invitationPilot:true,PILOT_ADMIN_PASSWORD:secret};
 const call=(path,body,cookie)=>worker.fetch(new Request(origin+"/api/"+path,{method:body===undefined?"GET":"POST",headers:{...(body===undefined?{}:{"Content-Type":"application/json",Origin:origin}),...(cookie?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})}),env);
 const cookie=async(path,body)=>{const r=await call(path,body);assert.equal(r.status,200,await r.clone().text());return r.headers.get("Set-Cookie").split(";")[0];};
 for(let i=101;i<=105;i++){
  run("INSERT INTO accounts(id,email,password,verified,pilot_role) VALUES(?,?,?,1,'helper')",i,"demo-staff"+i+"@example.invalid",await password(pass,"test-"+i));
  run("INSERT INTO profiles(user,alias,available,helper_bio,helper_experience) VALUES(?,?,1,'Synthetic helper introduction for browser and API tests','Synthetic test experience')",i,"Test "+i);
 }
 const owner=await cookie("admin/login",{password:secret}),access=await (await call("admin/access",undefined,owner)).json();
 assert.equal(access.role,"owner");
 const manage=(c,id,action)=>call("admin/users/manage",{id,action,reason:"QA test reason"},c);
 const regular=await cookie("login",{email:"demo-staff103@example.invalid",password:pass});
 assert.equal((await call("admin/users",undefined,regular)).status,401);
 assert.equal((await manage(owner,access.id,"block")).status,400);
 assert.equal((await manage(owner,101,"admin")).status,200);
 assert.equal((await manage(owner,102,"moderator")).status,200);
 const admin=await cookie("admin/staff-login",{email:"demo-staff101@example.invalid",password:pass});
 const mod=await cookie("admin/staff-login",{email:"demo-staff102@example.invalid",password:pass});
 assert.equal((await (await call("admin/access",undefined,admin)).json()).role,"admin");
 assert.equal((await (await call("admin/access",undefined,mod)).json()).role,"moderator");
 for(const c of [admin,mod]){
  assert.equal((await call("admin/report",undefined,c)).status,403);
  assert.equal((await call("admin/disputes/paid-decision",{id:1},c)).status,403);
  assert.equal((await manage(c,104,"admin")).status,403);
  assert.equal((await manage(c,access.id,"block")).status,403);
 }
 assert.equal((await manage(mod,101,"block")).status,403);
 assert.equal((await manage(mod,103,"delete")).status,403);
 assert.equal((await manage(mod,103,"block")).status,200);
 assert.equal(one("SELECT account_state FROM accounts WHERE id=103").account_state,"blocked");
 assert.equal(one("SELECT available FROM profiles WHERE user=103").available,0);
 assert.equal(one("SELECT COUNT(*) n FROM tokens WHERE user=103").n,0);
 assert.equal((await call("me",undefined,regular)).status,401);
 assert.equal((await call("login",{email:"demo-staff103@example.invalid",password:pass})).status,401);
 assert.equal((await manage(admin,103,"unblock")).status,200);
 assert.equal(one("SELECT available FROM profiles WHERE user=103").available,0);
 const fresh=await cookie("login",{email:"demo-staff103@example.invalid",password:pass});
 assert.equal((await call("me",undefined,fresh)).status,200);
 run("INSERT INTO test_wallet_entries(account,kind,cents,ref) VALUES(104,'topup',100,'qa-balance')");
 assert.equal((await manage(admin,104,"delete")).status,409);
 assert.equal((await manage(admin,105,"delete")).status,200);
 assert.equal(one("SELECT account_state FROM accounts WHERE id=105").account_state,"deleted");
 assert.equal((await manage(owner,105,"unblock")).status,403);
 assert.equal((await call("login",{email:"demo-staff105@example.invalid",password:pass})).status,401);
 assert.equal((await manage(owner,101,"none")).status,200);
 assert.equal((await call("admin/access",undefined,admin)).status,401);
 assert.equal((await call("admin/staff-login",{email:"demo-staff101@example.invalid",password:pass})).status,401);
 assert.ok(one("SELECT COUNT(*) n FROM events WHERE kind='account_moderation'").n>=6);
});
