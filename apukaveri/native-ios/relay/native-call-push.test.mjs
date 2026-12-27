import { EventEmitter } from "node:events";
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createServer, connect } from "node:http2";
import { generateKeyPairSync, verify } from "node:crypto";
import { nativeCallDeviceAPI, notifyNativeCall, purgeNativeDevices } from "../../server/native-call-push.mjs";
import { makeSandboxVoipSender } from "./apns.mjs";

const host="apukaveri-calls-qa-1212.velardream.workers.dev";
const id="2ce14e45-2273-4f83-9350-0a3149173b46";
const token="12".repeat(32);

test("authenticated sandbox registration, encrypted storage, callee-only delivery and revocation",async()=>{
 const db=new DatabaseSync(":memory:");try{
 db.exec(readFileSync(new URL("../migrations/native-voip-devices.qa.sql",import.meta.url),"utf8"));
 db.exec("CREATE TABLE tokens(hash TEXT,user INTEGER,purpose TEXT,expires INTEGER);CREATE TABLE pilot_calls(id TEXT,callee INTEGER,caller INTEGER,caller_session TEXT,state TEXT,expires INTEGER);");
 const now=Date.now(), expires=now+45000;
 db.prepare("INSERT INTO tokens VALUES ('s1',101,'session',?),('s2',102,'session',?)").run(expires,expires);
 db.prepare("INSERT INTO pilot_calls VALUES (?,101,102,'s2','ringing',?)").run(id,expires);
 const sql=(q,...p)=>{const s=db.prepare(q);return {first:async()=>s.get(...p),run:async()=>({meta:s.run(...p)}),all:async()=>({results:s.all(...p)})};};
 const sent=[];
 const env={invitationPilot:true,NATIVE_VOIP_ENABLED:"true",NATIVE_VOIP_HOST:host,NATIVE_VOIP_DEVICE_KEY:Buffer.alloc(32,34).toString("base64"),NATIVE_VOIP_RELAY:{fetch:async r=>{assert.equal(new URL(r.url).host,"voip-relay.internal");sent.push(await r.json());return new Response(null,{status:200});}}};
 const url=new URL("https://"+host);
 const req={path:"/api/calls/native/register",post:true,b:{token},user:{id:101,pilot_role:"customer"},sql,json:(x,status=200)=>({x,status}),now,env,session:"s1",url};
 assert.equal((await nativeCallDeviceAPI({...req,url:new URL("https://apukaveri.com")})).status,404);
 assert.equal((await nativeCallDeviceAPI({...req,session:null})).status,404);
 assert.equal((await nativeCallDeviceAPI({...req,b:{token:"https://other.invalid"}})).status,400);
 assert.equal((await nativeCallDeviceAPI(req)).status,200);
 const row=db.prepare("SELECT * FROM native_voip_devices").get();
 assert.notEqual(row.token_hash,token);assert(!row.token_encrypted.includes(token));
 assert.equal((await nativeCallDeviceAPI({...req,user:{id:102,pilot_role:"helper"},session:"s2"})).status,409);
 await notifyNativeCall({env,url,sql,callee:102,id,mode:"video",expires});assert.equal(sent.length,0);
 await notifyNativeCall({env,url,sql,callee:101,id,mode:"video",expires});
 assert.deepEqual(sent,[{token,payload:{type:"apukaveri.incoming_call.v1",call_id:id,mode:"video",expires_at_ms:String(expires)}}]);
 db.exec("UPDATE pilot_calls SET state='cancelled'");
 await notifyNativeCall({env,url,sql,callee:101,id,mode:"video",expires});assert.equal(sent.length,1);
 db.exec("DELETE FROM tokens WHERE hash='s1'");await purgeNativeDevices(sql,now);
 assert.equal(db.prepare("SELECT COUNT(*) AS n FROM native_voip_devices").get().n,0);
 }finally{db.close();}
});

test("APNs relay uses HTTP/2, valid ES256 signature, no stale or private payload",async()=>{
 const server=createServer(), captured=[];
 server.on("stream",(stream,headers)=>{
  let data="";stream.setEncoding("utf8");stream.on("data",chunk=>data+=chunk);
  stream.on("end",()=>{captured.push({headers,data});stream.respond({":status":200});stream.end();});
 });
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const now=1800000000000;
 const {privateKey, publicKey}=generateKeyPairSync("ec",{namedCurve:"prime256v1"});
 const snd=makeSandboxVoipSender({teamId:"TESTTEAM00",keyId:"TESTKEY000",bundleId:"dev.apukaveri.sandbox",privateKey:privateKey.export({type:"pkcs8",format:"pem"}),now:()=>now,connectAPNs:host=>{assert.equal(host,"https://api.sandbox.push.apple.com");return connect("http://127.0.0.1:"+server.address().port);}});
 try{
  const payload={type:"apukaveri.incoming_call.v1",call_id:id,mode:"audio",expires_at_ms:String(now+45000),name:"must not be included"};
  assert.equal((await snd.send({token,payload:{...payload,expires_at_ms:String(now)}})).status,400);
  assert.equal((await snd.send({token,payload})).status,200);
  assert.equal((await snd.send({token,payload})).status,200);
  const a=captured[0],h=a.headers;
  assert.equal(h[":path"],"/3/device/"+token);assert.equal(h["apns-topic"],"dev.apukaveri.sandbox.voip");assert.equal(h["apns-push-type"],"voip");assert.equal(h["apns-expiration"],"0");
  assert.equal(h.authorization,captured[1].headers.authorization);
  const [oh,op,sig]=h.authorization.slice(7).split(".");
  assert(verify("sha256",Buffer.from(oh+"."+op),{key:publicKey,dsaEncoding:"ieee-p1363"},Buffer.from(sig,"base64url")));
  assert.deepEqual(Object.keys(JSON.parse(a.data)),["aps","type","call_id","mode","expires_at_ms"]);
 }finally{snd.close();await new Promise(resolve=>server.close(resolve));}
});

test("replayed calls stop at the exact expiry without a second transport request",async()=>{
 let clock=1800000000000, requests=0;
 const {privateKey}=generateKeyPairSync("ec",{namedCurve:"prime256v1"});
 const snd=makeSandboxVoipSender({teamId:"TESTTEAM00",keyId:"TESTKEY000",bundleId:"dev.apukaveri.sandbox",privateKey:privateKey.export({type:"pkcs8",format:"pem"}),now:()=>clock,connectAPNs:()=>{
   const session=new EventEmitter();
   session.close=()=>{};
   session.request=()=>{
     requests++;
     const stream=new EventEmitter();
     stream.setEncoding=()=>{};
     stream.close=()=>{};
     stream.end=()=>queueMicrotask(()=>{stream.emit("response",{":status":200});stream.emit("end");});
     return stream;
   };
   return session;
 }});
 try{
   const payload={type:"apukaveri.incoming_call.v1",call_id:id,mode:"audio",expires_at_ms:String(clock+120001)};
   assert.equal((await snd.send({token,payload})).status,400);
   assert.equal(requests,0);
   clock++;
   assert.equal((await snd.send({token,payload})).status,200);
   assert.equal(requests,1);
   clock=Number(payload.expires_at_ms);
   assert.equal((await snd.send({token,payload})).status,400);
   clock++;
   assert.equal((await snd.send({token,payload})).status,400);
   assert.equal(requests,1);
 }finally{snd.close();}
});
