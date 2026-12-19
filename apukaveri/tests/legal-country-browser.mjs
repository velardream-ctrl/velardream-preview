import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { database } from "../server/local.mjs";
import worker from "../server/worker.mjs";
import {adminIconResponse} from "../server/admin-icons.mjs";
const db=database(),secret="qa-owner-secret-not-a-real-password-1234",pass="qa-staff-password-1234",env={MODE:"synthetic",DB:db,invitationPilot:true,PILOT_ADMIN_PASSWORD:secret,AI:{run:async()=>({response:"0"})},TRANSLATION_FREE_CONFIRMED:"true"};
const root=new URL("../server-build/",import.meta.url);
let base;
const server=createServer(async(req,res)=>{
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
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));base="http://127.0.0.1:"+server.address().port;
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},colorScheme:"dark"});
 await context.addInitScript(()=>localStorage.setItem("apukaveri-demo-language","ru"));
 const auth=await context.request.post(base+"/api/admin/login",{headers:{Origin:base},data:{password:secret}});
 assert.equal(auth.status(),200,await auth.text());
 await context.addCookies([{name:"ak_admin_session",value:auth.headers()["set-cookie"].match(/ak_admin_session=([^;]+)/)[1],url:base,httpOnly:true,sameSite:"Strict"}]);
 const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(String(e)));
 // Exercise the real admin legal screen and SQLite-backed API, not the QA prototype.
 await page.goto(base+"/admin#legal");
 const legal=page.locator("#adminLegalPanel"),scopeCountry=legal.getByRole("combobox",{name:"Страна",exact:true});
 const scopeLang=legal.getByRole("combobox",{name:"Язык документа",exact:true}),legalBody=legal.locator("textarea");
 await legal.waitFor();
 assert.equal(await legal.locator(":scope > label").first().evaluate(e=>e.firstChild?.textContent?.trim()),"Страна");
 assert.equal(await scopeCountry.locator("option").count(),249);
 assert.equal(await scopeCountry.inputValue(),"FI");
 await page.waitForFunction(()=>!!document.querySelector("#adminLegalPanel textarea")?.value);
 const original=await legalBody.inputValue();
 await legalBody.fill("Unsaved FI Russian draft");
 const empty=async()=>{
  await legal.getByText("Для этой страны и языка пока нет черновика.",{exact:true}).waitFor();
  assert.equal(await legalBody.inputValue(),"");
 };
 await scopeCountry.selectOption("US");await empty();
 const legalTitle=legal.locator('input[maxlength="200"]');
 await legalTitle.fill("US terms (Russian)");
 await legalBody.fill("US Russian test text");
 const saveLegal=legal.getByRole("button",{name:"Сохранить новую редакцию",exact:true});
 await saveLegal.click();
 await legal.getByRole("status").filter({hasText:/v1/}).waitFor();
 await scopeLang.selectOption("en");await empty();
 await scopeLang.selectOption("ru");await legal.getByRole("status").filter({hasText:/v1/}).waitFor();
 assert.equal(await legalBody.inputValue(),"US Russian test text");
 await scopeCountry.selectOption("RU");await empty();
 await scopeCountry.selectOption("FI");
 await legal.getByText("Не сохранено",{exact:true}).waitFor();
 assert.equal(await legalBody.inputValue(),"Unsaved FI Russian draft");
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,"legal overflow "+width);
 }
 await page.reload();
 await page.waitForFunction(text=>document.querySelector("#adminLegalPanel textarea")?.value===text,original);
 await scopeCountry.selectOption("US");await legal.getByRole("status").filter({hasText:/v1/}).waitFor();
 assert.equal(await legalBody.inputValue(),"US Russian test text");

 assert.deepEqual(errors,[]);
 console.log("PASS legal admin browser: 249 countries, one editor, independent language, country/document draft isolation and persistence across reload; widths 320–1440.");
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
