import { chromium, webkit, devices } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { database } from "../server/local.mjs";
import worker,{password} from "../server/worker.mjs";
import {adminIconResponse} from "../server/admin-icons.mjs";
const db=database(),secret="qa-owner-secret-not-a-real-password-1234",pass="qa-staff-password-1234",env={MODE:"synthetic",DB:db,invitationPilot:true,PILOT_ADMIN_PASSWORD:secret};
const run=(q,...a)=>db.prepare(q).bind(...a).run();
run("INSERT INTO accounts(id,email,password,verified,pilot_role) VALUES(101,'demo-browserqa@example.invalid',?,1,'customer')",await password(pass,"qa-browser"));
run("INSERT INTO profiles(user,alias,available,city,helper_bio,helper_experience) VALUES(101,'Browser QA',1,'Joensuu','Synthetic helper introduction for browser and API tests','Synthetic test experience')");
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
try{
 for(const [engine,kind] of [[chromium,"Chromium"],[webkit,"WebKit"]]){
  const browser=await engine.launch({headless:true});
  try{
   const context=await browser.newContext({...devices["iPhone 13"],viewport:{width:390,height:844},colorScheme:"dark",serviceWorkers:"block"});
   const auth=await context.request.post(base+"/api/login",{headers:{Origin:base},data:{email:"demo-browserqa@example.invalid",password:pass}});
   assert.equal(auth.status(),200,await auth.text());
   await context.addCookies([{name:"ak_session",value:auth.headers()["set-cookie"].match(/ak_session=([^;]+)/)[1],url:base,httpOnly:true,sameSite:"Strict"}]);
   for(const lang of ["ru","fi","en"]){
    await context.addInitScript(v=>localStorage.setItem("apukaveri-demo-language",v),lang);
    const page=await context.newPage();
    await page.goto(base+"/");
    await page.locator('[data-screen-link="create"]:visible').first().click();
    await page.locator("#orderCategory").waitFor({state:"visible"});
    for(const width of [320,375,390,414,768]){
     await page.setViewportSize({width,height:844});
     const result=await page.evaluate(()=>{
      const s=document.querySelector("#orderCategory");
      const opt=document.createElement("option");opt.textContent="Very long service category / Очень длинное название услуги / Erittäin pitkä palveluluokan nimi";opt.value="qa-long";s.append(opt);s.value=opt.value;
      const form=document.querySelector("#createOrderFields").getBoundingClientRect();
      const ids=["orderMunicipality","orderCity","orderCategory","labour","orderDate","orderStart","orderEnd"];
      const bad=ids.filter(id=>{const r=document.getElementById(id).getBoundingClientRect();return r.left<form.left-1||r.right>form.right+1||r.right>innerWidth+1||r.width<=0;});
      const out={bad,scroll:document.documentElement.scrollWidth,viewport:innerWidth};
      opt.remove();return out;
     });
     assert.deepEqual(result.bad,[],kind+" "+lang+" "+width);
     assert.ok(result.scroll<=result.viewport+1,JSON.stringify({kind,lang,width,...result}));
    }
    await page.close();
   }
   console.log("PASS "+kind+": booking fields and page width, three languages, 320/375/390/414/768px");
  }finally{await browser.close();}
 }
}finally{await new Promise(resolve=>server.close(resolve));}
