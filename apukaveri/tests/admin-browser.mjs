import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { database } from "../server/local.mjs";
import worker,{password} from "../server/worker.mjs";
import cloud from "../server/cloud.mjs";
import {adminIconResponse} from "../server/admin-icons.mjs";
const db=database(),secret="qa-owner-secret-not-a-real-password-1234",pass="qa-staff-password-1234",env={MODE:"synthetic",DB:db,invitationPilot:true,PILOT_ADMIN_PASSWORD:secret,AI:{run:async()=>({response:"0"})},TRANSLATION_FREE_CONFIRMED:"true"};
const run=(q,...a)=>db.prepare(q).bind(...a).run();
run("INSERT INTO accounts(id,email,password,verified,pilot_role) VALUES(101,'demo-browserqa@example.invalid',?,1,'helper')",await password(pass,"qa-browser"));
run("INSERT INTO profiles(user,alias,available,city,helper_bio,helper_experience) VALUES(101,'Browser QA',1,'Joensuu','Synthetic helper introduction for browser and API tests','Synthetic test experience')");
run("INSERT INTO helper_business(helper,business_id,business_name,status) VALUES(101,'1234567-1','Synthetic Review QA','pending')");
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
const browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},colorScheme:"dark"});
 await context.addInitScript(()=>localStorage.setItem("apukaveri-demo-language","ru"));
 const auth=await context.request.post(base+"/api/admin/login",{headers:{Origin:base},data:{password:secret}});
 assert.equal(auth.status(),200,await auth.text());
 await context.addCookies([{name:"ak_admin_session",value:auth.headers()["set-cookie"].match(/ak_admin_session=([^;]+)/)[1],url:base,httpOnly:true,sameSite:"Strict"}]);
 const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(String(e)));
 await page.goto(base+"/admin#users");
 await page.locator('[data-admin-screen="users"] .user-card').filter({has:page.locator(".user-names strong").filter({hasText:/^Browser QA$/})}).waitFor();
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,"overflow "+width);
 }
 // Desktop sidebar stays independently scrollable even in a short browser window.
 for(const height of [540,720]){
  await page.setViewportSize({width:1280,height});
  const sidebar=page.locator("#adminSidebar"),last=sidebar.locator('button[data-admin-page="backups"]');
  await last.waitFor({state:"visible"});
  await sidebar.evaluate(e=>{e.scrollTop=0;});
  const metrics=await sidebar.evaluate(e=>({height:e.clientHeight,total:e.scrollHeight,overflow:getComputedStyle(e).overflowY}));
  assert.equal(metrics.overflow,"auto");assert.ok(metrics.total>metrics.height,"sidebar must overflow at short height");
  const bounds=await sidebar.boundingBox();await page.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
  const oldY=await page.evaluate(()=>scrollY);await page.mouse.wheel(0,1200);
  await page.waitForFunction(()=>{const e=document.getElementById("adminSidebar");return e.scrollTop>0&&e.scrollTop+e.clientHeight>=e.scrollHeight-2;});
  assert.equal(await page.evaluate(()=>scrollY),oldY,"sidebar scrolling must not move page");
  const bottom=await last.boundingBox();assert.ok(bottom.y>=0&&bottom.y+bottom.height<=height+1,"last menu button must be visible");
  await last.click();await page.waitForURL(/#backups$/);
  // Clicking last leaves it focused; focus another item first to test a real focus transition.
  await sidebar.locator("button").first().focus();
  await sidebar.evaluate(e=>{e.scrollTop=0;});
  await last.focus();
  await page.waitForFunction(()=>{const e=document.getElementById("adminSidebar"),b=e.querySelector('[data-admin-page="backups"]');const r=b.getBoundingClientRect();return document.activeElement===b&&e.scrollTop>0&&r.top>=0&&r.bottom<=innerHeight+1;},{},{timeout:5000});
  await sidebar.locator('[data-admin-page="settings"]').click();await page.waitForURL(/#settings$/);
  await page.evaluate(()=>{location.hash="settings-update";});
  await page.locator('[data-settings-panel="update"]').waitFor({state:"visible"});
  console.log("PASS desktop sidebar wheel, keyboard and update settings at height "+height);
 }
 // Every screen uses the same compact tokens and fits narrow and desktop viewports.
 for(const mode of ["dark","light"]){
  await page.evaluate(m=>document.documentElement.dataset.theme=m,mode);
  for(const width of [320,390,768,1440]){
   await page.setViewportSize({width,height:900});
   for(const key of ["overview","users","orders","disputes","finance","services","business","analytics","logs","settings","insurance","contracts"]){
    await page.evaluate(k=>{location.hash=k},key);
    const screen=page.locator('[data-admin-screen="'+key+'"]');await screen.waitFor({state:"visible"});
    const metrics=await screen.evaluate(e=>({viewport:innerWidth,scroll:document.documentElement.scrollWidth,width:e.getBoundingClientRect().width,buttons:[...e.querySelectorAll("button:not(.admin-kpi)")].filter(b=>b.getClientRects().length).map(b=>({height:b.getBoundingClientRect().height,width:b.getBoundingClientRect().width}))}));
    assert.ok(metrics.scroll<=metrics.viewport+1,mode+" "+key+" "+width+" overflow");
    assert.ok(metrics.buttons.every(b=>b.width<=metrics.width+1),mode+" "+key+" "+width+" button overflow");
   }
  }
 }
 await page.setViewportSize({width:390,height:844});
 // Regression: visible field validation and date/filter reset (Nail's report).
 await page.goto(base+"/admin#finance");
 await page.locator('[data-admin-fold="finance-entry"] > summary').click();
 await page.locator("#order").fill("-1");await page.locator("#amount").fill("0");
 await page.locator("#entry").click();
 assert.match(await page.locator("#entryStatus").innerText(),/положительный номер заказа/);
 await page.goto(base+"/admin#orders");
 await page.locator('[data-admin-fold="order-filter"] > summary').click();
 assert.equal(await page.locator("#category").evaluate(e=>e.tagName),"SELECT");
 await page.locator("#city").fill("Hel");await page.locator("#from").fill("2026-12-03");await page.locator("#to").fill("2026-12-01");
 await page.locator("#filter").click();assert.match(await page.locator("#filterStatus").innerText(),/Начальная дата/);
 await page.locator("#from").fill("2026-12-01");await page.locator("#to").fill("2026-12-02");
 const report=page.waitForResponse(r=>r.url().includes("/api/admin/report?")&&r.ok());await page.locator("#filter").click();await report;
 await page.locator('[data-admin-fold="order-list"][open]').waitFor();assert.equal(await page.locator("#city").inputValue(),"Hel");
 await page.locator("#clearFilters").click();await page.waitForFunction(()=>document.querySelector("#city")?.value==="");assert.equal(await page.locator("#from").inputValue(),"");
 const ticket=run("INSERT INTO events(actor,kind,detail) VALUES(101,'site_feedback_created',?)",JSON.stringify({type:"idea",text:"Synthetic support inbox example"})).meta.last_row_id;
 run("INSERT INTO events(actor,kind,detail) VALUES(101,'site_feedback_closed',?)",JSON.stringify({ticket:Number(ticket),text:""}));
 await page.goto(base+"/admin#disputes");
 const feedback=page.locator('[data-feedback-ticket="'+ticket+'"]');
 await feedback.waitFor();assert.equal(await feedback.getAttribute("open"),null);
 assert.equal(await feedback.locator(".messenger-history").count(),0);
 await page.locator('[data-inbox-filter="type"]').selectOption("bug");await feedback.waitFor({state:"detached"});
 await page.locator('[data-inbox-filter="type"]').selectOption("idea");await feedback.waitFor();
 await feedback.locator("summary").click();await feedback.locator(".messenger-history").waitFor();
 page.once("dialog",d=>d.accept());await feedback.getByRole("button",{name:"В архив",exact:true}).click();await feedback.waitFor({state:"detached"});
 await page.locator('[data-inbox-box="archive"]').click();await feedback.waitFor();assert.equal(await feedback.getAttribute("open"),null);
 await feedback.locator("summary").click();await feedback.locator(".messenger-history").waitFor();
 page.once("dialog",d=>d.accept());await feedback.getByRole("button",{name:"Удалить в корзину",exact:true}).click();await feedback.waitFor({state:"detached"});
 await page.locator('[data-inbox-box="trash"]').click();await feedback.waitFor();await feedback.locator("summary").click();
 await feedback.getByRole("button",{name:"Вернуть во входящие",exact:true}).click();await feedback.waitFor({state:"detached"});
 await page.locator("#disputesTab").click();await page.locator("#supportCenter").waitFor();assert.equal(await page.locator("#feedbackAdmin").isVisible(),false);
 await page.locator("#supportTab").click();await page.locator("#feedbackAdmin").waitFor();
 await page.goto(base+"/admin#settings");
 await page.locator('[data-settings-home]').waitFor();
 assert.equal(await page.locator('[data-settings-topic]').count(),8);
 assert.equal(await page.locator('#jessicaAdmin').isVisible(),false);
 for(const key of ["update","notifications","translation","jessica","account"]){
  await page.locator('[data-settings-topic="'+key+'"]').click();
  await page.locator('[data-settings-panel="'+key+'"]').waitFor();
  assert.equal(await page.locator('[data-settings-home]').isVisible(),false);
  assert.equal(await page.locator('[data-settings-panel]:visible').count(),1);
  assert.equal(new URL(page.url()).hash,"#settings-"+key);
  await page.locator('[data-settings-panel="'+key+'"] .admin-topic-back').click();
 }
 await page.locator('[data-settings-topic="insurance"]').click();
 await page.locator("#insuranceAdmin").waitFor();
 await page.waitForFunction(()=>!document.querySelector("#insurance-rate")?.disabled);
 assert.equal(await page.locator("#insurance-enabled").isChecked(),false);
 assert.equal(await page.locator("#insurance-enabled").isDisabled(),true);
 await page.waitForFunction(()=>!document.querySelector("#insurance-demo-enabled")?.disabled);
 const demoSwitch=page.locator("#insurance-demo-enabled");assert.equal(await demoSwitch.isChecked(),false);
 const on=page.waitForResponse(r=>r.url().endsWith("/api/admin/insurance/demo")&&r.request().method()==="POST");await demoSwitch.check();assert.equal((await on).status(),200);
 await page.waitForFunction(()=>!document.querySelector("#insurance-demo-enabled")?.disabled);
 assert.equal(await page.locator("#insurance-enabled").isChecked(),false);
 assert.equal(await page.locator("#insurance-enabled").isDisabled(),true);
 const off=page.waitForResponse(r=>r.url().endsWith("/api/admin/insurance/demo")&&r.request().method()==="POST");await demoSwitch.uncheck();assert.equal((await off).status(),200);
 await page.locator("#insurance-provider").selectOption("qover");
 await page.locator("#insurance-rate").fill("3");
 const insuranceSave=await Promise.all([page.waitForResponse(r=>r.url().endsWith("/api/admin/insurance")&&r.request().method()==="POST"),page.locator("#insuranceAdmin").getByRole("button",{name:"Сохранить черновик",exact:true}).click()]);
 assert.equal(insuranceSave[0].status(),200);
 await page.reload();await page.waitForFunction(()=>!document.querySelector("#insurance-rate")?.disabled);
 assert.equal(await page.locator("#insurance-rate").inputValue(),"3");
 assert.equal(await page.locator("#insurance-enabled").isChecked(),false);
 assert.equal(await page.locator("#insurance-enabled").isDisabled(),true);
 const insuranceEstimate=await Promise.all([page.waitForResponse(r=>r.url().endsWith("/api/admin/insurance/estimate")&&r.ok()),page.locator("#insuranceAdmin").getByRole("button",{name:"Рассчитать",exact:true}).click()]);
 assert.equal((await insuranceEstimate[0].json()).charged_cents,0);
 await page.goto(base+"/admin#settings-jessica");await page.locator("#jessicaAdmin").waitFor();
 await page.reload();await page.locator("#jessicaAdmin").waitFor();
 const speed=page.locator("#jessica-speed");await page.waitForFunction(()=>!document.querySelector("#jessica-speed")?.disabled);
 assert.equal(await speed.getAttribute("type"),"range");assert.equal(await speed.inputValue(),"43");assert.match(await page.locator("#jessica-speed-value").innerText(),/25/);
 await speed.focus();await speed.press("End");assert.equal(await speed.inputValue(),"60");assert.match(await page.locator("#jessica-speed-value").innerText(),/8/);
 const saved=await Promise.all([page.waitForResponse(r=>r.url().endsWith("/api/admin/jessica")&&r.request().method()==="POST"),page.locator("#jessicaAdmin").getByRole("button",{name:"Сохранить",exact:true}).click()]);
 assert.equal(saved[0].status(),200);assert.equal((await saved[0].json()).settings.speed,8);
 await page.reload();await page.waitForFunction(()=>!document.querySelector("#jessica-speed")?.disabled);assert.equal(await speed.inputValue(),"60");
 await speed.focus();await speed.press("Home");assert.match(await page.locator("#jessica-speed-value").innerText(),/60/);
 const slow=await Promise.all([page.waitForResponse(r=>r.url().endsWith("/api/admin/jessica")&&r.request().method()==="POST"),page.locator("#jessicaAdmin").getByRole("button",{name:"Сохранить",exact:true}).click()]);
 assert.equal(slow[0].status(),200);assert.equal((await slow[0].json()).settings.speed,60);

 await page.goto(base+"/admin#services");
 const openRules=async()=>{const group=page.locator('[data-admin-fold="service-rules"]');await group.waitFor();if(await group.getAttribute("open")===null)await group.locator("summary").click();};
 await openRules();
 const service=page.locator('[data-service-rule="7"]');await service.waitFor();
 const active=service.locator('[data-rule-field="active"]'),free=service.locator('[data-rule-field="free"]'),save=service.locator(".service-rule-save");
 assert.equal(await active.isChecked(),false);assert.ok(await free.isDisabled());assert.ok(await save.isDisabled());
 await active.check();await free.check();page.once("dialog",d=>d.accept());await Promise.all([page.waitForResponse(r=>r.url().endsWith("/api/admin/helper-access")&&r.request().method()==="POST"&&r.ok()),save.click()]);
 await page.waitForFunction(()=>document.querySelector('[data-service-rule="7"] .service-rule-save')?.disabled===true);
 for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.equal(await free.evaluate(el=>getComputedStyle(el.parentElement).display),"flex");}
 await page.setViewportSize({width:390,height:844});await page.reload();await openRules();await service.waitFor();assert.ok(await active.isChecked());assert.ok(await free.isChecked());
 await active.uncheck();await Promise.all([page.waitForResponse(r=>r.url().endsWith("/api/admin/helper-access")&&r.request().method()==="POST"&&r.ok()),save.click()]);await page.waitForFunction(()=>document.querySelector('[data-service-rule="7"] .service-rule-save')?.disabled===true);await page.reload();await openRules();await service.waitFor();assert.equal(await active.isChecked(),false);
 await page.goto(base+"/admin#business");
 const review=page.locator('.business-review-card[data-business-id="101"]');
 await review.waitFor();assert.equal(await review.locator("input.business-number").inputValue(),"1234567-1");assert.equal(await review.locator("a").getAttribute("href"),"https://www.ytj.fi/index.html");assert.equal(await review.locator("a").getAttribute("target"),"_blank");await page.evaluate(()=>{Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async v=>{window.__qaCopied=v;}}});});await review.locator("[data-copy-ytj]").click();assert.equal(await page.evaluate(()=>window.__qaCopied),"1234567-1");await review.locator(".business-copy-status").filter({hasText:"Y-tunnus скопирован"}).waitFor();assert.match(await review.innerText(),/Synthetic Review QA/);
 const manual=page.locator("[data-manual-ytj]"),manualSearch=page.locator("#businessReviewPanel input[type=search]"),manualCopy=manual.locator("[data-manual-copy-ytj]"),manualOpen=manual.locator("[data-manual-open-ytj]");
 await page.locator('[data-business-extra-filter="none"]').click();await manualSearch.fill("9876543-2");assert.equal(await page.locator(".business-review-card").count(),0);assert.ok(await manualCopy.isEnabled());assert.equal(await manualOpen.getAttribute("href"),"https://www.ytj.fi/index.html");assert.equal(await manualOpen.getAttribute("target"),"_blank");
 for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:900});const a=await manualCopy.boundingBox(),b=await manualOpen.boundingBox();assert.ok(a&&b&&Math.abs(a.y-b.y)<2&&a.x+a.width<=b.x+1&&Math.abs(a.width-b.width)<2&&Math.abs(a.height-b.height)<2&&a.height>=44,"YTJ actions must share a row at "+width);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}await page.setViewportSize({width:390,height:844});
 await manualCopy.click();assert.equal(await page.evaluate(()=>window.__qaCopied),"9876543-2");await manualSearch.fill("3576950-6");await manualOpen.evaluate(el=>el.addEventListener("click",event=>event.preventDefault(),{once:true}));await manualOpen.click();assert.equal(await page.evaluate(()=>window.__qaCopied),"3576950-6");
 await manualSearch.fill("");assert.ok(await manualCopy.isDisabled());assert.equal(await manualOpen.getAttribute("href"),"https://www.ytj.fi/index.html");await page.locator('[data-business-filter="pending"]').click();await review.waitFor();
 assert.equal(await page.locator('[data-business-filter="pending"] strong').innerText(),"1");
 for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
 await page.setViewportSize({width:390,height:844});
 await review.locator("select.business-reason-select").selectOption("verified");
 assert.equal(await review.locator("textarea").inputValue(),"");
 assert.ok(await review.getByRole("button",{name:"Подтвердить",exact:true}).isEnabled());
 page.once("dialog",d=>d.accept());
 await review.getByRole("button",{name:"Подтвердить",exact:true}).click();
 await page.locator('[data-business-filter="pending"] strong').filter({hasText:"0"}).waitFor();
 await page.locator('[data-business-filter="approved"]').click();
 await review.locator(".business-review-status.approved").waitFor();
 await page.goto(base+"/admin#users");
 const card=page.locator('[data-admin-screen="users"] .user-card').filter({has:page.locator(".user-names strong").filter({hasText:/^Browser QA$/})});
 await card.getByRole("button",{name:"Управление"}).click();
 await card.locator('div.user-action-form > select').selectOption("moderator");
 await card.locator('div.user-action-form > textarea').fill("Browser role test");
 page.once("dialog",d=>d.accept());
 await card.getByRole("button",{name:"Подтвердить",exact:true}).click();
 await card.locator('.user-role').filter({hasText:"Модератор"}).waitFor();
 await card.getByRole("button",{name:"Управление"}).click();
 await card.locator('div.user-action-form > select').selectOption("block");
 await card.locator('div.user-action-form > textarea').fill("Browser block test");
 page.once("dialog",d=>d.accept());
 await card.getByRole("button",{name:"Подтвердить",exact:true}).click();
 await card.locator('.user-state.blocked').waitFor();
 await page.locator('[data-user-filter="blocked"]').click();
 assert.equal(await page.locator('[data-admin-screen="users"] .user-card').count(),1);
 await page.locator('[data-user-filter="all"]').click();
 await page.locator('#themeButton').click();
 await page.locator('#themeMenu button').nth(1).click();
 await page.locator('#languageButton').click();
 await page.locator('#languageMenu button').filter({hasText:"English"}).click();
 await page.getByRole("heading",{name:"Users",exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.equal(await page.locator('header .admin-app-mark').evaluate(img=>img.complete&&img.naturalWidth>0),true);
 assert.equal(await page.evaluate(async()=>{const img=new Image();img.src="/admin-icon192.png";await img.decode();return img.naturalWidth===192&&img.naturalHeight===192;}),true);
 // Verify password visibility on the real unauthenticated Cloudflare login markup.
 const loginPage=await context.newPage();
 const loginResponse=await cloud.fetch(new Request("https://qa.example.invalid/admin"),{...env,MODE:"invitation-pilot",PILOT_HOST:"qa.example.invalid"});
 assert.equal(loginResponse.status,200);await loginPage.setContent(await loginResponse.text());
 const loginPass=loginPage.locator("#pass"),loginEye=loginPage.locator('button[aria-controls="pass"]');
 await loginPass.fill("QA-only!äЖ123");assert.equal(await loginPass.getAttribute("type"),"password");
 await loginEye.click();assert.equal(await loginPass.getAttribute("type"),"text");assert.equal(await loginPass.inputValue(),"QA-only!äЖ123");
 await loginEye.click();assert.equal(await loginPass.getAttribute("type"),"password");
 await loginPage.locator("#recovery summary").click();
 const recoverPass=loginPage.locator("#recoverPass");await recoverPass.fill("QA-only-recovery");await loginPage.locator('button[aria-controls="recoverPass"]').click();assert.equal(await recoverPass.getAttribute("type"),"text");assert.equal(await loginPass.getAttribute("type"),"password");await loginPage.close();
 // Owner setup: independent reveal buttons preserve typed values.
 await page.goto(base+"/admin#team");const eyes=page.locator("#adminTeamPanel .password-visibility");await eyes.first().waitFor();assert.equal(await eyes.count(),2);
 const fields=page.locator('#adminTeamPanel input[autocomplete="new-password"]');await fields.nth(0).fill("QA-only!äЖ123");await fields.nth(1).fill("QA-only!äЖ123");
 await eyes.nth(0).click();assert.equal(await fields.nth(0).getAttribute("type"),"text");assert.equal(await fields.nth(1).getAttribute("type"),"password");assert.equal(await fields.nth(0).inputValue(),"QA-only!äЖ123");
 await eyes.nth(1).click();assert.equal(await fields.nth(1).getAttribute("type"),"text");await eyes.nth(0).click();assert.equal(await fields.nth(0).getAttribute("type"),"password");assert.equal(await fields.nth(1).getAttribute("type"),"text");
 await eyes.nth(1).click();assert.equal(await fields.nth(1).inputValue(),"QA-only!äЖ123");
 // Personal owner login and fast test role navigation in a new tab.
 const named=await context.request.post(base+"/api/admin/team/owner",{headers:{Origin:base},data:{login:"owner",display_name:"Browser owner",password:"qa-named-owner-password-1234",confirm:true,recovery_code:"a".repeat(64),recovery_saved:true}});assert.equal(named.status(),200,await named.text());
 await context.addCookies([{name:"ak_admin_session",value:named.headers()["set-cookie"].match(/ak_admin_session=([^;]+)/)[1],url:base,httpOnly:true,sameSite:"Strict"}]);
 await page.goto(base+"/admin#team");const shortcuts=page.locator("#adminTestRoles");await shortcuts.waitFor();
 assert.equal(await shortcuts.locator('[data-test-role="customer"]').isDisabled(),true);
 await shortcuts.locator('input[type="checkbox"]').nth(0).check();assert.equal(await shortcuts.locator('[data-test-role="customer"]').isDisabled(),true);
 await shortcuts.locator('input[type="checkbox"]').nth(1).check();assert.equal(await shortcuts.locator('[data-test-role="customer"]').isEnabled(),true);
 const popupPromise=context.waitForEvent("page");await shortcuts.locator('[data-test-role="customer"]').click();const popup=await popupPromise;
 await popup.waitForURL(base+"/");assert.equal(new URL(page.url()).pathname,"/admin");
 const customer=await (await context.request.get(base+"/api/me")).json();assert.equal(customer.pilot_role,"customer");
 assert.equal(new URL(popup.url()).search,"");assert.equal(new URL(popup.url()).hash,"");
 await popup.close();await page.reload();await shortcuts.waitFor();
 const helperPromise=context.waitForEvent("page");await shortcuts.locator('[data-test-role="helper"]').click();const helperTab=await helperPromise;await helperTab.waitForURL(base+"/");
 const helper=await (await context.request.get(base+"/api/me")).json();assert.equal(helper.pilot_role,"helper");assert.notEqual(helper.id,customer.id);await helperTab.close();
 assert.equal((await context.request.get(base+"/api/admin/access")).status(),200);
 // Popup-blocked browsers get actionable feedback and an explicit same-tab alternative.
 await page.evaluate(()=>{window.open=()=>null;});
 await shortcuts.locator('[data-test-role="customer"]').click();
 assert.match(await shortcuts.locator("#adminTestRoleStatus").innerText(),/вкладк|välileh|tab/i);
 await shortcuts.locator("#adminTestSameTab").check();
 await shortcuts.locator('[data-test-role="customer"]').click();await page.waitForURL(base+"/");
 const sameTabCustomer=await (await context.request.get(base+"/api/me")).json();assert.equal(sameTabCustomer.id,customer.id);
 assert.equal((await context.request.get(base+"/api/admin/access")).status(),200);
 assert.deepEqual(errors,[]);
 console.log("PASS browser: mobile and desktop widths, owner role appointment, block, filters, theme, language and admin icons");
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
