import { chromium, webkit, devices } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { database } from "../server/local.mjs";
import worker,{password} from "../server/worker.mjs";
import {adminIconResponse} from "../server/admin-icons.mjs";
const db=database(),secret="qa-owner-secret-not-a-real-password-1234",pass="qa-staff-password-1234",env={MODE:"synthetic",DB:db,invitationPilot:true,CHAT_VOICE_KEY:Buffer.alloc(32,19).toString("base64"),PILOT_ADMIN_PASSWORD:secret,TRANSLATION_FREE_CONFIRMED:"true",AI:{run:async(model,input)=>({response:input.messages[1].content==="Corrected test message"?"Исправленное тестовое сообщение":input.messages[1].content})}};
const run=(q,...a)=>db.prepare(q).bind(...a).run();
run("UPDATE translation_settings SET enabled=1 WHERE id=1");
run("INSERT INTO accounts(id,email,password,verified,pilot_role) VALUES(101,'demo-browserqa@example.invalid',?,1,'customer')",await password(pass,"qa-browser"));
run("INSERT INTO profiles(user,alias,available,city,helper_bio,helper_experience) VALUES(101,'Browser QA',1,'Joensuu','Synthetic helper introduction for browser and API tests','Synthetic test experience')");
const schedule=JSON.stringify({weekly:Object.fromEntries(Array.from({length:7},(_,i)=>[i,[{start:"00:00",end:"24:00"}]]))});
run("UPDATE profiles SET city='Kitee',category=3 WHERE user=101");
run("INSERT INTO accounts(id,email,password,verified,pilot_role) VALUES(102,'demo-browserhelper@example.invalid',?,1,'helper')",await password(pass,"qa-helper"));
run("INSERT INTO profiles(user,alias,available,city,category,schedule,helper_bio,helper_experience) VALUES(102,'Browser QA',1,'Kitee',3,?,'Synthetic helper introduction for browser and API tests','Synthetic test experience')",schedule);
run("INSERT INTO helper_business(helper,business_id,business_name,status) VALUES(102,'0000000-0','Synthetic QA','test_approved')");
const photo=Buffer.alloc(48*48*4,255).toString("base64");
for(const id of [101,102])run("INSERT INTO avatars(user,pixels) VALUES(?,?)",id,photo);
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
  const browser=await engine.launch({headless:true,...(kind==="Chromium"?{args:["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]}:{})});
  try{
   async function session(email){
    const c=await browser.newContext({...devices["iPhone 13"],viewport:{width:390,height:844},colorScheme:"dark",serviceWorkers:"block"});
    await c.addInitScript(()=>localStorage.setItem("apukaveri-demo-language","ru"));
    const auth=await c.request.post(base+"/api/login",{headers:{Origin:base},data:{email,password:pass}});
    assert.equal(auth.status(),200,await auth.text());
    await c.addCookies([{name:"ak_session",value:auth.headers()["set-cookie"].match(/ak_session=([^;]+)/)[1],url:base,httpOnly:true,sameSite:"Strict"}]);return c;
   }
   const buyer=await session("demo-browserqa@example.invalid"),helper=await session("demo-browserhelper@example.invalid");
   const a=await buyer.newPage(),b=await helper.newPage(),errors=[];
   a.on("pageerror",e=>errors.push(String(e)));b.on("pageerror",e=>errors.push(String(e)));
   await a.goto(base+"/");
   const compressed=await a.evaluate(async()=>{const {uploadAvatarPhoto}=await import("/profile-tools.mjs");const c=document.createElement("canvas");c.width=1600;c.height=1000;const ctx=c.getContext("2d");ctx.fillStyle="#28784f";ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle="#eac15d";ctx.fillRect(120,100,900,450);const blob=await new Promise(r=>c.toBlob(r,"image/png"));return uploadAvatarPhoto(new File([blob],"large.png",{type:"image/png"}));});
   assert.equal(compressed.pixels.length,12288);assert.ok(Buffer.from(compressed.jpeg,"base64").length<=204800);
   for(const context of [buyer,helper]){const r=await context.request.post(base+"/api/avatar",{headers:{Origin:base},data:compressed});assert.equal(r.status(),200,await r.text());}
   const fullPhoto=await helper.request.get(base+"/api/avatar?photo=1");assert.equal((await fullPhoto.json()).jpeg,compressed.jpeg);
   const previewData=await buyer.request.get(base+"/api/helpers/directory?id=102&photo=1");assert.equal((await previewData.json()).jpeg,compressed.jpeg);
   assert.equal((await helper.request.get(base+"/api/chat/list?photo=103")).status(),404);
   await a.locator('[data-screen-link="helpers"]:visible').first().click();
   const directory=a.locator('.directory-card[data-helper-id="102"]');await directory.waitFor();
   const person=directory.locator(".directory-person");assert.equal(await person.getAttribute("aria-expanded"),"false");
   assert.equal(await directory.locator(".directory-person-details").isVisible(),false);
   await person.locator(".avatar-preview-trigger").click();
   await a.locator(".avatar-viewer[open]").waitFor();
   const enlarged=a.locator(".avatar-viewer img");await enlarged.waitFor();assert.deepEqual(await enlarged.evaluate(img=>[img.naturalWidth,img.naturalHeight]),[768,480]);
   assert.equal(await directory.locator(".directory-person-details").isVisible(),false);
   await a.locator(".avatar-viewer-close").click();
   await a.locator(".avatar-viewer").waitFor({state:"detached"});
   await person.click();assert.equal(await person.getAttribute("aria-expanded"),"true");
   await directory.locator(".directory-person-details").waitFor();
   await person.click();assert.equal(await directory.locator(".directory-person-details").isVisible(),false);
   await person.click();
   const serviceIcon=directory.locator('.directory-service-icon[data-service-id="3"]');await serviceIcon.waitFor();
   assert.equal(await directory.locator(".directory-service-tip").isVisible(),false);
   await serviceIcon.click();await directory.locator(".directory-service-tip").waitFor();
   assert.match(await directory.locator(".directory-service-tip").innerText(),/Выгул собак/);
   assert.match(await directory.locator(".directory-service-tip").innerText(),/Бесплатно|Платно/);
   await serviceIcon.click();assert.equal(await directory.locator(".directory-service-tip").isVisible(),false);
   for(const width of [320,375,390,430]){
    await a.setViewportSize({width,height:844});
    const layout=await a.locator("#helperDirectory").evaluate(root=>{const box=root.getBoundingClientRect();return {controls:[...root.querySelectorAll(".directory-filters>input,.directory-filters>select,.directory-filters>button")].every(e=>{const r=e.getBoundingClientRect();return r.left>=box.left-1&&r.right<=box.right+1;}),scroll:document.documentElement.scrollWidth,viewport:innerWidth};});
    assert.ok(layout.controls,JSON.stringify(layout));assert.ok(layout.scroll<=layout.viewport+1,JSON.stringify(layout));
   }
   await a.setViewportSize({width:390,height:844});
   await directory.getByText("Synthetic helper introduction for browser and API tests",{exact:true}).waitFor();
   await directory.getByRole("button",{name:"Открыть полную анкету"}).click();
   const full=a.locator("#directoryProfile .directory-card");await full.waitFor();assert.equal(new URL(a.url()).hash,"#helper-profile-102");
   await full.getByText("Synthetic helper introduction for browser and API tests",{exact:true}).waitFor();
   await a.reload();await full.waitFor();
   await full.locator(".avatar-preview-trigger").click();await a.locator(".avatar-viewer[open]").waitFor();await a.keyboard.press("Escape");await a.locator(".avatar-viewer").waitFor({state:"detached"});
   await full.locator(".directory-order-service").selectOption("3:paid");
   await full.getByRole("button",{name:"Создать заказ для исполнителя"}).click();
   await a.locator("#orderDescription").waitFor();assert.equal(await a.locator("#orderCategory").inputValue(),"3");
   assert.match(await a.locator("#repeatOrder p").innerText(),/Browser QA/);
   await a.evaluate(()=>{location.hash="#helpers";});
   await a.locator("#directoryName").waitFor();
   await a.locator("#directoryName").fill("no such helper");await a.locator(".directory-filters button").click();
   await a.getByText("Подходящих анкет нет.",{exact:true}).waitFor();
   await a.locator("#directoryName").blur();
   await a.evaluate(()=>{location.hash="#home";});
   await a.locator('[data-app-screen="home"]').waitFor();
   await a.locator('[data-screen-link="create"]:visible').first().click();
   const field=a.locator("#orderDescription");await field.waitFor({state:"visible"});
   assert.equal(await field.getAttribute("required"),"");
   assert.equal(await field.getAttribute("maxlength"),"1500");
   await a.locator('[data-action="18"]:visible').click();
   assert.equal(await field.evaluate(n=>n.validity.valueMissing),true);
   const description="Browser QA: walk the dog and use the blue leash.";
   await field.fill(description);await a.locator("#labour").fill("25");
   const start=Math.ceil(Date.now()/60000)*60000+(kind==="Chromium"?3:5)*86400000;
   const created=await buyer.request.post(base+"/api/orders",{headers:{Origin:base},data:{kind:"planned",target:102,city:"Kitee",category:3,start,end:start+3600000,labour:2500,description}});
   assert.equal(created.status(),201,await created.text());const {id}=await created.json();
   // Load the request through the actual helper interface.
   await b.goto(base+"/");
   await b.locator('[data-nav="orders"]:visible').first().click();
   const card=b.locator(".order-card").filter({hasText:description}).filter({has:b.locator('[data-chat-order="'+id+'"]')});await card.waitFor();
   await card.locator('[data-chat-order="'+id+'"]').click();
   await b.locator(".chat-person").filter({hasText:"Заказчик"}).waitFor();
   await b.locator(".chat-thread-avatar").click();await b.locator(".avatar-viewer[open] img").waitFor();await b.locator(".avatar-viewer-close").click();
   assert.match(await b.locator(".chat-person").innerText(),/#101/);
   assert.match(await b.locator(".chat-recipient").innerText(),/#102.*#101/);
   assert.equal(await b.locator(".task-description-card:visible").last().innerText().then(x=>x.includes(description)),true);
   assert.equal(await b.locator(".chat-compose textarea").getAttribute("maxlength"),"1000");
   await b.locator(".chat-usage-rule").getByText("Чат предназначен",{exact:false}).waitFor();
   await b.locator(".chat-compose textarea").fill("Mistaken test message");
   await b.locator(".chat-compose > button").first().click();
   const bubble=b.locator(".chat-bubble.own").filter({hasText:"Mistaken test message"});await bubble.waitFor();
   assert.equal(await bubble.getByRole("button",{name:"Редактировать",exact:true}).isVisible(),false);
   await bubble.locator("summary").click();
   await bubble.getByRole("button",{name:"Редактировать",exact:true}).click();
   await b.locator(".chat-edit-input").fill("Corrected test message");
   await b.locator(".chat-bubble.own").getByRole("button",{name:"Сохранить",exact:true}).click();
   const revised=b.locator(".chat-bubble.own").filter({hasText:"Corrected test message"});await revised.waitFor();
   // Explicitly enable machine translation and test original toggle using a fake provider.
   const translationRequests=[];b.on("request",r=>{if(r.url().endsWith("/api/translation")&&r.method()==="POST")translationRequests.push(r);});
   await b.evaluate(()=>localStorage.setItem("apukaveri-translation-optin-user-102","1"));
   await b.evaluate(async()=>{const url=[...document.scripts].find(s=>s.src.includes("sandbox.mjs")).src;const version=new URL(url).search;const {configureTranslation}=await import("/order-chat-ui.mjs"+version);configureTranslation({scope:"user-102",enabled:true});});
   assert.equal(translationRequests.length,0);
   await revised.getByRole("button",{name:"Показать перевод",exact:true}).click();
   const translated=b.locator(".chat-bubble.own").filter({hasText:"Исправленное тестовое сообщение"});await translated.waitFor();assert.equal(translationRequests.length,1);
   await translated.getByRole("button",{name:"Показать оригинал",exact:true}).click();await revised.waitFor();
   await b.evaluate(async()=>{const version=new URL([...document.scripts].find(s=>s.src.includes("sandbox.mjs")).src).search;const {configureTranslation}=await import("/order-chat-ui.mjs"+version);configureTranslation({scope:"user-102",enabled:false});});
   await revised.waitFor();
   b.once("dialog",d=>d.accept());
   await revised.locator("summary").click();
   await revised.getByRole("button",{name:"Удалить",exact:true}).click();
   await b.locator(".chat-bubble.message-deleted").filter({hasText:"Сообщение удалено"}).waitFor();
   assert.equal(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   // Record from a synthetic audio stream (not a real microphone) in Chromium.
   if(kind==="Chromium"){
    await b.evaluate(()=>{Object.defineProperty(navigator.mediaDevices,"getUserMedia",{configurable:true,value:async()=>{const ctx=new AudioContext(),osc=ctx.createOscillator(),gain=ctx.createGain(),dest=ctx.createMediaStreamDestination();gain.gain.value=.05;osc.connect(gain);gain.connect(dest);osc.start();await ctx.resume();const track=dest.stream.getAudioTracks()[0],stop=track.stop.bind(track);track.stop=()=>{stop();osc.stop();ctx.close();};return dest.stream;}});});
    const mic=b.locator(".chat-voice-mic"),compose=b.locator(".chat-compose"),wave=b.locator(".chat-voice-wave");
    await b.locator(".chat-compose textarea").fill("Draft");assert.equal(await mic.isVisible(),false);await b.locator(".chat-compose textarea").fill("");await mic.waitFor();
    await mic.click();await b.getByRole("button",{name:"Остановить",exact:true}).waitFor();await wave.waitFor();
    assert.equal(await b.locator(".chat-compose textarea").isVisible(),false);
    await b.waitForTimeout(1100);
    assert.ok(await wave.locator("i").evaluateAll(bars=>bars.some(x=>parseFloat(x.style.height)>3)));
    for(const width of [320,375,430]){await b.setViewportSize({width,height:844});assert.ok(await compose.evaluate(c=>{const v=[...c.querySelectorAll(".chat-voice-record button,.chat-voice-field")].filter(x=>!x.hidden&&x.getClientRects().length).map(x=>x.getBoundingClientRect());return v.every(r=>Math.abs(r.top-v[0].top)<3&&r.right<=innerWidth+1&&r.left>=0);}),"one row "+width);}
    await b.getByRole("button",{name:"Удалить запись",exact:true}).click();await b.locator(".chat-compose textarea").waitFor();
    assert.equal(await b.locator(".chat-voice-field").isVisible(),false);
    await b.setViewportSize({width:390,height:844});
    await mic.click();await b.getByRole("button",{name:"Остановить",exact:true}).waitFor();await b.waitForTimeout(1100);await mic.click();
    await b.locator(".chat-voice-record audio").waitFor({state:"attached"});
    await b.getByRole("button",{name:"Воспроизвести",exact:true}).waitFor();
    assert.equal(await b.locator(".chat-compose textarea").isVisible(),false);
    const sentVoice=b.waitForResponse(r=>r.request().method()==="POST"&&new URL(r.url()).pathname==="/api/chat/pre/send");
    await b.getByRole("button",{name:"Отправить голосовое",exact:true}).click();
    const sentVoiceResponse=await sentVoice;assert.equal(sentVoiceResponse.status(),201,await sentVoiceResponse.text());
    const voice=b.locator(".chat-bubble.own .chat-voice-play");await voice.waitFor();
    const player=b.locator(".chat-bubble.own .chat-voice-message");await player.waitFor();assert.equal(await player.locator(".chat-voice-sender canvas").count(),1);
    assert.match(await player.locator(".chat-voice-duration").innerText(),/^0:0[12]$/);
    for(const width of [320,375,430,768]){await b.setViewportSize({width,height:844});assert.ok(await player.evaluate(row=>{const bubble=row.closest(".voice-bubble"),parent=bubble.parentElement,br=bubble.getBoundingClientRect(),pr=parent.getBoundingClientRect(),track=row.querySelector(".chat-voice-track").getBoundingClientRect(),play=row.querySelector(".chat-voice-play").getBoundingClientRect(),avatar=row.querySelector(".chat-voice-sender").getBoundingClientRect();return br.width>=Math.min(420,pr.width*.88)-12&&br.right<=innerWidth+1&&br.left>=0&&play.right<=track.left+1&&track.right<=avatar.left+1&&track.width>40;}),"wide voice layout "+width);}await b.setViewportSize({width:430,height:844});
    for(const width of [320,375,430]){await b.setViewportSize({width,height:844});assert.ok(await player.evaluate(c=>{const r=c.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&c.scrollWidth<=c.clientWidth+1;}),"player width "+width);}
    await b.setViewportSize({width:390,height:844});
    const audioFetch=b.waitForResponse(r=>new URL(r.url()).pathname==="/api/chat/pre/voice");
    await voice.click();const audioResponse=await audioFetch;assert.equal(audioResponse.status(),200);
    await b.locator('.chat-bubble.own .chat-voice-play[aria-label="Пауза"]').waitFor();await voice.click();await b.locator('.chat-bubble.own .chat-voice-play[aria-label="Воспроизвести"]').waitFor();
    assert.equal(await player.locator(".chat-voice-seek").isEnabled(),true);
    await player.locator(".chat-voice-seek").evaluate(n=>{n.value="0.5";n.dispatchEvent(new Event("input",{bubbles:true}));});
    let repeatLoads=0;const countLoads=r=>{if(new URL(r.url()).pathname==="/api/chat/pre/voice")repeatLoads++;};b.on("request",countLoads);await voice.click();await b.locator('.chat-bubble.own .chat-voice-play[aria-label="Пауза"]').waitFor();await voice.click();b.off("request",countLoads);assert.equal(repeatLoads,0);
   }
   // Restore native getUserMedia: the recorder-only shim always returns an audio-only stream.
   if(kind==="Chromium")await b.evaluate(()=>{delete navigator.mediaDevices.getUserMedia;});
   // Exercise real chat navigation plus a synthetic long service title in the list only.
   await b.route("**/api/chat/list",async route=>{
    const response=await route.fetch();const data=await response.json();const original=data.find(x=>x.id===id);
    if(original)data.push({...original,id:9000000+id,category:14});
    await route.fulfill({response,json:data});
   });
   await b.locator(".chat-back").first().click();
   const shortChat=b.locator('.chat-list-item[data-chat-order-id="'+id+'"]');
   const longChat=b.locator('.chat-list-item[data-chat-order-id="'+(9000000+id)+'"]');
   await shortChat.waitFor();await longChat.waitFor();
   await shortChat.locator(".avatar-preview-trigger").click();await b.locator(".avatar-viewer[open]").waitFor();assert.equal(await b.locator(".chat-thread").count(),0);await b.locator(".avatar-viewer-close").click();
   assert.match(await longChat.locator(".chat-list-service-name").innerText(),/Сборка мебели\s+и мелкий ремонт/);
   assert.equal(await b.locator(".chat-list-order-number").count(),0);
   for(const width of [320,375,390,430]){
    await b.setViewportSize({width,height:844});
    const layout=await longChat.evaluate(card=>{
     const r=sel=>card.querySelector(sel).getBoundingClientRect(),box=card.getBoundingClientRect(),name=r(".chat-list-name"),avatar=r(".chat-list-avatar"),icon=r(".chat-list-service-icon"),service=r(".chat-list-service-name");
     return {nameAbove:name.bottom<=avatar.top+1,iconBeside:icon.right<=service.left+1&&Math.abs(icon.top-service.top)<4,inside:service.right<=box.right+1&&box.right<=innerWidth+1,scroll:document.documentElement.scrollWidth<=innerWidth+1};
    });assert.ok(Object.values(layout).every(Boolean),JSON.stringify({width,...layout}));
   }
   await b.setViewportSize({width:390,height:844});
   await shortChat.click();await b.locator(".chat-person").waitFor();
   assert.match(await b.locator(".chat-person").innerText(),/#101/);
   // Bottom navigation must return to the complete inbox without losing a composed draft.
   const draft="Unsent message retained by bottom chat navigation";
   await b.locator(".chat-compose textarea").fill(draft);
   const bottomChat=b.locator('#bottomNav button[data-nav="chat"]');
   await bottomChat.click();await shortChat.waitFor();
   assert.equal(await b.locator(".chat-thread").count(),0);
   await b.locator('[data-chat-filter="unread"]').click();
   await b.locator(".chat-list-search").fill("no matching chat");
   await bottomChat.click();await shortChat.waitFor();
   assert.equal(await b.locator('[data-chat-filter="all"]').getAttribute("aria-pressed"),"true");
   assert.equal(await b.locator(".chat-list-search").inputValue(),"");
   await shortChat.click();await b.locator(".chat-compose textarea").waitFor();
   assert.equal(await b.locator(".chat-compose textarea").inputValue(),draft);
   await b.locator(".chat-compose textarea").fill("");
   await b.locator(".chat-back").first().click();await shortChat.waitFor();
   await b.unroute("**/api/chat/list");
   // Exercise the real evidence panel UI with synthetic data; server storage is tested separately.
   await b.evaluate(async()=>{const {disputeEvidencePanel}=await import("/order-chat-ui.mjs");const root=document.createElement("section");root.id="qaEvidence";document.body.append(root);window.__qaEvidencePayload=null;const panel=disputeEvidencePanel({locale:"ru",id:123,customer:101,provider:102,viewer:101,open:true,api:async(path,payload)=>{if(payload){window.__qaEvidencePayload=payload;return {id:"test-original"};}if(path.includes("&evidence="))return {note:"Synthetic original",file:{name:"receipt.pdf",mime:"application/pdf",size:18}};return window.__qaEvidencePayload?[{id:"test-original",sender:101,kind:"statement",created:Date.now()}]:[];}});root.append(panel);panel.open=true;});
   const evidence=b.locator("#qaEvidence");await evidence.locator("textarea").fill("Synthetic receipt");
   await evidence.locator('input[accept=".pdf,.jpg,.jpeg,.png,.mp4,.mov,.webm"]').setInputFiles({name:"receipt.pdf",mimeType:"application/pdf",buffer:Buffer.from("%PDF-1.7 synthetic")});
   await evidence.getByRole("button",{name:"Отправить доказательство",exact:true}).click();
   await b.waitForFunction(()=>window.__qaEvidencePayload!==null);
   assert.equal(await b.evaluate(()=>window.__qaEvidencePayload.file.base64),Buffer.from("%PDF-1.7 synthetic").toString("base64"));
   await evidence.getByRole("button",{name:"Открыть материал",exact:true}).click();
   assert.match(await evidence.getByRole("link",{name:"Скачать оригинал"}).getAttribute("href"),/download=1$/);
   await b.evaluate(()=>document.querySelector("#qaEvidence").remove());
   // Real two-party agreement through the authenticated user archive.
   const agreementId=run("INSERT INTO orders(customer,provider,category,city,start,end,kind,labour,fee,percent,model,task_description) VALUES(101,102,3,'Kitee',?,?,'planned',2500,375,15,'online','Synthetic agreement UI check')",start+14400000,start+18000000).meta.last_row_id;
   if(kind==="Chromium"){
    // Real WebRTC negotiation with fake camera/mic in two isolated browser contexts.
    await buyer.grantPermissions(["camera","microphone"],{origin:base});await helper.grantPermissions(["camera","microphone"],{origin:base});
    env.CALLS_PILOT_ENABLED="true";env.CALLS_SIGNAL_KEY=Buffer.alloc(32,23).toString("base64");
    try{
     for(const page of [a,b]){
      await page.goto(base+"/#chat");await page.reload(); // Fragment navigation alone does not reset media shims.
      const native=await page.evaluate(async()=>{const s=await navigator.mediaDevices.getUserMedia({audio:true,video:true});const tracks={audio:s.getAudioTracks().length,video:s.getVideoTracks().length};s.getTracks().forEach(t=>t.stop());return tracks;});assert.deepEqual(native,{audio:1,video:1});
      await page.locator('.chat-list-item[data-chat-order-id="'+agreementId+'"]').click();await page.locator(".ak-call-actions").waitFor();
     }
     for(const page of [a,b]){
      const original=page.viewportSize();
      const theme=await page.evaluate(()=>document.documentElement.getAttribute("data-theme"));
      await page.evaluate(()=>document.documentElement.setAttribute("data-theme","dark"));
      assert.equal(await page.locator(".chat-person .chat-profile-link").count(),page===a?1:0);
      try{
       for(const width of [320,375,390,560,561,768,1024]){
        await page.setViewportSize({width,height:844});
        const layout=await page.locator(".chat-person > .ak-call-actions").evaluate(row=>{
         const [audio,video]=Array.from(row.children,el=>el.getBoundingClientRect());
         const bounds=row.parentElement.getBoundingClientRect();
         const capsules=Array.from(row.children).every(el=>parseFloat(getComputedStyle(el).borderTopLeftRadius)>=24&&getComputedStyle(el).borderTopLeftRadius!=="50%");
         const profile=row.parentElement.querySelector(".chat-profile-link");
         const ownRow=!profile||audio.top>=profile.getBoundingClientRect().bottom;
         const icons=Array.from(row.querySelectorAll("svg"));
         const centered=icons.length===2&&icons.every((icon,i)=>{
          const box=icon.getBoundingClientRect(),r=[audio,video][i];
          return Math.abs(box.left+box.width/2-r.left-r.width/2)<1&&Math.abs(box.top+box.height/2-r.top-r.height/2)<1;
         });
         return {fits:audio.left>=bounds.left-1&&video.right<=bounds.right+1&&audio.left>=0&&video.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1,
          equal:Math.abs(audio.width-video.width)<1&&Math.abs(audio.top-video.top)<1&&video.left>=audio.right,
          size:centered&&(capsules&&ownRow&&Math.abs(video.left-audio.right-10)<1&&[audio,video].every(r=>r.height===48&&Math.abs(r.width-(bounds.width-10)/2)<1))};
        });
        assert.ok(layout.fits&&layout.equal&&layout.size,JSON.stringify({width,layout}));
       }
      }finally{
       await page.setViewportSize(original);
       await page.evaluate(value=>{if(value===null)document.documentElement.removeAttribute("data-theme");else document.documentElement.setAttribute("data-theme",value);},theme);
      }
     }
     const diagnoses=await a.evaluate(async()=>{const {callFailureText}=await import("/order-chat-ui.mjs");const result={};for(const lang of ["ru","fi","en"]){result[lang]=[callFailureText(lang,"media",{name:"NotAllowedError",message:"PRIVATE_FIXTURE"}),callFailureText(lang,"media",{name:"NotReadableError"}),callFailureText(lang,"request",{status:409}),callFailureText(lang,"request",{status:503}),callFailureText(lang,"connection"),callFailureText(lang,"request",{status:403}),callFailureText(lang,"unexpected",{message:"PRIVATE_FIXTURE"})];}return result;});
     for(const labels of Object.values(diagnoses)){assert.equal(new Set(labels).size,7);assert.ok(labels.every(t=>typeof t==="string"&&t.length>10&&!t.includes("PRIVATE_FIXTURE")));}
     console.log("PASS Chromium: localized, allowlisted call diagnostics without raw errors");
     // Local fixture only: silent MPEG-1 Layer III frames. No private recording or live requests.
     const frames=Buffer.alloc(417*292);
     for(let i=0;i<frames.length;i+=417)frames.set([0xff,0xfb,0x90,0x64],i);
     for(const page of [a,b])await page.route("**/qa-apukaveri-chime.mp3",route=>route.fulfill({contentType:"audio/mpeg",body:frames}));
     const ringtone=await a.evaluate(async()=>{
      const {createCallRinger}=await import("/order-chat-ui.mjs");let now=100,next=0,created=0,starts=0,stops=0,closed=0;const timers=new Map();
      const param=()=>({setValueAtTime(){},linearRampToValueAtTime(){}});
      const context={state:"suspended",currentTime:0,destination:{},resume(){this.state="running";return Promise.resolve();},close(){this.state="closed";closed++;return Promise.resolve();},decodeAudioData(data,ok){ok({duration:7.632});},createBufferSource(){return {connect(){},disconnect(){},start(){if(this.loop)starts++;},stop(){stops++;}};},createGain(){return {gain:param(),connect(){},disconnect(){}};}};
      const ringer=createCallRinger({makeContext:()=>{created++;return context;},schedule:fn=>{timers.set(++next,fn);return next;},cancel:id=>timers.delete(id),clock:()=>now});
      const checks=[];ringer.setRinging(true,200);checks.push(created===0&&starts===0&&timers.size===0);
      await ringer.arm();checks.push(ringer.ready&&created===1&&starts===1&&ringer.signalState()==="scheduled"&&timers.size===0);
      ringer.setRinging(true,200);checks.push(starts===1&&ringer.signalState()==="scheduled"&&timers.size===0);
      ringer.stop();checks.push(timers.size===0&&stops>=2);
      ringer.setRinging(true,200);checks.push(starts===2&&ringer.signalState()==="scheduled"&&timers.size===0);
      now=200;ringer.setRinging(true,200);checks.push(ringer.signalState()!=="scheduled"&&timers.size===0&&starts===2);
      ringer.setRinging(true,200);checks.push(starts===2&&timers.size===0);
      ringer.setRinging(true,300);checks.push(starts===3&&ringer.signalState()==="scheduled"&&timers.size===0);
      ringer.dispose();checks.push(!ringer.ready&&closed===1&&timers.size===0);
      return checks;
     });
     assert.equal(ringtone.length,9);assert.ok(ringtone.every(Boolean),"ringtone lifecycle assertions");
     console.log("PASS Chromium: ringtone gesture gate, duplicate prevention, expiry and cleanup");
     const recoveryChecks=await a.evaluate(async()=>{
      const {createCallRecovery}=await import("/order-chat-ui.mjs");let next=0,expired=0;const timers=new Map(),changes=[],checks=[];
      const recovery=createCallRecovery({schedule:(fn,ms)=>{timers.set(++next,{fn,ms});return next;},cancel:id=>timers.delete(id),onChange:v=>changes.push(v),onExpired:()=>expired++});
      recovery.update("connected");checks.push(!recovery.reconnecting&&timers.size===0);
      recovery.update("disconnected");const stale=[...timers.values()][0];checks.push(recovery.reconnecting&&stale.ms===15000);
      recovery.update("disconnected");recovery.update("connecting");checks.push(timers.size===1);
      recovery.update("connected");stale.fn();checks.push(!recovery.reconnecting&&timers.size===0&&expired===0);
      recovery.update("disconnected");const timeout=[...timers.values()][0];timers.clear();timeout.fn();timeout.fn();checks.push(!recovery.reconnecting&&expired===1);
      recovery.update("disconnected");const old=[...timers.values()][0];recovery.reset();old.fn();checks.push(!recovery.reconnecting&&expired===1&&timers.size===0);
      recovery.update("failed");checks.push(expired===2);
      checks.push(JSON.stringify(changes)==="[true,false,true,false,true,false]");
      return checks;
     });
     assert.equal(recoveryChecks.length,8);assert.ok(recoveryChecks.every(Boolean),"call recovery lifecycle");
     console.log("PASS Chromium: bounded reconnect grace, recovery, timeout and stale callback cancellation");
     const pollChecks=await a.evaluate(async()=>{
      const {isTransientCallPollError,createCallRecovery}=await import("/order-chat-ui.mjs");
      const cases=[[{status:503},true],[{status:500},true],[{status:599},true],[{name:"TypeError"},true],[{name:"NetworkError"},true],[{name:"AbortError"},true],[{code:"offline"},true],[{status:401,name:"TypeError"},false],[{status:403},false],[{status:404},false],[{status:409},false],[{status:429},false],[{},false],[{status:600},false]];
      const checks=cases.map(([error,expected])=>isTransientCallPollError(error)===expected);
      let callback,delay,expired=0,cancelled=0;
      const grace=createCallRecovery({grace:10000,schedule:(fn,ms)=>{callback=fn;delay=ms;return 1;},cancel:()=>cancelled++,onExpired:()=>expired++});
      grace.update("disconnected");const stale=callback;grace.update("disconnected");checks.push(delay===10000&&callback===stale);
      grace.reset();stale();checks.push(cancelled===1&&expired===0);
      grace.update("disconnected");callback();checks.push(expired===1&&!grace.reconnecting);
      return checks;
     });
     assert.equal(pollChecks.length,17);assert.ok(pollChecks.every(Boolean),"bounded transient signaling poll classification and grace");

     const callEvents=[];for(const [page,label] of [[a,"customer"],[b,"helper"]])page.on("response",response=>{const path=new URL(response.url()).pathname;if(path.startsWith("/api/calls/")&&path!=="/api/calls/current")callEvents.push({label,path,status:response.status()});});
     // The preliminary request is still open; use its existing authorized chat.
     for(const page of [a,b]){await page.locator(".chat-back").first().click();await page.locator('.chat-list-item[data-chat-order-id="'+id+'"]').click();await page.locator(".ak-call-actions").waitFor();}
     // Observe real oscillator starts without resuming audio or creating a gesture.
     const observeRing=async page=>page.evaluate(()=>{
      window.__ringStarts=0;
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
       const result=start.apply(this,args);
       if(document.querySelector(".ak-call-incoming"))window.__ringStarts++;
       return result;
      };
     });
     const settings=b.locator(".ak-ring-settings");
     await settings.locator("summary").click();
     const volume=settings.getByRole("slider",{name:"Громкость мелодии звонка"});
     await volume.press("End");assert.equal(await volume.inputValue(),"100");
     await volume.press("ArrowLeft");assert.equal(await volume.inputValue(),"99");
     await settings.getByRole("button",{name:"Прослушать"}).press("Enter");
     await b.waitForFunction(()=>document.querySelector(".ak-ring-result")?.textContent.includes("Web Audio"));
     await settings.locator("summary").click();
     await b.goto(base+"/#home");await b.waitForFunction(()=>location.hash==="#home"&&!document.querySelector('[data-app-screen="home"]')?.hidden);
     await observeRing(b);
     const preStarted=a.waitForResponse(r=>new URL(r.url()).pathname==="/api/calls/start"&&r.request().method()==="POST");
     await a.locator(".ak-call-actions .ak-call-audio").click();const preResponse=await preStarted;assert.equal(preResponse.status(),201);assert.equal(preResponse.request().postDataJSON().helper,102);
     // Incoming outside chat after a trusted settings preview.
     const dialog=b.getByRole("dialog",{name:/Входящий звонок/});
     await dialog.waitFor({state:"visible"});
     assert.equal(await dialog.count(),1);
     assert.equal(await dialog.locator("button").count(),2);
     assert.equal(await dialog.locator(".ak-call-ringtone").count(),0);
     assert.ok((await dialog.locator(".ak-call-name").innerText()).trim());
     for(const label of ["Ответить","Отклонить"]){
      const choice=dialog.getByRole("button",{name:label,exact:true});
      assert.equal((await choice.innerText()).trim(),label);
      assert.equal(await choice.isVisible(),true);
     }
     assert.equal(await b.evaluate(()=>location.hash),"#home");
     await b.waitForFunction(()=>window.__ringStarts>0);
     await b.waitForFunction(()=>document.querySelector(".ak-ring-last")?.dataset.state==="scheduled");
     assert.equal(callEvents.filter(e=>e.label==="helper"&&e.path==="/api/calls/accept").length,0);
     await b.evaluate(()=>Object.defineProperty(navigator.mediaDevices,"getUserMedia",{configurable:true,value:async()=>{throw new DOMException("PRIVATE_FIXTURE","NotAllowedError");}}));
     await b.locator('.ak-call-controls button[aria-label="Ответить"]').click();
     await b.locator(".ak-call-diagnostic[role=alert]").filter({hasText:"Разрешите доступ к микрофону"}).waitFor();
     assert.equal(await b.locator('.ak-call-controls button[aria-label="Ответить"]').isEnabled(),true);
     assert.equal(await b.locator(".ak-call-status").textContent(),"Входящий звонок");
     assert.equal(callEvents.filter(e=>e.label==="helper"&&e.path==="/api/calls/accept").length,0);
     assert.equal(await b.getByText("PRIVATE_FIXTURE",{exact:true}).count(),0);
     await b.evaluate(()=>{delete navigator.mediaDevices.getUserMedia;});
     await b.locator('.ak-call-controls button[aria-label="Ответить"]').click();
     await b.locator(".ak-call-diagnostic").waitFor({state:"hidden"});
     await dialog.waitFor({state:"detached"});
     console.log("PASS Chromium: permission failure leaves incoming call available for retry");
     for(const page of [a,b])await page.waitForFunction(()=>/^\d+:\d\d$/.test(document.querySelector(".ak-call-status")?.textContent||""),{},{timeout:30000});
     assert.equal(await b.evaluate(()=>location.hash),"#home");await b.goto(base+"/#chat");await b.waitForFunction(()=>/^\d+:\d\d$/.test(document.querySelector(".ak-call-status")?.textContent||""));
     console.log("PASS Chromium: incoming call outside chat and navigation preserves connection");
     const preEnded=a.waitForResponse(r=>new URL(r.url()).pathname==="/api/calls/end"&&r.request().method()==="POST");await a.locator(".ak-call-controls .ak-call-end").click();assert.equal((await preEnded).status(),200);await b.locator(".ak-call-screen").waitFor({state:"detached"});
     console.log("PASS Chromium: audio call before accepting order");
     for(const page of [a,b]){await page.locator(".chat-back").first().click();await page.locator('.chat-list-item[data-chat-order-id="'+agreementId+'"]').click();await page.locator(".ak-call-actions").waitFor();}
     await a.locator(".ak-call-actions .ak-call-audio").click();
     await b.locator(".ak-call-screen").waitFor();await b.locator('.ak-call-controls button[aria-label="Ответить"]').click();
     for(const page of [a,b]){await page.waitForFunction(()=>/^\d+:\d\d$/.test(document.querySelector(".ak-call-status")?.textContent||""),{},{timeout:30000});assert.equal(await page.locator(".ak-call-avatar canvas").count(),1);}
     await a.locator('.ak-call-controls button[aria-label="Микрофон"]').click();assert.equal(await a.locator('.ak-call-controls button[aria-label="Микрофон"]').getAttribute("aria-pressed"),"true");
     const ended=a.waitForResponse(r=>new URL(r.url()).pathname==="/api/calls/end"&&r.request().method()==="POST");
     await a.locator(".ak-call-controls .ak-call-end").click();assert.equal((await ended).status(),200);await b.locator(".ak-call-screen").waitFor({state:"detached"});
     console.log("PASS Chromium: connected audio call, mute, hangup");
     await b.evaluate(()=>{
      const native=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      window.__videoCaptures=[];
      Object.defineProperty(navigator.mediaDevices,"getUserMedia",{configurable:true,value:async opts=>{
       window.__videoCaptures.push(opts);return native(opts);
      }});
     });
     // Real RTCRtpSender and video tracks, two synthetic identities on the CI camera.
     await a.evaluate(()=>{
      const devices=navigator.mediaDevices,acquire=devices.getUserMedia.bind(devices);
      Object.defineProperty(devices,"enumerateDevices",{configurable:true,value:async()=>["user","environment"].map(deviceId=>({deviceId,kind:"videoinput"}))});
      Object.defineProperty(devices,"getUserMedia",{configurable:true,value:async options=>{
       const face=options.video?.facingMode?.exact||"user";
       const media=options.audio===false?new MediaStream([document.querySelector(".ak-call-local").srcObject.getVideoTracks()[0].clone()]):await acquire(options);
       const track=media.getVideoTracks()[0];
       if(track){
        const settings=track.getSettings.bind(track);
        track.getSettings=()=>({...settings(),deviceId:face,facingMode:face});
       }
       return media;
      }});
     });
     await a.locator(".ak-call-actions .ak-call-video").click();await b.locator('.ak-call-controls button[aria-label="Ответить"]').click();
     try{for(const page of [a,b]){
      await page.locator(".ak-call-video-active").waitFor({timeout:30000});
      await page.waitForFunction(()=>{const v=document.querySelector(".ak-call-remote");return v?.srcObject?.getVideoTracks().some(t=>t.readyState==="live")&&v.videoWidth>0&&v.videoHeight>0;},{},{timeout:30000});
     }}catch(err){console.log("Synthetic call HTTP statuses",JSON.stringify(callEvents));for(const [page,label] of [[a,"customer"],[b,"helper"]])console.log(label,await page.evaluate(()=>{const v=document.querySelector(".ak-call-remote"),l=document.querySelector(".ak-call-local");return {status:document.querySelector(".ak-call-status")?.textContent||null,remoteTracks:v?.srcObject?.getTracks().map(t=>({kind:t.kind,state:t.readyState,muted:t.muted})),localTracks:l?.srcObject?.getTracks().map(t=>({kind:t.kind,state:t.readyState})),width:v?.videoWidth||0,height:v?.videoHeight||0};}));throw err;}
     console.log("PASS Chromium: two-way video frames received");
     const flip=a.getByRole("button",{name:"Переключить камеру",exact:true});
     await flip.waitFor();
     await a.evaluate(()=>{window.__callMic=document.querySelector(".ak-call-local").srcObject.getAudioTracks()[0];});
     const initialSize=a.viewportSize();
     for(const width of [320,375,390,768,1024]){
      await a.setViewportSize({width,height:width===768?1024:width===1024?768:844});
      const swap=a.locator(".ak-call-swap");
      for(const changed of [false,true,false]){
       if(await swap.getAttribute("aria-pressed")!==String(changed))await swap.click();
       assert.equal(await swap.getAttribute("aria-pressed"),String(changed));
       assert.ok(await swap.evaluate((button,changed)=>{
        const rect=name=>document.querySelector(".ak-call-"+name).getBoundingClientRect();
        const small=rect(changed?"remote":"local"),large=rect(changed?"local":"remote"),hit=button.getBoundingClientRect();
        const title=rect("title"),name=rect("name"),timer=rect("status"),group=rect("identity");
        if(group.top>80||group.right>small.left||timer.bottom>innerHeight/3||
           name.top<title.bottom-1||name.top-title.bottom>12||timer.top<name.bottom-1||timer.top-name.bottom>12)return false;
        return large.width>=innerWidth-2&&small.width<=150&&small.left>innerWidth/2&&Math.abs(hit.left-small.left)<1&&Math.abs(hit.height-small.height)<1;
       },changed),"preview geometry "+width);
      }
      assert.ok(await a.locator(".ak-call-controls").evaluate(row=>{
       const buttons=Array.from(row.querySelectorAll(".ak-call-action"));
       const boxes=buttons.map(button=>button.getBoundingClientRect());
       if(!buttons.every((button,i)=>{
        const svg=button.querySelector("svg").getBoundingClientRect(),box=boxes[i];
        return svg.width>0&&svg.height>0&&Math.abs(svg.left+svg.width/2-box.left-box.width/2)<1&&
         Math.abs(svg.top+svg.height/2-box.top-box.height/2)<1;
       }))return false;
       return boxes.length===4&&boxes.every((r,i)=>r.width>=44&&r.height>=44&&r.left>=0&&r.right<=innerWidth+1&&
        r.bottom<=innerHeight+1&&Math.abs(r.top-boxes[0].top)<1&&(!i||r.left>=boxes[i-1].right));
      }),"in-call buttons fit "+width);
     }
     await a.setViewportSize(initialSize);
     for(const face of ["environment","user"]){
      await flip.click();
      await a.waitForFunction(expected=>{
       const media=document.querySelector(".ak-call-local").srcObject;
       return media.getVideoTracks()[0].getSettings().facingMode===expected&&media.getAudioTracks()[0]===window.__callMic&&window.__callMic.readyState==="live";
      },face);
      await b.waitForFunction(()=>document.querySelector(".ak-call-remote")?.srcObject?.getVideoTracks().some(t=>!t.muted&&t.readyState==="live"));
     }
     await a.evaluate(()=>{delete navigator.mediaDevices.getUserMedia;delete navigator.mediaDevices.enumerateDevices;delete window.__callMic;});
     await a.locator('.ak-call-controls button[aria-label="Камера"]').click();await b.locator(".ak-call-avatar").waitFor();assert.equal(await b.locator(".ak-call-remote").isVisible(),false);assert.equal(await flip.isDisabled(),true);
     await a.locator('.ak-call-controls button[aria-label="Камера"]').click();await b.locator(".ak-call-video-active").waitFor();await b.waitForFunction(()=>document.querySelector(".ak-call-remote")?.videoWidth>0);
     assert.deepEqual(await b.evaluate(()=>window.__videoCaptures),[{audio:true,video:true}]);
     await b.evaluate(()=>{delete navigator.mediaDevices.getUserMedia;delete window.__videoCaptures;});
     console.log("PASS Chromium: camera off/on and peer avatar fallback");
     await b.locator(".ak-call-controls .ak-call-end").click();await a.locator(".ak-call-screen").waitFor({state:"detached"});
     // Reverse direction, fresh receiver outside chat and no prior gesture.
     await a.goto(base+"/#home");await a.reload();
     await a.locator('[data-app-screen="home"]').waitFor({state:"visible"});
     await observeRing(a);
     await b.locator(".ak-call-actions .ak-call-audio").click();
     const reverse=a.getByRole("dialog",{name:/Входящий звонок/});
     await reverse.waitFor({state:"visible"});
     assert.equal(await reverse.count(),1);
     assert.equal(await a.evaluate(()=>window.__ringStarts),0);
     assert.equal(await reverse.locator("button").count(),2);
     assert.equal(await reverse.locator(".ak-call-ringtone").count(),0);
     assert.equal(await a.locator(".ak-ring-last").getAttribute("data-state"),"cold");
     await reverse.locator(".ak-call-name").click();
     await a.waitForFunction(()=>window.__ringStarts>0);
     await a.waitForFunction(()=>document.querySelector(".ak-ring-last")?.dataset.state==="scheduled");
     await reverse.getByRole("button",{name:"Отклонить",exact:true}).click();
     await reverse.waitFor({state:"detached"});
     await b.locator(".ak-call-screen").waitFor({state:"detached"});
    }finally{delete env.CALLS_PILOT_ENABLED;delete env.CALLS_SIGNAL_KEY;}
   }
   async function reviewAgreement(page){
    await page.goto(base+"/#contracts");
    const panel=page.locator('[data-app-screen="contracts"] .contracts-panel');await panel.waitFor();
    await panel.locator(".contract-list-card").filter({hasText:"AK-"+String(agreementId).padStart(6,"0")}).click();
    await panel.locator(".contract-document").first().waitFor();
    assert.match(await panel.locator(".contract-document").first().innerText(),/Synthetic agreement UI check/);
    const checkbox=panel.locator(":scope > div > .contract-consent input"),submit=panel.locator(":scope > div > .contract-consent+button");
    assert.equal(await submit.isEnabled(),false);await checkbox.check();assert.equal(await submit.isEnabled(),true);
    await submit.click();await checkbox.waitFor({state:"detached"});
    for(const width of [320,390,768]){await page.setViewportSize({width,height:844});assert.ok(await panel.evaluate(e=>document.documentElement.scrollWidth<=innerWidth+1&&e.getBoundingClientRect().right<=innerWidth+1),"agreement layout "+width);}
   }
   run("UPDATE insurance_demo_settings SET enabled=1,version=version+1 WHERE id=1");
   await reviewAgreement(a);await reviewAgreement(b);
   const v=await (await buyer.request.get(base+"/api/contracts?id="+agreementId)).json();assert.equal(v.status,"accepted");assert.equal(v.current.acceptances.length,2);assert.equal(v.insurance_demo.snapshot.premium_cents,75);
   async function insuranceExercise(page,actionName){
    const panel=page.locator('[data-app-screen="contracts"] .contracts-panel');
    await panel.getByRole("button",{name:"Обновить",exact:true}).click();
    await panel.locator(".contract-list-card").filter({hasText:"AK-"+String(agreementId).padStart(6,"0")}).click();
    const submit=panel.getByRole("button",{name:actionName,exact:true});await submit.waitFor();
    assert.equal(await submit.isEnabled(),false);await panel.locator(".contract-version .contract-consent input").check();
    const response=page.waitForResponse(r=>r.url().endsWith("/api/contracts/insurance")&&r.request().method()==="POST");
    await submit.click();assert.equal((await response).status(),200);
    await submit.waitFor({state:"detached"});
   }
   await insuranceExercise(a,"Принять условия");await insuranceExercise(b,"Принять условия");await insuranceExercise(a,"Имитировать оплату взноса");
   const q=(await (await buyer.request.get(base+"/api/contracts?id="+agreementId)).json()).insurance_demo;assert.equal(q.status,"simulated_issued");assert.equal(q.real_charge_cents,0);assert.equal(q.wallet_debit_cents,0);
   run("UPDATE insurance_demo_settings SET enabled=0,version=version+1 WHERE id=1");
   assert.deepEqual(errors,[]);
   await buyer.close();await helper.close();
   console.log("PASS "+kind+": task field, mandatory validation, recipient identity, message edit and deletion");
  }finally{await browser.close();}
 }
}finally{await new Promise(resolve=>server.close(resolve));}
