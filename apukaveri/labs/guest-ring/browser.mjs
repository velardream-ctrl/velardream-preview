import {chromium} from "playwright";
import assert from "node:assert/strict";
import {start} from "./server.mjs";
const lab=await start(process.env.CHIME_FILE);
let browser;
try{
 browser=await chromium.launch({headless:true});
 const a=await browser.newContext(),b=await browser.newContext();
 const receiver=await a.newPage(),guest=await b.newPage();
 await receiver.addInitScript(()=>{
  window.events=[];
  for(const method of ["start","stop"]){
   const original=AudioBufferSourceNode.prototype[method];
   AudioBufferSourceNode.prototype[method]=function(...args){
    const result=original.apply(this,args);
    if(method==="start")window.events.push([method,this.buffer.duration,this.loop]);
    else if(!args.length)window.events.push(["cancel"]);
    return result;
   };
  }
 });
 await receiver.goto(lab.origin+"/owner");await guest.goto(lab.origin+"/guest");
 const click=(p,name)=>p.getByRole("button",{name}).click();
 await receiver.locator("input").fill(lab.owner);
 await click(receiver,"Разрешить приём");
 await receiver.getByText("Приём разрешён").waitFor();
 await click(receiver,"Пригласить исполнителя");
 await receiver.waitForFunction(()=>document.querySelector("output").textContent.length===64);
 const token=await receiver.locator("output").textContent();
 await guest.locator("input").fill(token);await click(guest,"Погасить код");
 await guest.getByText("Код принят").waitFor();
 await click(guest,"Запросить проверку");
 await receiver.waitForFunction(()=>window.events.length>0);
 const [[name,duration,loop]]=await receiver.evaluate(()=>window.events);
 assert.equal(name,"start");assert.ok(Math.abs(duration-7.632)<.15);assert.equal(loop,false);
 const auth=token=>({"Origin":lab.origin,"X-Lab":"1",Authorization:"Bearer "+token});
 const revoke=()=>a.request.post(lab.origin+"/revoke",{headers:auth(lab.owner)});
 assert.equal((await revoke()).status(),204);
 await receiver.waitForFunction(()=>window.events.some(e=>e[0]==="cancel"),null,{timeout:1200});
 await receiver.getByText("Остановлено").waitFor();
 await click(guest,"Запросить проверку");await guest.getByText("Недоступно").waitFor();
 const issued=await a.request.post(lab.origin+"/issue/customer",{headers:auth(lab.owner)});
 assert.equal(issued.status(),200);
 const code=await issued.text();
 const claims=await Promise.all([a,b].map(c=>c.request.post(lab.origin+"/redeem",{headers:auth(code)})));
 assert.deepEqual(claims.map(r=>r.status()).sort(),[200,403]);
 const winner=await claims.find(r=>r.ok()).text();
 assert.equal((await b.request.post(lab.origin+"/revoke",{headers:auth(winner)})).status(),403);
 await click(receiver,"Отозвать");await receiver.getByText("Отозвано").waitFor();
 for(const route of ["/admin","/api/calls/current","/api/chat/list","/api/orders","/api/payments"]){
  assert.equal((await b.request.get(lab.origin+route)).status(),404);
 }
 assert.equal((await a.cookies()).length+(await b.cookies()).length,0);
 console.log("PASS independent contexts, revoke, isolation",process.env.CHIME_FILE?"approved MP3":"synthetic WAV");
}finally{await browser?.close();await lab.close();}
