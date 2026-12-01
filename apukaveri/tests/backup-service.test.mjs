import test from "node:test";
import assert from "node:assert/strict";
import {backupService,exportDatabase,startBackup} from "../server/backup-service.mjs";
import {database} from "../server/local.mjs";
import worker,{password} from "../server/worker.mjs";
function mock(){
 const objects=new Map(),jobs=new Map();
 const bucket={
  async put(k,v,o={}){if(o.onlyIf&&objects.has(k))return null;const value=typeof v==="string"?v:await new Response(v).text();const obj={key:k,size:Buffer.byteLength(value),etag:"synthetic-etag",value,json:async()=>JSON.parse(value)};objects.set(k,obj);return obj;},
  async get(k){return objects.get(k)||null;},async head(k){return objects.get(k)||null;},async delete(k){objects.delete(k);},
  async list({prefix}){return {objects:[...objects.values()].filter(x=>x.key.startsWith(prefix)),truncated:false};}
 };
 const env={BACKUP_BUCKET:bucket,BACKUP_WORKFLOW:{async create({id}){jobs.set(id,"queued");return {id};},async get(id){return {status:async()=>({status:jobs.get(id)||"unknown"})};}},CF_ACCOUNT_ID:"a".repeat(32),CF_DATABASE_ID:"00000000-0000-4000-8000-000000000001",D1_EXPORT_TOKEN:"synthetic-qa-token-not-real-123456",APP_SOURCE_REVISION:"b".repeat(40)};
 return {env,objects};
}
test("private export writes SQL and completion manifest; list never returns the SQL or signed URL",async()=>{
 const {env,objects}=mock();const id=await startBackup(env,1796126400000);let calls=0;
 const sql="CREATE TABLE example(x); INSERT INTO example VALUES(1);";
 const fetcher=async(url,options)=>{
  if(String(url).includes("api.cloudflare.com")){
   calls++;assert.equal(options.headers.Authorization,"Bearer "+env.D1_EXPORT_TOKEN);
   assert.equal(JSON.parse(options.body).output_format,"polling");
   if(calls===1)return Response.json({success:true,result:{at_bookmark:"synthetic-bookmark"}});
   assert.equal(JSON.parse(options.body).current_bookmark,"synthetic-bookmark");
   return Response.json({success:true,result:{status:"complete",at_bookmark:"synthetic-bookmark",result:{signed_url:"https://example.invalid/signed-export"}}});
  }
  assert.equal(String(url),"https://example.invalid/signed-export");assert.equal(options.headers,undefined);
  return new Response(sql);
 };
 const m=await exportDatabase(env,id,{fetcher,wait:async()=>{}});
 assert.equal(m.database_bytes,Buffer.byteLength(sql));assert.equal(m.restore_verified,false);assert.equal(m.source_revision,env.APP_SOURCE_REVISION);
 assert.equal(objects.get("apukaveri/d1/"+id+".sql").value,sql);
 assert.equal(objects.has("apukaveri/d1/export.lock"),false);
 const list=await (await backupService(new Request("https://backup.internal/list"),env)).json();assert.equal(list.items.length,1);assert.equal(list.items[0].id,id);assert.ok(!JSON.stringify(list).includes("signed-export"));assert.ok(!JSON.stringify(list).includes(sql));
 const status=await (await backupService(new Request("https://backup.internal/status?id="+id),env)).json();assert.equal(status.state,"saved");
 assert.equal((await backupService(new Request("https://backup.internal/list"),{})).status,503);
 assert.equal((await backupService(new Request("https://backup.internal/restore",{method:"POST"}),env)).status,404);
});
test("failed export has no completion manifest and concurrent export is blocked",async()=>{
 const {env,objects}=mock(),id="ak-backup-1796126400000";
 await assert.rejects(exportDatabase(env,id,{fetcher:async()=>new Response("",{status:500}),wait:async()=>{}}),/backup_export_failed/);
 assert.equal(objects.has("apukaveri/d1/"+id+".json"),false);assert.equal(objects.has("apukaveri/d1/export.lock"),false);
 await env.BACKUP_BUCKET.put("apukaveri/d1/export.lock","other");await assert.rejects(exportDatabase(env,id,{fetcher:async()=>{throw Error("must not fetch");}}),/backup_busy/);
});
test("only owner can request backup; missing private binding fails closed",async()=>{
 const db=database(),origin="https://pilot.example.invalid",secret="qa-backup-owner-secret-1234567890",pass="qa-backup-staff-password-1234",env={MODE:"synthetic",DB:db,invitationPilot:true,PILOT_ADMIN_PASSWORD:secret};
 db.prepare("INSERT INTO accounts(id,email,password,verified,pilot_role,staff_role) VALUES(101,'demo-backup@example.invalid',?,1,'customer','admin')").bind(await password(pass,"backup-qa")).run();
 db.prepare("INSERT INTO profiles(user,alias) VALUES(101,'QA staff')").bind().run();
 const call=(path,body,cookie)=>worker.fetch(new Request(origin+"/api/"+path,{method:body===undefined?"GET":"POST",headers:{...(body===undefined?{}:{"Content-Type":"application/json",Origin:origin}),...(cookie?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})}),env);
 const cookie=r=>r.headers.get("Set-Cookie").split(";")[0];
 const owner=cookie(await call("admin/login",{password:secret})),staff=cookie(await call("admin/staff-login",{email:"demo-backup@example.invalid",password:pass}));
 assert.equal((await call("admin/backups",undefined,owner)).status,503);assert.equal((await call("admin/backups",undefined,staff)).status,403);assert.equal((await call("admin/backups")).status,401);
 let called=0;env.BACKUP_SERVICE={fetch:async(url)=>{called++;assert.ok(String(url).startsWith("https://backup.internal/"));return Response.json({id:"ak-backup-1796126400000",state:"queued"},{status:202});}};
 assert.equal((await call("admin/backups/create",{confirm:false},owner)).status,400);
 assert.equal((await call("admin/backups/create",{confirm:true},staff)).status,403);assert.equal(called,0);
 assert.equal((await call("admin/backups/create",{confirm:true},owner)).status,202);assert.equal(called,1);
});
