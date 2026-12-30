// Test harness only. No imports from the application server or production configuration.
import {createServer} from "node:http";
import {DatabaseSync} from "node:sqlite";
import {createHash,randomBytes} from "node:crypto";
import {readFileSync} from "node:fs";
import {once} from "node:events";
const key=()=>randomBytes(32).toString("hex");
const hash=s=>createHash("sha256").update(s).digest("hex");
const valid=s=>/^[0-9a-f]{64}$/.test(s);
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
// A quiet, unpitched noise pulse in a 7.632 s mono PCM fixture, generated in memory.
function fixture(){
 const n=7632*8,bytes=new Uint8Array(44+n),v=new DataView(bytes.buffer);
 const tag=(at,s)=>{for(let i=0;i<s.length;i++)bytes[at+i]=s.charCodeAt(i);};
 tag(0,"RIFF");v.setUint32(4,n+36,true);tag(8,"WAVEfmt ");v.setUint32(16,16,true);
 v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);
 v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);
 tag(36,"data");v.setUint32(40,n,true);bytes.fill(128,44);
 for(let i=0;i<1600;i++)bytes[44+i]+=Math.round((Math.random()-.5)*16*Math.sin(Math.PI*i/1600));
 return bytes;
}
export async function start(file){
 const bytes=file?readFileSync(file):fixture();
 if(file&&(bytes.length!==92492||hash(bytes)!=="eda2403679b2a56ce2f3a54b7e374a38b420d47e4fc7eb66ea9f92c1fbe64e2a"))throw Error("Expected approved chime");
 const source=read("../../order-chat-ui.mjs");
 const ringer=source.slice(source.indexOf("export function createCallRinger"),source.indexOf("// A transient WebRTC")).replace("globalThis.fetch(chime,", "loadAsset(chime,");
 if(!ringer.startsWith("export function createCallRinger")||ringer.includes("getUserMedia"))throw Error("Review isolated ringer");
 const ui=read("client.mjs");
 const db=new DatabaseSync(":memory:");
 db.exec(`CREATE TABLE grant_fixture(id INTEGER PRIMARY KEY CHECK(id=1),pair TEXT CHECK(pair='fixture-1'),
 role TEXT CHECK(role IN ('customer','helper')),code TEXT UNIQUE,guest TEXT UNIQUE,
 redeem_until INTEGER,expires INTEGER,sent INTEGER DEFAULT 0);`);
 // This process owns one immutable synthetic pair. No identifiers come from the guest.
 const owner=key(),ownerHash=hash(owner),end=Date.now()+300000;
 let stream,origin;
 const buckets=new Map();
 function allow(path,max){
  const now=Date.now(),recent=(buckets.get(path)||[]).filter(t=>t>now-60000);
  if(recent.length>=max)return false;
  buckets.set(path,[...recent,now]);return true;
 }
 function revoke(){
  db.exec("DELETE FROM grant_fixture");
  if(stream&&!stream.destroyed)stream.write("stop\n");
 }
 function drop(){
  revoke();stream?.end();stream=null;
 }
 const server=createServer((req,res)=>{
  const finish=(status=403,body="",type="text/plain")=>{
   res.writeHead(status,{"Content-Type":type});res.end(body);
  };
  res.setHeader("Cache-Control","no-store");
  res.setHeader("Referrer-Policy","no-referrer");
  res.setHeader("Permissions-Policy","microphone=(), camera=()");
  res.setHeader("Content-Security-Policy","default-src 'none'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  res.setHeader("X-Content-Type-Options","nosniff");
  if("http://"+req.headers.host!==origin||req.headers.cookie||Date.now()>=end)return finish();
  const path=req.url;
  if(req.method==="GET"){
   if(path==="/qa-apukaveri-chime.mp3"&&req.headers["x-lab"]==="1"&&req.headers.authorization==="Bearer "+owner)return finish(200,bytes,file?"audio/mpeg":"audio/wav");
   if(path==="/owner"||path==="/guest")return finish(200,'<!doctype html><html lang="ru"><meta charset="utf-8"><title>Локальная проверка</title><body><h1>Проверка мелодии</h1><p>Учебная пара. Только открытая вкладка. Нет передачи голоса или видео.</p><script type="module" src="/client.mjs"></script></body></html>',"text/html; charset=utf-8");
   if(path==="/client.mjs"||path==="/ringer.mjs")return finish(200,path==="/client.mjs"?ui:"export function make(loadAsset){"+ringer.replace("export function","function")+";return createCallRinger();}","text/javascript");
   return finish(404);
  }
  // Web Audio fetches the approved track from the loopback server only.
  if(req.method!=="POST"||req.headers.origin!==origin||req.headers["x-lab"]!=="1"||
    req.headers["transfer-encoding"]||Number(req.headers["content-length"]||0)!==0)return finish();
  const token=(req.headers.authorization||"").match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if(!valid(token))return finish();
  const now=Date.now(),digest=hash(token);
  if(digest===ownerHash){
   if(path==="/listen"){
    drop();stream=res;
    res.writeHead(200,{"Content-Type":"text/plain"});res.write("ready\n");
    res.on("close",()=>{if(stream===res){stream=null;revoke();}});
    return;
   }
   if(path==="/revoke"){revoke();return finish(204);}
   if(!stream||stream.destroyed)return finish();
   if(path==="/issue/customer"||path==="/issue/helper"){
    if(!allow("issue",3))return finish();
    revoke();const code=key();
    db.prepare("INSERT INTO grant_fixture VALUES(1,'fixture-1',?,?,NULL,?,?,0)")
      .run(path.split("/")[2],hash(code),Math.min(end,now+60000),end);
    return finish(200,code);
   }
   return finish();
  }
  if(!stream||stream.destroyed)return finish();
  if(path==="/redeem"&&allow("redeem",5)){
   const guest=key();
   const row=db.prepare(`UPDATE grant_fixture SET guest=?,code=NULL WHERE id=1 AND pair='fixture-1'
    AND code=? AND guest IS NULL AND redeem_until>? AND expires>? RETURNING id`).get(hash(guest),digest,now,now);
   if(row)return finish(200,guest);
  }
  if(path==="/signal"&&allow("attempt",8)){
   const row=db.prepare(`UPDATE grant_fixture SET sent=1 WHERE id=1 AND pair='fixture-1'
    AND guest=? AND expires>? AND sent=0 RETURNING role`).get(digest,now);
   if(row&&allow("signal",2)){
    stream.write("ring "+Math.min(end,now+7632)+" "+(row.role==="helper"?"customer":"helper")+"\n");
    return finish(204);
   }
  }
  finish();
 });
 server.listen(0,"127.0.0.1");await once(server,"listening");
 origin="http://127.0.0.1:"+server.address().port;
 const timer=setInterval(()=>{
  if(Date.now()>=end){drop();clearInterval(timer);}
  else if(stream&&!stream.destroyed)stream.write("ping\n");
 },500);
 return {origin,owner,async close(){
  clearInterval(timer);drop();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));db.close();
 }};
}
