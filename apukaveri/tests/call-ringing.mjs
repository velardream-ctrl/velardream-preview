// Run with node apukaveri/tests/call-ringing.mjs. Synthetic DOM and Web Audio only.
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../order-chat-ui.mjs",import.meta.url),"utf8");
const signaling=readFileSync(new URL("../server/call-signaling.mjs",import.meta.url),"utf8");
const check=(v,msg)=>{if(!v)throw Error(msg);};
const timers=new Map(),events={},tones=[],live=new Set();
let current=null,attempts=0,resolveEarly,broken=false;
const schedule=(fn,ms)=>{timers.set(fn,ms);return fn;};
const cancel=fn=>timers.delete(fn);
function element(tag){
 return {tag,className:"",style:{},children:[],dataset:{},classList:{toggle(name,on){this[name]=on;}},attrs:{},setAttribute(name,value){this.attrs[name]=value;},append(...els){this.children.push(...els);},
 replaceChildren(){this.children=[];},remove(){this.children=[];this.className="";},
 querySelector(sel){return this.children.find(e=>e.className.split(" ").includes(sel.slice(1)))||
 this.children.map(e=>e.querySelector(sel)).find(Boolean);}};
}
const doc={body:element(),createElement:element,addEventListener:(k,fn)=>events[k]=fn};
const track={readyState:"live",stop(){}};
const nav={onLine:true,mediaDevices:{getUserMedia:async()=>({getAudioTracks:()=>[track],getTracks:()=>[track]})}};
// Synthetic same-origin response and callback decoder. No external network or user asset.
const asset="/qa-apukaveri-chime.mp3";
async function fakeFetch(url,options){
 check(url===asset&&options.mode==="same-origin"&&options.redirect==="error","fixed private path");
 return {ok:true,arrayBuffer:async()=>new Uint8Array([73,68,51]).buffer};
}
class Audio {
 decodeAudioData(bytes,ok){check(bytes.byteLength===3,"synthetic bytes");ok({duration:7.632});}
 createBufferSource(){
  if(broken)throw Error("unavailable");
  return {connect(){},disconnect(){live.delete(this);},start(){check(this.buffer.duration===7.632,"decoded chime");tones.push("chime");live.add(this);},stop(){}};
 }
 constructor(){this.state="suspended";this.currentTime=0;}
 resume(){
  attempts++;
  if(attempts===1)return new Promise(r=>resolveEarly=()=>{this.state="running";r();});
  if(attempts===2)return Promise.reject(Error("blocked"));
  this.state="running";
 }
 createOscillator(){
  if(broken)throw Error("unavailable");
  const notes=[];
  return {frequency:{setValueAtTime:f=>notes.push(f)},connect(){},disconnect(){live.delete(this);},
   start(){tones.push(notes.join(","));live.add(this);},stop(){}};
 }
 createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){}},connect(){},disconnect(){}};}
 close(){this.state="closed";}
}
const body=source.slice(source.indexOf("export function createCallRinger"),source.indexOf("\n}",source.indexOf("function createCallController("))+2).replaceAll("export function","function");
const buildController=Function("fakeFetch","document","window","navigator","globalThis","RTCPeerConnection","hasAvatar","setInterval","clearInterval","setTimeout","clearTimeout","globalThis.fetch=fakeFetch;"+body+"\nreturn createCallController;").bind(null,fakeFetch);
const controller=buildController(doc,doc,nav,{webkitAudioContext:Audio},class {},()=>false,schedule,cancel,schedule,cancel);
const ui=controller({lang:()=>"ru",peerAvatar:()=>null,api:async route=>route==="calls/current"?{enabled:true,call:current}:{id:"a"}});
const flush=async()=>{for(let i=0;i<25;i++)await Promise.resolve();};
const click=async(el,isTrusted=true)=>{el.onclick({isTrusted,stopPropagation(){}});await flush();};
const find=cls=>doc.body.querySelector(".ak-call-"+cls);
ui.begin();await flush();
const poll=[...timers.keys()][0];
events.pointerdown({isTrusted:true});
current={id:"a",mode:"audio",incoming:true,state:"ringing"};
await poll();
const gesture=async(isTrusted=true)=>{events.click({isTrusted,target:find("name")});await flush();};
check(!find("ringtone")&&find("controls").children.length===2,"answer and decline only");
events.click({isTrusted:true,target:{closest:()=>true}});
await gesture(false);check(attempts===1&&!tones.length,"no audio on controls or synthetic events");
await gesture();check(attempts===2&&!tones.length,"rejected attempt");
await gesture();resolveEarly();await flush();await poll();
check(tones.join()==="chime"&&live.size===1&&timers.size===2,"incoming once");
await click(find("audio"));check(!live.size&&timers.size===1,"answer");
await click(find("end"));
current=null;
await click(ui.buttons({order:1}).children[0]);
check(tones.at(-1)==="425"&&live.size===1&&timers.size===2,"outgoing immediately");
current={id:"a",mode:"audio",incoming:false,state:"ringing"};
await poll();check(tones.length===2,"no duplicate");
nav.onLine=false;events.offline();check(!live.size&&timers.size===1,"offline");
nav.onLine=true;await poll();check(live.size===1,"resume");
await click(find("end"));check(!live.size&&timers.size===1,"cancel");
current={id:"b",mode:"audio",incoming:true,state:"ringing"};
broken=true;await poll();check(!find("ringtone")&&timers.size===1,"buffer source error");
broken=false;await gesture();check(live.size===1,"retry graph");
await click(find("end"));check(!live.size,"decline");
current.expires=Date.now()-1;await poll();check(!live.size&&timers.size===1,"expired");
current=null;await poll();
current={id:"c",mode:"audio",incoming:true,state:"ringing"};
await poll();check(live.size===1,"new call");
ui.stop();check(!live.size&&!timers.size,"exit");
attempts=0;ui.begin();await flush();
await gesture();const count=tones.length;
ui.stop();resolveEarly();await flush();
check(tones.length===count&&!timers.size,"late resume after exit");
// Fresh controller for each tap. No document handlers or previous audio activation.
for(const trusted of [false,true]){
 current=null;
 const calls=[];
 class TapAudio extends Audio {
  resume(){calls.push("resume");this.state="running";}
 }
 const tapNav={onLine:true,mediaDevices:{getUserMedia(){
  calls.push("media");return nav.mediaDevices.getUserMedia();
 }}};
 const fresh=buildController(doc,doc,tapNav,{webkitAudioContext:TapAudio},class {},()=>false,schedule,cancel,schedule,cancel);
 const caller=fresh({lang:()=>"ru",peerAvatar:()=>null,api:async route=>route==="calls/current"?{enabled:true}:{id:"tap"}});
 caller.begin();await flush();
 const before=tones.length;
 const tap=click(caller.buttons({order:2}).children[0],trusted);
 check(calls.join()===(trusted?"resume,media":""),"click-only synchronous audio gate");
 await tap;
 check(tones.length===before+Number(trusted)&&(!trusted||tones.at(-1)==="425"),"click-only ringback");
 caller.stop();check(!live.size&&!timers.size,"tap cleanup");
}
// Incoming control only. Simulate iOS Web Audio and HTMLAudio independently.
for(const exit of ["answer","decline","cancel","expiry","hidden","offline","stop","pending","reject","timeout","blocked","missing","paused"]){
 const history=[],players=new Set();
 let finishPlay,resumeLate;
 class Blocked extends Audio {
  resume(){if(exit==="blocked")return Promise.reject(Error("blocked"));return new Promise(resolve=>{resumeLate=()=>{this.state="running";resolve();};});}
 }
 class LocalAudio {
  play(){
   check(this.loop&&this.src===asset&&this.volume===.8,"local loop");
   history.push("play");players.add(this);this.paused=false;
   if(exit==="reject")return Promise.reject(Error("private error"));
   if(exit==="pending"||exit==="timeout")return new Promise(r=>finishPlay=r);
   return Promise.resolve();
  }
  pause(){if(!this.paused){this.paused=true;players.delete(this);this.onpause?.();}}
  removeAttribute(){this.src="";}
  load(){}
 }
 const globals={webkitAudioContext:Blocked,Audio:LocalAudio};
 if(exit==="missing")delete globals.webkitAudioContext;
 const create=buildController(doc,doc,nav,globals,class {},()=>false,schedule,cancel,schedule,cancel);
 current={id:exit,mode:"audio",incoming:true,state:"ringing",expires:Date.now()+30000};
 const receiver=create({lang:()=>"ru",peerAvatar:()=>null,api:async()=>({enabled:true,call:current})});
 receiver.begin();await flush();
 const pollCall=[...timers.keys()][0];
 const fire=ms=>{const timer=[...timers].find(([,delay])=>ms(delay));check(timer,"expected timer");cancel(timer[0]);timer[0]();};
 await gesture(false);check(!resumeLate&&!history.length,"untrusted incoming");
 nav.onLine=false;await gesture();check(!resumeLate,"offline gesture ignored");nav.onLine=true;
 if(exit!=="missing"){
 const tap=gesture();
 check((resumeLate||exit==="blocked"),"immediate visible tap");
 await tap;if(exit!=="blocked"){await pollCall();check(!history.length,"poll does not play");
 fire(ms=>ms===2000);}
 check(!history.length,"bounded resume");
 await gesture(false);check(!history.length,"no synthetic fallback");
 }
 const retry=gesture();check(history.length===1,"play in trusted retry");await retry;
 if(exit==="paused"){
  const [first]=players,latePause=first.onpause;
  first.pause();await pollCall();
  check(!players.size&&!find("hint").hidden,"paused MP3 must release and offer a retry");
  await click(find("identity"),false);
  check(history.length===1,"no automatic or untrusted MP3 restart");
  await click(find("identity"));
  check(history.length===2&&players.size===1,"restart paused MP3 on a trusted tap");
  latePause();check(players.size===1,"stale pause ignored");
  await click(find("end"));
 }else if(exit==="reject"||exit==="timeout"){
  if(exit==="timeout")fire(ms=>ms===2000);
  check(!players.size,"bounded fallback failure");
 }else{
  if(resumeLate)resumeLate();await flush();await pollCall();
  check(!live.size&&players.size===1&&history.length===1,"no duplicate on late Web Audio");
  if(exit==="answer")await click(find("audio"));
  if(["decline","missing","blocked"].includes(exit))await click(find("end"));
  if(exit==="cancel"){current=null;await pollCall();}
  if(exit==="expiry")fire(ms=>ms>2000);
  if(exit==="hidden"||exit==="pending"){doc.hidden=true;events.visibilitychange();doc.hidden=false;}
  if(exit==="offline"){nav.onLine=false;events.offline();nav.onLine=true;}
  if(exit==="stop")receiver.stop();
 }
 if(finishPlay){finishPlay();await flush();}
 check(!players.size&&!live.size&&timers.size<=(["hidden","offline","pending","reject","timeout"].includes(exit)?2:1),"release "+exit);
 receiver.stop();check(!timers.size,"no timers "+exit);
}
// A warmed prefixed context rings automatically on older iPads.
class ReadyAudio extends Audio {resume(){this.state="running";}}
class Peer {
 constructor(){this.iceGatheringState="complete";}
 addTrack(){} close(){}
 async createOffer(){return {sdp:"synthetic"};}
 async setLocalDescription(description){this.localDescription=description;}
}
const legacy=Function("document","window","navigator","globalThis","RTCPeerConnection","hasAvatar","setInterval","clearInterval","setTimeout","clearTimeout","MediaStream",body+"\nreturn createCallController;")
 (doc,doc,nav,{webkitAudioContext:ReadyAudio,fetch:fakeFetch},Peer,()=>false,schedule,cancel,schedule,cancel,class {});
