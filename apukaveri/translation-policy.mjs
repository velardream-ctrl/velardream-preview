// Shared validation and lightweight, conservative language recognition. No external calls.
export const FIELD_CAPS={chat:2000,order:2000,bio:1500,experience:1500,qualifications:1000,references:1000,support:2000,proposal:1000,dispute:1200};
export const DEFAULT_POLICY={requests:30,accountRequests:12,chars:12000,accountChars:4000,chatWarning:5000,write:{chat:1000,order:1500,bio:1200,experience:1200,qualifications:1000,references:1000,support:1500,proposal:1000,dispute:1200},translate:{chat:600,order:1200,bio:1000,experience:1000,qualifications:1000,references:1000,support:1000,proposal:800,dispute:1000}};
export function copyDefaultPolicy(){
 return {...DEFAULT_POLICY,write:{...DEFAULT_POLICY.write},translate:{...DEFAULT_POLICY.translate}};
}
export function validPolicy(p){
 if(!p||typeof p!=="object")return false;
 const range=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 if(!range(p.requests,1,30)||!range(p.accountRequests,1,p.requests)||!range(p.chars,100,60000)||!range(p.accountChars,100,p.chars))return false;
 if(p.chatWarning!==undefined&&!range(p.chatWarning,0,100000))return false;
 return Object.entries(FIELD_CAPS).every(([k,max])=>range(p.write?.[k],k==="bio"?30:k==="order"||k==="experience"?10:3,max)&&range(p.translate?.[k],0,max));
}
export function readPolicy(raw){try{const p=JSON.parse(raw);if(validPolicy(p))return {...p,chatWarning:p.chatWarning??DEFAULT_POLICY.chatWarning};}catch{}return copyDefaultPolicy();}
const fi=new Set("hei moi moikka terve kiitos kyllä ei joo hyvää huomenta iltaa hyvä minä sinä olen olet on olla haluan voisitko voitko tänään huomenna missä milloin miten mitä miksi paljon koira koiran kanssa ja tai mutta että sitten kello aika sopii tarvitsetko tarvitsen apua tehdä voin saat vielä tämä se maailma".split(" "));
const en=new Set("hello hi hey thanks thank yes no good morning evening please i you he she we they am is are was were be can could would should will do does did have has the a an and or but that this it with for from to in on of at today tomorrow where when what how why help dog time test message corrected".split(" "));
export function detectTextLanguage(text){
 const letters=(text.match(/\p{L}/gu)||[]).length;
 if(!letters)return "neutral";
 const cyr=(text.match(/[\u0400-\u052f]/g)||[]).length;
 if(cyr/letters>.85&&!/[іїєґў]/iu.test(text))return "ru";
 if(cyr)return null;
 const words=text.toLowerCase().match(/\p{L}+/gu)||[];
 if(words.length===1&&/^(ok|okay|sms|email|wifi|whatsapp|apukaveri)$/i.test(words[0]))return "neutral";
 let f=0,e=0;for(const w of words){if(fi.has(w))f++;if(en.has(w))e++;}
 if(f>=1&&e===0&&(f>=2||words.length<=2||/[äö]/i.test(text)))return "fi";
 if(e>=1&&f===0&&(e>=2||words.length<=2))return "en";
 if(f>=2&&f>=e*3)return "fi";
 if(e>=2&&e>=f*3)return "en";
 return null;
}
