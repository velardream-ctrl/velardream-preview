// Run with node apukaveri/tests/call-ringing.mjs. Synthetic DOM and Web Audio only.
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../order-chat-ui.mjs",import.meta.url),"utf8");
const check=(v,msg)=>{if(!v)throw Error(msg);};
const timers=new Map(),events={},tones=[],live=new Set();
let current=null,attempts=0,resolveEarly,broken=false;
const schedule=(fn,ms)=>{timers.set(fn,ms);return fn;};
const cancel=fn=>timers.delete(fn);
function element(tag){
 return {tag,style:{},children:[],dataset:{},classList:{toggle(name,on){this[name]=on;}},setAttribute(){},append(...els){this.children.push(...els);},
 replaceChildren(){this.children=[];},remove(){this.children=[];this.className="";},
 querySelector(sel){return this.children.find(e=>e.className.split(" ").includes(sel.slice(1)))||
 this.children.map(e=>e.querySelector(sel)).find(Boolean);}};
}
const doc={body:element(),createElement:element,addEventListener:(k,fn)=>events[k]=fn};
const track={readyState:"live",stop(){}};
const nav={onLine:true,mediaDevices:{getUserMedia:async()=>({getAudioTracks:()=>[track],getTracks:()=>[track]})}};
class Audio {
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
const buildController=Function("document","window","navigator","globalThis","RTCPeerConnection","hasAvatar","setInterval","clearInterval","setTimeout","clearTimeout",body+"\nreturn createCallController;");
const controller=buildController(doc,doc,nav,{webkitAudioContext:Audio},class {},()=>false,schedule,cancel,schedule,cancel);
const ui=controller({lang:()=>"ru",peerAvatar:()=>null,api:async route=>route==="calls/current"?{enabled:true,call:current}:{id:"a"}});
const flush=async()=>{for(let i=0;i<10;i++)await Promise.resolve();};
const click=async(el,isTrusted=true)=>{el.onclick({isTrusted,stopPropagation(){}});await flush();};
const find=cls=>doc.body.querySelector(".ak-call-"+cls);
ui.begin();await flush();
const poll=[...timers.keys()][0];
events.pointerdown({isTrusted:true});
current={id:"a",mode:"audio",incoming:true,state:"ringing"};
await poll();
const button=find("ringtone");
await click(button,false);check(attempts===1&&!tones.length,"untrusted");
await click(button);check(!button.hidden&&button.textContent.includes("повторить"),"retry");
await click(button);resolveEarly();await flush();await poll();
const paint=[...timers].find(([,delay])=>delay<=300);
check(paint&&button.textContent==="Включаем звук…","visible on fast success");
cancel(paint[0]);paint[0]();
check(tones.join()==="520,660"&&button.hidden&&live.size===1&&timers.size===2,"incoming once");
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
broken=true;await poll();check(!find("ringtone").hidden&&timers.size===1,"oscillator error");
broken=false;await click(find("ringtone"));check(live.size===1,"retry graph");
await click(find("end"));check(!live.size,"decline");
current.expires=Date.now()-1;await poll();check(!live.size&&timers.size===1,"expired");
current=null;await poll();
current={id:"c",mode:"audio",incoming:true,state:"ringing"};
await poll();check(live.size===1,"new call");
ui.stop();check(!live.size&&!timers.size,"exit");
attempts=0;ui.begin();await flush();
await click(find("ringtone"));const count=tones.length;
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
 check(calls.join()===(trusted?"resume,media":"media"),"click-only synchronous audio gate");
 await tap;
 check(tones.length===before+Number(trusted)&&(!trusted||tones.at(-1)==="425"),"click-only ringback");
 caller.stop();check(!live.size&&!timers.size,"tap cleanup");
}
// Incoming control only. Simulate iOS Web Audio and HTMLAudio independently.
for(const exit of ["answer","decline","cancel","expiry","hidden","offline","stop","pending","reject","timeout","blocked","missing"]){
 const history=[],urls=new Set(),players=new Set();
 let finishPlay,resumeLate;
 class Blocked extends Audio {
  resume(){if(exit==="blocked")return Promise.reject(Error("blocked"));return new Promise(resolve=>{resumeLate=()=>{this.state="running";resolve();};});}
 }
 class LocalAudio {
  play(){
   check(this.loop&&urls.has(this.src),"local loop");
   history.push("play");players.add(this);
   if(exit==="reject")return Promise.reject(Error("private error"));
   if(exit==="pending"||exit==="timeout")return new Promise(r=>finishPlay=r);
   return Promise.resolve();
  }
  pause(){players.delete(this);}
  removeAttribute(){this.src="";}
  load(){}
 }
 const globals={webkitAudioContext:Blocked,Audio:LocalAudio,Blob:class {
  constructor([bytes],options){
   const view=new DataView(bytes.buffer);
   check(options.type==="audio/wav"&&view.getUint32(24,true)===8000&&view.getUint32(40,true)===20000,"wav format");
   check(bytes[244]!==undefined&&bytes.slice(44,1400).some(n=>n!==128)&&bytes.slice(3900).every(n=>n===128),"tone and gap");
  }
 },URL:{createObjectURL(){urls.add("blob:test");return "blob:test";},revokeObjectURL(url){urls.delete(url);}}};
 if(exit==="missing")delete globals.webkitAudioContext;
 const create=buildController(doc,doc,nav,globals,class {},()=>false,schedule,cancel,schedule,cancel);
 current={id:exit,mode:"audio",incoming:true,state:"ringing",expires:Date.now()+30000};
 const receiver=create({lang:()=>"ru",peerAvatar:()=>null,api:async()=>({enabled:true,call:current})});
 receiver.begin();await flush();
 const pollCall=[...timers.keys()][0],enable=find("ringtone");
 const fire=ms=>{const timer=[...timers].find(([,delay])=>ms(delay));check(timer,"expected timer");cancel(timer[0]);timer[0]();};
 await click(enable,false);check(!resumeLate&&!history.length,"untrusted incoming");
 nav.onLine=false;await click(enable);check(enable.textContent.includes("повторить")&&!resumeLate,"offline feedback");nav.onLine=true;
 if(exit!=="missing"){
 const tap=click(enable);
 check(enable.textContent==="Включаем звук…"&&(resumeLate||exit==="blocked"),"immediate visible tap");
 await tap;if(exit!=="blocked"){await pollCall();check(enable.textContent==="Включаем звук…","poll keeps progress");
 fire(ms=>ms===2000);}
 check(enable.textContent==="Звук не запустился, повторить"&&!history.length,"bounded resume");
 await click(enable,false);check(!history.length,"no synthetic fallback");
 }
 const retry=click(enable);check(history.length===1,"play in trusted retry");await retry;
 if(exit==="reject"||exit==="timeout"){
  if(exit==="timeout")fire(ms=>ms===2000);
  check(!enable.hidden&&enable.textContent.includes("повторить")&&!players.size&&!urls.size,"bounded fallback failure");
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
 check(!players.size&&!urls.size&&!live.size&&timers.size<=(["hidden","offline","pending","reject","timeout"].includes(exit)?2:1),"release "+exit);
 receiver.stop();check(!timers.size,"no timers "+exit);
}
// A running prefixed context must not hide the incoming action on older iPads.
class ReadyAudio extends Audio {resume(){this.state="running";}}
class Peer {
 constructor(){this.iceGatheringState="complete";}
 addTrack(){} close(){}
 async createOffer(){return {sdp:"synthetic"};}
 async setLocalDescription(description){this.localDescription=description;}
}
const legacy=Function("document","window","navigator","globalThis","RTCPeerConnection","hasAvatar","setInterval","clearInterval","setTimeout","clearTimeout","MediaStream",body+"\nreturn createCallController;")
 (doc,doc,nav,{webkitAudioContext:ReadyAudio},Peer,()=>false,schedule,cancel,schedule,cancel,class {});
current=null;
const receiver=legacy({lang:()=>"ru",peerAvatar:()=>null,api:async()=>({enabled:true,call:current})});
receiver.begin();await flush();events.click({isTrusted:true});await flush();
current={id:"warm",incoming:true,mode:"audio",state:"ringing"};
await [...timers.keys()][0]();
const melody=find("ringtone");
check(melody.tag==="button"&&melody.type==="button"&&!melody.hidden&&!melody.disabled&&melody.textContent==="Включить мелодию звонка","visible warmed control");
const beforeTap=tones.length;
await click(melody,false);check(tones.length===beforeTap,"ignore synthetic activation");
await click(melody);check(tones.length===beforeTap+1&&live.size===1,"trusted click replays without overlap");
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
  check(tones.length===before+Number(warm)&&resumes===Number(warm),"no autoplay "+device);
  await click(find("ringtone"));
  check(tones.at(-1)==="520,660"&&resumes===1&&live.size===1,"incoming oscillator "+device);
  if(device==="iPhone"&&warm){await click(find("audio"));check(!screen.classList["ak-call-incoming"]&&find("mic"),"answered");}
  else if(device==="iPhone"){current=null;await refresh();}
  else if(warm)await click(find("end"));
  else {const deadline=[...timers].find(([,ms])=>ms>10000);deadline[0]();}
  check(!find("ringtone")&&!live.size,"incoming dismissed "+device);
  incoming.stop();check(!timers.size,"incoming cleanup");
 }
}
console.log("PASS synthetic call controls and ringing");
