// Run with node apukaveri/tests/call-ringing.mjs. Synthetic DOM and Web Audio only.
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../order-chat-ui.mjs",import.meta.url),"utf8");
const check=(v,msg)=>{if(!v)throw Error(msg);};
const timers=new Map(),events={},tones=[],live=new Set();
let current=null,attempts=0,resolveEarly,broken=false;
const schedule=(fn,ms)=>{timers.set(fn,ms);return fn;};
const cancel=fn=>timers.delete(fn);
function element(){
 return {children:[],dataset:{},classList:{toggle(){}},setAttribute(){},append(...els){this.children.push(...els);},
 replaceChildren(){this.children=[];},remove(){this.children=[];},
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
await click(button);check(!button.hidden&&button.textContent.includes("Повторить"),"retry");
await click(button);resolveEarly();await flush();await poll();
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
console.log("PASS synthetic call controls and ringing");
