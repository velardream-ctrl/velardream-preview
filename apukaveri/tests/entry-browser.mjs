import { chromium, webkit, devices } from "playwright";
import { createServer } from "node:https";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { database } from "../server/local.mjs";
import worker,{password} from "../server/worker.mjs";
import {adminIconResponse} from "../server/admin-icons.mjs";
const db=database(),secret="qa-owner-secret-not-a-real-password-1234",pass="qa-staff-password-1234",env={MODE:"synthetic",DB:db,invitationPilot:true,PILOT_ADMIN_PASSWORD:secret};
const run=(q,...a)=>db.prepare(q).bind(...a).run();
run("INSERT INTO accounts(id,email,password,verified,pilot_role) VALUES(101,'demo-browserqa@example.invalid',?,1,'helper')",await password(pass,"qa-browser"));
run("INSERT INTO profiles(user,alias,available,city) VALUES(101,'Browser QA',1,'Joensuu')");
run("INSERT INTO accounts(id,email,password,verified,pilot_role) VALUES(102,'demo-browsercustomer@example.invalid',?,1,'customer')",await password(pass,"qa-customer"));
run("INSERT INTO profiles(user,alias,available,city) VALUES(102,'Browser Customer',0,'Joensuu')");
const temp=mkdtempSync(join(tmpdir(),"ak-entry-"));
execFileSync("openssl",["req","-x509","-newkey","rsa:2048","-nodes","-keyout",join(temp,"key.pem"),"-out",join(temp,"cert.pem"),"-days","1","-subj","/CN=localhost"],{stdio:"ignore"});
const root=new URL("../server-build/",import.meta.url);
let base;
const server=createServer({key:readFileSync(join(temp,"key.pem")),cert:readFileSync(join(temp,"cert.pem"))},async(req,res)=>{
 try{
  const url=new URL(req.url,base);let response;
  if(url.pathname.startsWith("/api/")){
   const chunks=[];for await(const chunk of req)chunks.push(chunk);
   const body=Buffer.concat(chunks);response=await worker.fetch(new Request(url,{method:req.method,headers:req.headers,...(body.length?{body}: {})}),env);
  }else if(["/admin-icon.svg","/admin-icon192.png"].includes(url.pathname))response=adminIconResponse(url.pathname);
  else {
   const file=url.pathname==="/admin"?"admin.html":url.pathname==="/"?"sandbox.html":url.pathname.slice(1);
   if(!/^[a-zA-Z0-9._-]+$/.test(file))throw Error("invalid asset");
   const data=await readFile(new URL(file,root));
   const mime=file.endsWith(".html")?"text/html; charset=utf-8":file.endsWith(".mjs")||file.endsWith(".js")?"text/javascript":file.endsWith(".svg")?"image/svg+xml":file.endsWith(".png")?"image/png":"application/json";
   response=new Response(data,{headers:{"Content-Type":mime}});
  }
  res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch(e){res.writeHead(404).end(String(e));}
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));base="https://127.0.0.1:"+server.address().port;
try{
 for(const [engine,kind] of [[chromium,"Chromium"],[webkit,"WebKit"]]){
  const browser=await engine.launch({headless:true});
  try{
   const context=await browser.newContext({...devices["iPhone 13"],viewport:{width:390,height:844},ignoreHTTPSErrors:true,serviceWorkers:"block"});
   await context.addInitScript(()=>localStorage.setItem("apukaveri-demo-language","ru"));
   const page=await context.newPage();await page.goto(base+"/");
   await page.locator('[data-entry-role="customer"]').waitFor();
   const how=page.locator("#entryHow");await how.locator("summary").click();assert.equal(await how.evaluate(n=>n.open),true);assert.equal(await how.locator(".entry-role-box").count(),2);assert.match(await how.innerText(),/Второй кабинет необязателен/);
   for(const width of [320,390,768]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
   await how.locator("summary").click();assert.equal(await how.evaluate(n=>n.open),false);
   await page.locator('[data-entry-role="customer"]').click();
   await page.getByRole("heading",{name:"Вход заказчика"}).waitFor();
   assert.equal(await page.locator("#email").inputValue(),"");
   await page.locator("#email").fill("demo-browserqa@example.invalid");await page.locator("#pwd").fill(pass);
   await page.locator('[data-action="7"]').click();
   await page.locator("#toastArea").filter({hasText:"Проверьте email"}).waitFor();
   await page.locator('[data-entry-role="back"]').click();await page.locator('[data-entry-role="helper"]').click();
   await page.getByRole("heading",{name:"Вход исполнителя"}).waitFor();
   await page.locator("#email").fill("demo-browserqa@example.invalid");await page.locator("#pwd").fill(pass);await page.locator('[data-action="7"]').click();
   await page.locator("#bottomNav").waitFor();
   await page.locator('#bottomNav [data-nav="profile"]').click();
   const sw=page.locator('[data-switch-role="customer"]');await sw.waitFor({state:"visible"});page.on("dialog",d=>d.accept());await sw.click();
   await page.getByRole("heading",{name:"Вход заказчика"}).waitFor();
   const status=await context.request.get(base+"/api/me");assert.equal(status.status(),401);
   await page.locator("#email").fill("demo-browsercustomer@example.invalid");await page.locator("#pwd").fill(pass);await page.locator('[data-action="7"]').click();
   await page.locator("#bottomNav").waitFor();
   const me=await (await context.request.get(base+"/api/me")).json();assert.equal(me.id,102);assert.equal(me.pilot_role,"customer");
   console.log("PASS "+kind+": entry portals, mismatched login, secure switching, separate sessions");
  }finally{await browser.close();}
 }
}finally{await new Promise(resolve=>server.close(resolve));rmSync(temp,{recursive:true,force:true});}