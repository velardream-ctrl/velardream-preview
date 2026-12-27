import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {fork} from "node:child_process";
import {once} from "node:events";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createD1LoginThrottle,purgeExpiredLoginThrottle,LOGIN_THROTTLE_QA_SCHEMA} from "./d1-store.mjs";
function binding(db){return {prepare(sql){return {bind(...args){return {first:async()=>db.prepare(sql).get(...args)??null,run:async()=>({meta:{changes:db.prepare(sql).run(...args).changes}})}}}}}}
function open(path=":memory:"){const db=new DatabaseSync(path);db.exec(LOGIN_THROTTLE_QA_SCHEMA);return {db,binding:binding(db),close:()=>db.close()}}
const secret=Buffer.alloc(32,7);
test("source and pair budgets reserve atomically without persisting identifiers",async()=>{
 const s=open();try{let n=0;const check=createD1LoginThrottle({db:s.binding,secret,sourceLimit:3,pairLimit:2,clock:()=>1000,id:()=>"id-"+(++n)});
  assert.equal((await check({source:"synthetic-A",account:"User-1"})).allowed,true);
  assert.equal((await check({source:"synthetic-A",account:"user-1"})).allowed,true);
  assert.equal((await check({source:"synthetic-A",account:"user-1"})).allowed,false);
  assert.equal((await check({source:"synthetic-A",account:"user-2"})).allowed,true);
  assert.equal((await check({source:"synthetic-A",account:"user-3"})).allowed,false);
  assert.equal((await check({source:"synthetic-B",account:"user-2"})).allowed,true);
  const rows=s.db.prepare("SELECT source_key,pair_key FROM login_throttle_events").all();
  assert.equal(rows.length,4);assert(rows.every(r=>!JSON.stringify(r).includes("synthetic-")&&!JSON.stringify(r).includes("user-")));
 }finally{s.close()}
});
test("fixed-window boundary starts a fresh budget",async()=>{
 const s=open();try{let now=59999;const check=createD1LoginThrottle({db:s.binding,secret,sourceLimit:1,pairLimit:1,clock:()=>now});
  assert.equal((await check({source:"s",account:"a"})).allowed,true);assert.equal((await check({source:"s",account:"a"})).allowed,false);
  now=60000;assert.equal((await check({source:"s",account:"a"})).allowed,true);
 }finally{s.close()}
});
test("eight independent processes cannot exceed the pair budget",{timeout:15000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),"d1-throttle-qa-")),path=join(dir,"qa.db");open(path).close();const children=[];
 try{for(let i=0;i<8;i++)children.push(fork(new URL("./worker.mjs",import.meta.url),[path],{stdio:["ignore","ignore","ignore","ipc"]}));
  await Promise.all(children.map(async c=>assert.equal((await once(c,"message"))[0],"ready")));
  const replies=children.map(c=>once(c,"message")),exits=children.map(c=>once(c,"exit"));children.forEach(c=>c.send("go"));
  const results=await Promise.all(replies);assert.equal(results.filter(([x])=>x.allowed).length,1);
  for(const [code] of await Promise.all(exits))assert.equal(code,0);
  const s=open(path);try{assert.equal(s.db.prepare("SELECT COUNT(*) n FROM login_throttle_events").get().n,1)}finally{s.close()}
 }finally{children.forEach(c=>c.kill());rmSync(dir,{recursive:true,force:true})}
});
test("cleanup is capped at 100 and keeps unexpired events",async()=>{
 const s=open();try{const ins=s.db.prepare("INSERT INTO login_throttle_events VALUES(?,?,?,?)");for(let i=0;i<250;i++)ins.run("old-"+i,"s","p",0);ins.run("live","s2","p2",2000);
  assert.equal(await purgeExpiredLoginThrottle(s.binding,1000,100),100);
  assert.equal(s.db.prepare("SELECT COUNT(*) n FROM login_throttle_events WHERE expires_at<=1000").get().n,150);
  assert.equal(s.db.prepare("SELECT COUNT(*) n FROM login_throttle_events WHERE id='live'").get().n,1);
 }finally{s.close()}
});
test("invalid inputs and database failures fail closed",async()=>{
 const s=open();try{const check=createD1LoginThrottle({db:s.binding,secret,clock:()=>1000});
  for(const input of [{source:"",account:"a"},{source:"x".repeat(129),account:"a"},{source:"a",account:""},{source:"a",account:"a\n"}])assert.deepEqual(await check(input),{allowed:false});
  assert.deepEqual(await createD1LoginThrottle({db:{prepare(){throw Error("offline")}},secret,clock:()=>1000})({source:"s",account:"a"}),{allowed:false});
 }finally{s.close()}
});