current=null;
const receiver=legacy({lang:()=>"ru",peerAvatar:()=>null,api:async()=>({enabled:true,call:current})});
receiver.begin();await flush();events.click({isTrusted:true});await flush();
current={id:"warm",incoming:true,mode:"audio",state:"ringing"};
await [...timers.keys()][0]();
check(!find("ringtone")&&find("controls").children.length===2,"no melody control on warmed iPad");
await flush();const beforeTap=tones.length;
await gesture(false);await gesture();
check(tones.length===beforeTap&&live.size===1,"natural clicks do not restart the automatic melody");
receiver.stop();
for(const outcome of ["ringing","accepted","cancelled","expired"]){
 let resolveOld,resolveNew,phase="initial";
 const caller=legacy({lang:()=>"ru",peerAvatar:()=>null,api:async route=>{
  if(route!=="calls/current")return {id:"return"};
  if(phase==="initial")return {enabled:true};
  return new Promise(resolve=>{if(phase==="hidden")resolveOld=resolve;else resolveNew=resolve;});
 }});
 caller.begin();await flush();
 await click(caller.buttons({order:2}).children[0]);
 check(live.size===1,"ring before hiding");
 const count=tones.length;
 doc.hidden=true;events.visibilitychange();check(!live.size,"stop when hidden");
 phase="hidden";const old=[...timers.keys()][0]();
 phase="visible";doc.hidden=false;events.visibilitychange();
 const waiting={id:"return",incoming:false,state:"ringing",mode:"audio"};
 resolveOld({enabled:true,call:waiting});await old;await flush();
 check(tones.length===count&&resolveNew,"stale background poll cannot resume");
 const next=outcome==="cancelled"?null:{...waiting,state:outcome==="accepted"?"accepted":"ringing",expires:Date.now()+(outcome==="expired"?-1:20000)};
 resolveNew({enabled:true,call:next});await flush();
 check(tones.length===count+Number(outcome==="ringing")&&live.size===Number(outcome==="ringing"),"return "+outcome);
 if(outcome==="accepted")check(find("mic")&&!find("ringtone"),"conversation controls preserved");
 caller.stop();check(!live.size&&!timers.size,"return cleanup");
}
// Each direction uses a new signed-in controller with a synthetic current-call response.
for(const [device,caller] of [["iPhone","iPad"],["iPad","iPhone"]]){
 for(const warm of [false,true]){
  let resumes=0;
  class IncomingAudio extends ReadyAudio {resume(){resumes++;super.resume();}}
  const globals=device==="iPad"?{webkitAudioContext:IncomingAudio}:{AudioContext:IncomingAudio};
  const create=buildController(doc,doc,nav,globals,Peer,()=>false,schedule,cancel,schedule,cancel);
  current=null;const before=tones.length;
  const incoming=create({lang:()=>"ru",peerAvatar:()=>null,api:async()=>({enabled:true,call:current})});
  incoming.begin();await flush();
  const refresh=[...timers.keys()][0];
  if(warm){events.click({isTrusted:true});await flush();}
  current={id:device,mode:"audio",incoming:true,alias:caller,state:"ringing",expires:Date.now()+30000};
  await refresh();await refresh();
  const screen=find("screen");
  check(screen.classList["ak-call-incoming"]&&find("status").textContent==="Входящий звонок"&&find("name").textContent===caller,"caller identity "+device);
  check(doc.body.children.filter(el=>el.children.length&&el.className==="ak-call-screen").length===1,"one dialog");
  check(find("audio").children[0].textContent==="Ответить"&&find("end").children[0].textContent==="Отклонить","visible choices");
  await flush();check(tones.length===before+Number(warm)&&resumes===Number(warm),"no autoplay "+device);
  await gesture();
  check(tones.at(-1)==="chime"&&resumes===1&&live.size===1,"incoming buffer "+device);
  if(device==="iPhone"&&warm){await click(find("audio"));check(!screen.classList["ak-call-incoming"]&&find("mic"),"answered");}
  else if(device==="iPhone"){current=null;await refresh();}
  else if(warm)await click(find("end"));
  else {const deadline=[...timers].find(([,ms])=>ms>10000);deadline[0]();}
  check(!find("ringtone")&&!live.size,"incoming dismissed "+device);
  incoming.stop();check(!timers.size,"incoming cleanup");
 }
}
// Test the same settings controls mounted in the chat, with prefixed Web Audio.
const saved=new Map(),gains=[];
class MeteredAudio extends ReadyAudio {
 createGain(){
  const trace=[];gains.push(trace);
  const add=(value,time)=>trace.push([value,time]);
  return {gain:{setValueAtTime:add,linearRampToValueAtTime:add},connect(){},disconnect(){}};
 }
}
for(const mode of ["save","restore","blocked"]){
 const globals={webkitAudioContext:MeteredAudio};
 Object.defineProperty(globals,"localStorage",{get(){
  if(mode==="blocked")throw Error("storage disabled");
  return {getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)};
 }});
 const build=buildController(doc,doc,nav,globals,Peer,()=>false,schedule,cancel,schedule,cancel);
 current=null;
 const phone=build({lang:()=>"ru",peerAvatar:()=>null,api:async()=>({enabled:true,call:current})});
 const panel=phone.volumeControl();
 phone.begin();await flush();
 const slider=panel.querySelector(".ak-ring-volume"),preview=panel.querySelector(".ak-ring-preview");
 check(!panel.hidden&&slider.value===(mode==="restore"?"60":"80"),"device preference "+mode);
 const before=gains.length;
 await click(preview,false);check(gains.length===before,"no synthetic preview");
 slider.value=mode==="blocked"?"100":"60";slider.oninput();
 check(!!panel.querySelector(".ak-ring-storage").textContent===(mode==="blocked"),"storage fallback");
 await click(preview);
 const peak=mode==="blocked" ? 1:.6;
 check(live.size===1&&gains.at(-1)[0][0]===peak,"preview level");
 if(mode==="blocked")check(gains.at(-1).length===1&&[...timers.values()].includes(7632),"full boosted preview without storage");
 await click(preview);check(live.size===1,"no overlapping previews");
 if(mode==="restore"){
  const finish=[...timers].find(([,delay])=>delay===7632)[0];finish();
  check(!live.size&&timers.size===1,"preview stops after one chime");
 }
 current={id:"preview-interrupt",mode:"audio",state:"ringing",incoming:true};
 await [...timers.keys()][0]();
 check(live.size===1&&gains.at(-1)[0][0]===peak,"incoming replaces preview");
 phone.stop();check(!timers.size&&!live.size,"preview cleanup");
}
// Preview also works without a Web Audio constructor.
{
 let peak=0,plays=0,pauses=0;
 const globals={Audio:class{play(){check(!this.loop&&this.src===asset,"one preview");peak=this.volume;plays++;}pause(){pauses++;}removeAttribute(){}load(){}}};
 const create=buildController(doc,doc,nav,globals,Peer,()=>false,schedule,cancel,schedule,cancel);
 const phone=create({lang:()=>"ru",peerAvatar:()=>null,api:async()=>({enabled:true})});
 phone.begin();await flush();
 const panel=phone.volumeControl(),preview=panel.querySelector(".ak-ring-preview");
 await click(preview,false);check(!plays,"trusted MP3 preview only");
 await click(preview);check(peak===.8&&plays===1,"default MP3 preview");
 doc.hidden=true;events.visibilitychange();doc.hidden=false;
 check(pauses===1&&timers.size===1,"hidden MP3 preview stops");
 phone.stop();
}
// A single combined capture per deliberate Answer. No capture while ringing or rendering.
for(const mode of ["audio","video"])for(const finish of ["answer","endDuringGrant","denyThenRetry"]){
 const captures=[],tracks=[],submissions=[];
 let grant,stale,deferPoll=false;
 class IncomingStream{
  constructor(){this.tracks=[];}
  getTracks(){return this.tracks;}
  getVideoTracks(){return this.tracks.filter(t=>t.kind==="video");}
  getAudioTracks(){return this.tracks.filter(t=>t.kind==="audio");}
 }
 const mediaDevices={getUserMedia(options){
  captures.push(options);
  if(finish==="denyThenRetry"&&captures.length===1)return Promise.reject({name:"NotAllowedError"});
  return new Promise(resolve=>{grant=()=>{
   const acquired=new IncomingStream();
   for(const kind of ["audio","video"])if(options[kind]){
    const t={kind,enabled:true,readyState:"live",stop(){this.readyState="ended";}};
    tracks.push(t);acquired.tracks.push(t);
   }
   resolve(acquired);
  };});
 }};
 const create=Function("document","window","navigator","globalThis","RTCPeerConnection","hasAvatar","setInterval","clearInterval","setTimeout","clearTimeout","MediaStream","callFailureText",body+"\nreturn createCallController;")
  (doc,doc,{mediaDevices,onLine:true},{},Peer,()=>false,schedule,cancel,schedule,cancel,IncomingStream,()=>"Permission denied");
 const makeElement=doc.createElement;doc.createElement=tag=>Object.assign(element(tag),{play:async()=>{}});
 const invitation={id:"answer",mode,incoming:true,state:"ringing"};
 const receiver=create({lang:()=>"ru",peerAvatar:()=>null,api:async route=>{
  if(route==="calls/current"){
   if(deferPoll)return new Promise(resolve=>stale=()=>resolve({enabled:true,call:{...invitation}}));
   return {enabled:true,call:{...invitation,state:submissions.length?"accepted":"ringing"}};
  }
  if(route==="calls/accept")submissions.push(route);
  return {};
 }});
 receiver.begin();await flush();
 const refresh=[...timers.keys()][0];await refresh();await refresh();
 const answer=find("audio");
 await click(answer,false);check(captures.length===0,"no capture before trusted answer");
 if(finish==="denyThenRetry"){
  await click(answer);await refresh();
  check(captures.length===1&&!answer.disabled&&!submissions.length,"retry only after explicit tap");
 }
 deferPoll=true;const inFlight=refresh();
 const count=captures.length;
 const first=click(answer);await click(answer);await first;
 check(captures.length===count+1&&captures.every(p=>p.audio===true&&p.video===(mode==="video")),"one correct capture per answer "+mode);
 if(finish==="endDuringGrant")await click(find("end"));
 grant();await flush();stale();await inFlight;deferPoll=false;
 if(finish!=="endDuringGrant"){
  check((mode==="video"||!find("swap"))&&!find("audio")&&find("mic"),"stale poll cannot restore answer");
  await click(answer);await refresh();await refresh();
  check(captures.length===count+1&&submissions.length===1,"no recapture on rerender");
  await click(find("end"));
 }else check(!submissions.length,"no accept after cancellation");
 check(tracks.length===(mode==="video"?2:1)&&tracks.every(t=>t.readyState==="ended"),"all local tracks stopped");
 receiver.stop();doc.createElement=makeElement;
}
// Use the real /calls/current response mapper with an in-memory assigned-order fixture.
// There is no network, live session, device registration, database or external logging.
const currentApi=Function("voiceKey",signaling.replace(/^import .*$/gm,"").replaceAll("export async function","async function")+"\nreturn callApi;")(async()=>true);
for(const [role,receiverId,callerId] of [["customer",11,22],["helper",22,11]]){
 const record={caller:callerId,callee:receiverId,id:"fixture",order_id:7,mode:"video",state:"ringing",expires:Date.now()+30000};
 const sql=query=>({run:async()=>{},first:async()=>{
  if(query.includes("sqlite_master"))return {ok:1};
  if(query.startsWith("SELECT c.*"))return record;
  if(query.startsWith("SELECT customer,provider"))return {customer:11,provider:22};
  if(query.startsWith("SELECT alias"))return {alias:"Test contact"};
  throw Error("unexpected fixture query");
 }});
 const read=user=>currentApi({path:"/api/calls/current",post:false,user,sql,json:value=>value,now:Date.now(),
  env:{invitationPilot:true,CALLS_PILOT_ENABLED:"true"},session:"fixture"});
 const incoming=await read({id:receiverId,pilot_role:role});
 const outgoing=await read({id:callerId,pilot_role:role==="customer"?"helper":"customer"});
 check(incoming.call.incoming&&!outgoing.call.incoming&&incoming.call.peer===callerId,"direction "+role);
 for(const path of ["cold","prepared","interrupted","blocked","stalled","silentRunning"]){
  let context,mediaCount=0,delivered=false;
  class MobileAudio extends Audio {
   constructor(){super();context=this;}
   async resume(){
    if(path==="blocked")throw Object.assign(Error("not exposed"),{name:"NotAllowedError"});
    this.state="running";
   }
  }
  const globals={webkitAudioContext:MobileAudio,
   Audio:class{play(){mediaCount++;}pause(){mediaCount--;}removeAttribute(){}load(){}}};
  const create=buildController(doc,doc,nav,globals,Peer,()=>false,schedule,cancel,schedule,cancel);
  const phone=create({lang:()=>"ru",peerAvatar:()=>null,api:async route=>{
   check(route==="calls/current"||route==="calls/end","local fixture only");
   return delivered?incoming:{enabled:true,call:null};
  }});
  const panel=phone.volumeControl(),last=panel.querySelector(".ak-ring-last");
  phone.begin();await flush();
  const refresh=[...timers.keys()][0];
  check(last.dataset.state==="none","no invitation yet");
  if(path==="prepared"||path==="interrupted"||path==="stalled"||path==="silentRunning"){
   await click(panel.querySelector(".ak-ring-preview"));
   const stop=[...timers].find(([,ms])=>ms===7632)[0];stop();
  }
  delivered=true;await refresh();
  check(find("screen")&&find("controls").children.length===2&&!find("ringtone"),"dialog, no extra action "+role);
  if(path==="cold"||path==="blocked"){
   check(!context&&!mediaCount&&last.dataset.state==="cold","no gesture yet");
   await click(find("identity"),false);check(!context&&!mediaCount,"ignore untrusted gesture");
   await click(find("identity"));
  }
  if(path==="interrupted"){
   doc.hidden=true;events.visibilitychange();
   check(last.dataset.state==="hidden"&&!live.size,"background stops");
   context.state="interrupted";context.onstatechange();
   doc.hidden=false;events.visibilitychange();await flush();
   check(last.dataset.state==="interrupted"&&find("screen")&&!live.size,"foreground needs resume");
   await click(find("identity"));
  }
  if(path==="stalled"){
   const now=Date.now;
   try{Date.now=()=>now()+1000;await refresh();}finally{Date.now=now;}
   check(last.dataset.state==="stalled"&&live.size===1,"scheduled with stalled clock");
  }
  if(path==="silentRunning"){
   context.currentTime=1;await refresh();
   check(last.dataset.state==="scheduled"&&live.size===1,"scheduling is not proof of audibility");
  }
  if(path==="blocked"||path==="stalled"||path==="silentRunning"){
   if(path==="blocked")check(last.dataset.state==="blocked"&&!live.size&&!mediaCount,"browser refusal");
   await click(find("identity"));
   check(last.dataset.state==="mp3"&&mediaCount===1&&!live.size,"trusted fallback without overlap");
  }else check(last.dataset.state==="scheduled"&&live.size===1&&!mediaCount,"one scheduled chime");
  check(!last.textContent.includes("Test contact")&&!last.textContent.includes("fixture"),"no personal details");
  await click(find("end"));phone.stop();
  check(!live.size&&!mediaCount&&!timers.size,"teardown "+role+" "+path);
 }
}
console.log("PASS both recipient roles: cold, preview, interruption, refusal, clock stall and manual MP3 while running");
// Drive the actual outgoing video controls and the remote track callback.
for(const mode of ["both","single","denied","busy","rollback","rollbackReplace","lost","replace","lateCapture","lateReplace","unknownFace"]){
 const created=[],requests=[],signals=[];
 let peer,release,failedOnce=false;
 function trackFor(kind,id){
  const t={kind,id,enabled:true,readyState:"live",stop(){this.readyState="ended";},
   getSettings(){return {deviceId:id,facingMode:mode==="unknownFace"?undefined:id};},addEventListener(){}};
  created.push(t);return t;
 }
 class Stream{
  constructor(...tracks){this.tracks=tracks;}
  getTracks(){return this.tracks.slice();}
  getAudioTracks(){return this.tracks.filter(t=>t.kind==="audio");}
  getVideoTracks(){return this.tracks.filter(t=>t.kind==="video");}
  addTrack(t){this.tracks.push(t);}
  removeTrack(t){this.tracks=this.tracks.filter(x=>x!==t);}
 }
 const mic=trackFor("audio","mic"),front=trackFor("video","user"),localStream=new Stream(mic,front);
 const devices={
  enumerateDevices:async()=>["user",...(mode==="single"?[]:["environment"])].map(deviceId=>({deviceId,kind:"videoinput"})),
  async getUserMedia(opts){
   if(!requests.length){requests.push(opts);return localStream;}
   if(mode==="single"&&mic.readyState==="ended"&&opts.audio===true)return new Stream(trackFor("audio","secondMic"),trackFor("video","user"));
   check(opts.audio===false,"no microphone recapture");
   requests.push(opts);
   const face=opts.video.facingMode?.exact||opts.video.deviceId?.exact;
   if(mode==="lateCapture")await new Promise(r=>release=r);
   if(mode==="denied")throw Object.assign(Error("private permission details"),{name:"NotAllowedError"});
   if(["busy","rollback","rollbackReplace","lost"].includes(mode)&&front.readyState==="live")throw Object.assign(Error("busy"),{name:"NotReadableError"});
   if(mode==="rollback"&&face==="environment"||mode==="lost"&&requests.length<5)throw Error("unavailable");
   return new Stream(trackFor("video",face));
  }
 };
 class VideoPeer extends Peer{
  constructor(){super();peer=this;}
  addTrack(track){
   const sender={track,async replaceTrack(next){
    if(mode==="lateReplace")await new Promise(r=>release=r);
    if(["replace","rollbackReplace"].includes(mode)&&!failedOnce){failedOnce=true;throw Error("private sender failure");}
    this.track=next;
   }};
   this[track.kind]=sender;return sender;
  }
 }
 const create=Function("document","window","navigator","globalThis","RTCPeerConnection","hasAvatar","setInterval","clearInterval","setTimeout","clearTimeout","MediaStream",body+"\nreturn createCallController;")
  (doc,doc,{mediaDevices:devices,onLine:true},{},VideoPeer,()=>false,schedule,cancel,schedule,cancel,Stream);
 const savedCreate=doc.createElement;
 doc.createElement=tag=>Object.assign(element(tag),{play:async()=>{}});
 let accepted=false;
 const video=create({lang:()=>"ru",peerAvatar:()=>null,api:async(route,payload)=>{
  if(route==="calls/current")return {enabled:true,call:accepted?{id:"v",mode:"video",peer_video:true,state:"accepted",incoming:false}:null};
  if(route==="calls/camera")signals.push(payload.enabled);
  return {id:"v"};
 }});
 video.begin();await flush();
 await click(video.buttons({order:1}).children[1]);accepted=true;
 await [...timers.keys()][0]();await flush();
 const flip=find("switch"),toggle=find("video"),remote=find("remote"),play=find("sound");
 check(flip.title===(mode==="single"?"Доступна одна камера":"Переключить камеру")&&play.hidden,"separate controls "+mode);
 const swap=find("swap"),screen=find("screen"),local=find("local");
 check(swap.hidden&&!screen.classList["ak-call-swapped"],"reset "+mode);
 peer.ontrack({track:trackFor("video","remoteVideo")});await flush();
 const received=remote.srcObject;
 check(!swap.hidden&&received&&local.srcObject===localStream,"default video");
 for(const expected of [true,false,true]){
  await click(swap);
  check(screen.classList["ak-call-swapped"]===expected&&remote.srcObject===received&&local.srcObject===localStream&&requests.length===1&&mic.enabled,"layout only");
 }
 if(mode==="both"){
  remote.paused=true;remote.play=()=>Promise.reject(Error("blocked"));
  peer.ontrack({track:trackFor("audio","remote")});await flush();
  check(!play.hidden&&play.textContent==="Возобновить воспроизведение","blocked playback action");
  remote.play=async()=>{remote.paused=false;};
  await click(play);check(play.hidden,"playback resumed");
  remote.paused=true;remote.onpause();check(!play.hidden,"paused remote");
  remote.paused=false;remote.onplaying();check(play.hidden,"playing");
  await click(toggle);check(flip.disabled&&!front.enabled,"flip unavailable while video off");
  await click(toggle);check(!flip.disabled&&front.enabled,"video back");
 }
 const mute=mode!=="busy";
 if(mute){await click(find("mic"));await click(swap);await click(swap);}
 check(mic.enabled===!mute,"initial microphone state");
 await click(flip);await flush();
 check(mic.readyState==="live"&&mic.enabled===!mute&&peer.audio.track===mic&&localStream.getAudioTracks()[0]===mic,"microphone preserved "+mode);
 if(mode==="lateCapture"||mode==="lateReplace"){
  check(flip.disabled&&toggle.disabled,"switch in progress");
  await click(flip);check(requests.length===2,"single flight");
  await click(find("end"));release();await flush();
  check(created.filter(t=>t.id!=="remoteVideo").every(t=>t.readyState==="ended")&&!find("screen"),"late capture cleanup "+mode);
 }else{
  if(mode==="single"){
   find("controls").dataset.state="stale";
   peer.ontrack({track:received.getVideoTracks()[0]});await flush();
   check(screen.children.filter(e=>e.className==="ak-call-swap").length===1&&find("swap")!==swap,"one swap after controls rebuild");
   check(find("mic").attrs["aria-pressed"]==="true"&&!mic.enabled,"mute preserved on rebuild");
  }
  if(mode==="single")check(flip.disabled&&requests.length===1,"one camera");
  else if(["denied","replace","rollback","rollbackReplace"].includes(mode)){
   check(peer.video.track.id==="user"&&peer.video.track.readyState==="live"&&!find("diagnostic").hidden,"old video retained "+mode);
   check(!find("diagnostic").textContent.includes("private"),"safe message");
   if(mode.startsWith("rollback"))check(front.readyState==="ended"&&peer.video.track!==front&&localStream.getVideoTracks()[0]===peer.video.track,"reopened previous camera");
  }else if(mode==="lost"){
   check(find("local").hidden&&signals.join()==="false"&&!toggle.disabled,"video-only failure");
   await click(toggle);await flush();
   check(peer.video.track.id==="user"&&peer.video.track.readyState==="live"&&signals.join()==="false,true","manual camera recovery");
  }else{
   check(local.classList["ak-call-rear"]&&peer.video.track.id==="environment"&&localStream.getVideoTracks()[0]===peer.video.track&&front.readyState==="ended","rear "+mode);
   await click(flip);await flush();
   check(!local.classList["ak-call-rear"]&&peer.video.track.id==="user"&&localStream.getVideoTracks().length===1,"front "+mode);
  }
  check(mic.enabled===!mute&&mic.readyState==="live"&&find("end"),"still connected "+mode);
  await click(find("end"));check(created.filter(t=>t.kind==="video"&&t.id!=="remoteVideo").every(t=>t.readyState==="ended"),"no video leaks "+mode);
 }
 if(mode==="single"){
  accepted=false;
  await click(video.buttons({order:2}).children[1]);accepted=true;
  await [...timers.keys()][0]();await flush();
  peer.ontrack({track:trackFor("video","remoteVideo")});await flush();
  check(!find("swap").hidden&&!find("screen").classList["ak-call-swapped"],"same controller new call reset");
  await click(find("end"));
 }
 video.stop();doc.createElement=savedCreate;check(!timers.size,"video cleanup");
}

