// Run with node tests/calls-compat.mjs from apukaveri after building --server --calls-rc.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const shim=read("compat/browser.js");
const exercise=`
delete Object.hasOwn;delete Object.fromEntries;delete Promise.allSettled;
delete Array.prototype.at;delete Array.prototype.flatMap;
class Element {}
class DocumentFragment extends Element {}
const document={createDocumentFragment(){return {append(...items){this.items=items;}};}};
`+shim+`
(async()=>{
 const object=Object.fromEntries([["__proto__",5],["n",9]]);
 const states=await Promise.allSettled([42,Promise.reject("expected")]);
 const parent=new Element();parent.appendChild=f=>parent.items=f.items;
 parent.replaceChildren("a","b");
 return [Object.hasOwn(object,"__proto__"),object.n,[1,2].at(-1),
  [1,2].flatMap(n=>[n,n]).join(),states[0].value,states[1].status,parent.items.join()];
})()`;
assert.deepEqual(Array.from(await runInNewContext(exercise)),[true,9,2,"1,1,2,2",42,"rejected","a,b"]);
const {version}=JSON.parse(read("server-build/release.json"));
const shell=read("server-build/sandbox.html"),bundle=read("server-build/sandbox.mjs");
assert.equal((shell.match(/<script[^>]+sandbox\.mjs/g)||[]).length,1);
assert.ok(shell.includes('<script defer src="sandbox.mjs?v='+version+'"></script>'));
assert.ok(shell.includes('name="apukaveri-release" content="'+version+'"'));
assert.ok(bundle.includes("calls/current")&&bundle.includes("pilot-role"));
// Both actions must survive the classic Safari build, with separate labels and handlers.
for(const token of ["Switch camera","Swap videos","ak-call-switch","ak-call-swap","ak-call-swapped","replaceTrack","facingMode"]){
 assert.ok(bundle.includes(token),"missing video call feature in cabinet bundle: "+token);
}
for(const selector of [".ak-call-swapped .ak-call-local",".ak-call-swapped .ak-call-remote",".ak-call-screen .ak-call-swap",".ak-call-controls .ak-call-switch:disabled"]){
 assert.ok(shell.includes(selector),"missing video control layout: "+selector);
}
new Function(bundle);
console.log("PASS single cabinet entry and legacy helpers",version);
