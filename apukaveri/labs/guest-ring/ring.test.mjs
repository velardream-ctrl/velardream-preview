import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../../order-chat-ui.mjs",import.meta.url),"utf8");
let calls=0,starts=0,stops=0,expiry;
const globals={fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)})};
const nav={mediaDevices:{getUserMedia(){calls++;throw Error("capture forbidden");}}};
const create=Function("globalThis","navigator","setTimeout","clearTimeout",
 source.slice(source.indexOf("export function createCallRinger"),source.indexOf("// A transient WebRTC")).replace("export ","")+";return createCallRinger;")
 (globals,nav,(fn,ms)=>{expiry={fn,ms};return 1;},()=>{expiry=null;});
const context={state:"suspended",currentTime:0,resume(){this.state="running";},
 decodeAudioData(data,ok){ok({duration:7.632});},
 createGain:()=>({gain:{setValueAtTime(){}},connect(){},disconnect(){}}),
 createBufferSource:()=>({connect(){},disconnect(){},start(){if(this.loop)throw Error("loop");starts++;},stop(at){if(at===undefined)stops++;}})};
const r=create({clock:()=>100,makeContext:()=>context,schedule:()=>0,cancel(){}});
// Model a receiver who explicitly prepared the preview before opting in.
if(!await r.arm(true))throw Error("not prepared");
r.setRinging(true,7732,false,true);
if(starts!==1||expiry.ms!==7632)throw Error("unexpected signal");
expiry.fn();r.dispose();
if(stops!==1||calls!==0||expiry)throw Error("capture or lifecycle");
console.log("PASS one-shot receiver chime; no microphone");