// The settings entry retries the same private URL via HTMLAudio on the next trusted tap.
{
 let plays=0,pauses=0;
 class Undecodable extends ReadyAudio {decodeAudioData(bytes,ok,bad){bad(Error("private decoder detail"));}}
 const globals={webkitAudioContext:Undecodable,Audio:class {
  play(){check(this.src===asset&&!this.loop&&this.volume===.7,"fallback preview settings");plays++;}
  pause(){pauses++;}removeAttribute(){}load(){}
 }};
 const create=buildController(doc,doc,nav,globals,Peer,()=>false,schedule,cancel,schedule,cancel);
 const app=create({lang:()=>"en",peerAvatar:()=>null,api:async()=>({enabled:true})});
 app.begin();await flush();
 const panel=app.volumeControl(),button=panel.querySelector(".ak-ring-preview"),slider=panel.querySelector(".ak-ring-volume");
 slider.value="70";slider.oninput();
 await click(button);
 check(!plays&&panel.querySelector(".ak-ring-result").textContent==="Playback failed. Try again.","safe retry message");
 await click(button,false);check(!plays,"no synthetic fallback");
 await click(button);check(plays===1&&!pauses,"manual fallback");
 slider.value="80";slider.oninput();check(pauses===1,"volume change stops preview");
 app.stop();check(!timers.size,"preview retry cleanup");
}
// Exercise the same source with controlled decoder/network failures and late completions.
const makeRinger=globals=>Function("globalThis","setTimeout","clearTimeout",source.slice(source.indexOf("export function createCallRinger"),source.indexOf("// A transient WebRTC")).replace("export ","")+"\nreturn createCallRinger;")(globals,schedule,cancel);
for(const scenario of ["http","decode","timeout","late","normal"]){
 let requests=0,decode,now=100,starts=0,stops=0,level=80,gainValue;
 const context=new ReadyAudio();
 context.decodeAudioData=(bytes,ok,bad)=>{
  if(scenario==="decode"&&requests===1)return bad(Error("private"));
  if(["late","timeout"].includes(scenario)&&requests===1){decode=ok;return;}
  ok({duration:7.632});
 };
 context.createGain=()=>({gain:{setValueAtTime(v){gainValue=v;}},connect(){},disconnect(){}});
 context.createBufferSource=()=>({connect(){},disconnect(){},start(){
  check(this.loop&&this.buffer.duration===7.632,"full track loop");starts++;
 },stop(at){if(at===undefined)stops++;}});
 const create=makeRinger({fetch:async(url,opts)=>{
  requests++;
  if(scenario==="http"&&requests===1)return {ok:false};
  return fakeFetch(url,opts);
 }});
 const r=create({makeContext:()=>context,volume:()=>level,clock:()=>now,schedule,cancel});
 r.setRinging(true,10100);
 check(!requests&&!starts,"no cold autoplay");
 const ready=r.arm();await flush();
 if(scenario==="late"){
  r.stop();decode({duration:7.632});await flush();
  check(!await ready&&!starts&&!timers.size,"no stale decode after stop");r.dispose();continue;
 }
 if(scenario==="timeout"){
  const timeout=[...timers].find(([,ms])=>ms===6000)[0];timeout();
  await flush();decode({duration:7.632});
 }
 if(scenario!=="normal"){
  check(!await ready&&r.signalState()==="failed"&&!starts,"explicit failure "+scenario);
  r.setRinging(true,10100);check(requests===1,"no network retry on poll");
  check(await r.arm(),"trusted retry");
 }else check(await ready,"decoded");
 r.setRinging(true,10100);
 check(starts===1&&gainValue===.8&&timers.size===1,"one default loop");
 const expire=[...timers.keys()][0];now=10100;expire();
 check(stops===1&&!timers.size,"expiry stops audio");
 for(level of [10,80,100]){
  r.setRinging(true,20100);check(gainValue===level/100,"slider gain "+level);r.stop();
 }
 check(requests===(scenario==="normal"?1:2),"reuse decoded sound within controller");
 r.dispose();check(!timers.size,"no expiry leak");
}
// Outgoing audio stays independent of both the asset and the volume slider.
for(const level of [10,80,100]){
 let hz,period,stopTime,fetches=0;const points=[];
 const context=new ReadyAudio();
 const record=(v,t)=>points.push([v,t]);
 context.createGain=()=>({gain:{setValueAtTime:record,linearRampToValueAtTime:record},connect(){},disconnect(){}});
 context.createOscillator=()=>({frequency:{setValueAtTime:f=>hz=f},connect(){},disconnect(){},start(){},stop(t){stopTime=t;}});
 const r=makeRinger({fetch(){fetches++;}})({makeContext:()=>context,volume:()=>level,clock:()=>0,schedule:(fn,ms)=>{period=ms;return schedule(fn,ms);},cancel});
 await r.arm();r.setRinging(true,45000,true);
 check(!fetches&&hz===425&&period===4000&&stopTime===1,"outgoing timing");
 check(JSON.stringify(points)===JSON.stringify([[0,0],[.12,.03],[.12,.92],[0,.99]]),"unchanged outgoing amplitude");
 r.dispose();check(!timers.size,"outgoing cleanup");
}
console.log("PASS Apukaveri chime, preview, fallback, expiry, decode retries, outgoing tone, permissions and video controls");
