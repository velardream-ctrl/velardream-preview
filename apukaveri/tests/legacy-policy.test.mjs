import assert from "node:assert/strict";
import test from "node:test";

test("chat initializes and resets without structuredClone",async()=>{
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,"structuredClone");
 try{
  delete globalThis.structuredClone;
  const {setTextPolicy,textLimit}=await import("../order-chat-ui.mjs?legacy-policy");
  const {DEFAULT_POLICY,readPolicy}=await import("../translation-policy.mjs");
  assert.equal(textLimit("chat"),DEFAULT_POLICY.write.chat);
  setTextPolicy({...DEFAULT_POLICY,write:{...DEFAULT_POLICY.write,chat:42}});
  assert.equal(textLimit("chat"),42);
  setTextPolicy(null);
  assert.equal(textLimit("chat"),DEFAULT_POLICY.write.chat);
  const first=readPolicy("invalid"),second=readPolicy("{}");
  for(const key of ["write","translate"]){
   assert.notEqual(first[key],DEFAULT_POLICY[key]);
   assert.notEqual(first[key],second[key]);
   first[key].chat=1;
   assert.equal(second[key].chat,DEFAULT_POLICY[key].chat);
  }
 }finally{
  if(descriptor)Object.defineProperty(globalThis,"structuredClone",descriptor);
 }
});
