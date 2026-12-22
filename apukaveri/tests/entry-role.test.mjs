import test from "node:test";
import assert from "node:assert/strict";
import { database } from "../server/local.mjs";
import worker,{password} from "../server/worker.mjs";
test("portal login cannot authenticate an account of the other role",async()=>{
 const db=database(),origin="https://pilot.example.invalid",pass="qa-role-password-1234",env={MODE:"synthetic",DB:db,invitationPilot:true};
 for(const [id,role] of [[101,"customer"],[102,"helper"]]){
  db.prepare("INSERT INTO accounts(id,email,password,verified,pilot_role) VALUES(?,?,?,1,?)").bind(id,"demo-entry"+id+"@example.invalid",await password(pass,"role-"+id),role).run();
  db.prepare("INSERT INTO profiles(user) VALUES(?)").bind(id).run();
 }
 const request=(path,data,cookie)=>worker.fetch(new Request(origin+"/api/"+path,{method:data===undefined?"GET":"POST",headers:{...(data===undefined?{}:{"Content-Type":"application/json",Origin:origin}),...(cookie?{Cookie:cookie}:{})},...(data===undefined?{}:{body:JSON.stringify(data)})}),env);
 const sign=(id,role)=>request("login",{email:"demo-entry"+id+"@example.invalid",password:pass,role});
 for(const [id,role,other] of [[101,"customer","helper"],[102,"helper","customer"]]){
  const wrong=await sign(id,other);assert.equal(wrong.status,401);assert.equal(wrong.headers.get("Set-Cookie"),null);
  assert.equal((await sign(id,"owner")).status,401);
  const ok=await sign(id,role);assert.equal(ok.status,200);const cookie=ok.headers.get("Set-Cookie").split(";")[0];
  const me=await (await request("me",undefined,cookie)).json();assert.equal(me.id,id);assert.equal(me.pilot_role,role);
  assert.equal((await request("logout",{},cookie)).status,200);
  assert.equal((await request("me",undefined,cookie)).status,401);
 }
});