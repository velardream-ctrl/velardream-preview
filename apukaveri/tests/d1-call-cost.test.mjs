import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {teamSchema} from "../server/admin-team.mjs";

const source=readFileSync(new URL("../server/call-signaling.mjs",import.meta.url),"utf8");
// Keep transport and key provisioning outside this local SQL regression.
const {callApi,purgeCalls}=Function("voiceKey",source.replace(/^import .*$/gm,"").replaceAll("export async function","async function")+"\nreturn {callApi,purgeCalls}")(async()=>true);
test("D1 schema reads, separate databases and call lifecycle",async()=>{
 const one=new DatabaseSync(":memory:"),two=new DatabaseSync(":memory:");
 const sql=db=>(q,...args)=>({
  first:()=>db.prepare(q).get(...args),all:()=>({results:db.prepare(q).all(...args)}),
  run:()=>({meta:db.prepare(q).run(...args)})
 });
 const a=sql(one),b=sql(two);
 const team="CREATE TABLE admin_team_credentials(account_id,enabled);CREATE TABLE admin_test_pairs(admin_id,customer,helper);CREATE TABLE admin_test_sessions(session_hash,admin_id,admin_session_hash);";
 const id="11111111-1111-1111-1111-111111111111";
 const request=(query,user,session,end=false)=>callApi({path:"/api/calls/"+(end?"end":"current"),post:end,b:{id},user:{id:user,pilot_role:user===1?"customer":"helper"},session,sql:query,env:{invitationPilot:true,CALLS_PILOT_ENABLED:"true"},now:100,json:(data,status=200)=>({data,status})});
 try{
  one.exec(team+`
   CREATE TABLE accounts(id,verified,pilot_role,account_state);
   CREATE TABLE tokens(user,hash,purpose,expires);
   CREATE TABLE orders(id,customer,provider,start,target,candidate,candidate_until,deleted_at,cancelled);
   CREATE TABLE profiles(user,alias);
   CREATE TABLE same_person_accounts(account_id,related_id);
   CREATE TABLE visible_pre_messages(order_id,helper);
   CREATE TABLE order_disputes(order_id,status);
   CREATE TABLE events(order_id,kind);
   CREATE TABLE pilot_calls(id,order_id,caller,callee,caller_session,callee_session,mode,state,created,expires,accepted,caller_video,callee_video,offer,answer);
   INSERT INTO accounts VALUES(1,1,'customer','active'),(2,1,'helper','active');
   INSERT INTO orders VALUES(7,1,2,500,NULL,NULL,NULL,NULL,0);
   INSERT INTO tokens VALUES(1,'a','session',500),(2,'b','session',500);
   INSERT INTO pilot_calls VALUES('${id}',7,1,2,'a',NULL,'audio','ringing',1,400,NULL,0,0,NULL,NULL);
  `);
  for(let i=12;i<263;i++)one.exec("CREATE TABLE pad"+i+"(v)");
  let visits=0;
  one.function("visit",x=>{visits++;return 1;});
  for(const name of ["admin_team_credentials","pilot_calls","pilot_calls"])
   one.prepare("SELECT 1 FROM sqlite_master WHERE visit(rowid) AND type='table' AND name=?").all(name);
  assert.equal(visits,789);
  visits=0;
  const counted=(q,...args)=>{
   assert.equal(/sqlite_master/i.test(q),false);
   return a(q.replace(" LIMIT 0"," WHERE visit(c.rowid) LIMIT 0"),...args);
  };
  assert.equal((await teamSchema(counted)).ready,true);
  assert.equal((await request(counted,2,"b")).data.call.incoming,true);
  assert.equal(visits,0);
  assert.equal((await request(a,1,"a")).data.call.incoming,false);
  assert.equal((await request(a,1,"wrong")).data.call,null);
  assert.equal((await request(a,3,"other")).data.call,null);
  assert.equal((await request(a,2,"b",true)).status,200);
  const state=()=>a("SELECT state FROM pilot_calls").first().state;
  assert.equal(state(),"declined");
  one.exec("UPDATE pilot_calls SET state='accepted',callee_session='b'");
  assert.equal((await request(a,1,"a",true)).status,200);
  assert.equal(state(),"ended");
  one.exec("UPDATE pilot_calls SET state='ringing',expires=100,offer='private'");
  await purgeCalls(a,100);
  assert.equal(state(),"missed");
  assert.equal(a("SELECT offer FROM pilot_calls").first().offer,null);
  assert.equal((await teamSchema(b)).ready,false);
  assert.equal((await request(b,2,"b")).status,503);
  assert.equal(await purgeCalls(b,100),false);
  two.exec(team);
  one.exec("DROP TABLE admin_team_credentials");
  assert.equal((await teamSchema(a)).partial,true);
  assert.equal((await teamSchema(b)).ready,true);
  const broken=()=>{throw Error("storage fault");};
  await assert.rejects(()=>teamSchema(broken),/storage fault/);
  await assert.rejects(()=>purgeCalls(broken,100),/storage fault/);
 }finally{one.close();two.close();}
});
