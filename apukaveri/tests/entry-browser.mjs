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
run("INSERT INTO profiles(user,alias,available,city,category,helper_bio,helper_experience) VALUES(101,'Browser QA',1,'Joensuu',3,'Synthetic helper introduction for browser and API tests','Synthetic test experience')");
run("INSERT INTO accounts(id,email,password,verified,pilot_role) VALUES(102,'demo-browsercustomer@example.invalid',?,1,'customer')",await password(pass,"qa-customer"));
run("INSERT INTO profiles(user,alias,available,city,helper_bio,helper_experience) VALUES(102,'Browser Customer',0,'Joensuu','Synthetic helper introduction for browser and API tests','Synthetic test experience')");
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
   assert.match(await page.locator(".entry-test").innerText(),/Ранний доступ/);assert.match(await page.locator(".entry-test").innerText(),/платежи условные/);
   const how=page.locator("#entryHow");await how.locator("summary").click();assert.equal(await how.evaluate(n=>n.open),true);assert.equal(await how.locator(".entry-role-box").count(),2);assert.match(await how.innerText(),/Второй кабинет необязателен/);
   for(const width of [320,390,768]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
   await how.locator("summary").click();assert.equal(await how.evaluate(n=>n.open),false);
   await page.locator('[data-entry-role="helper"]').click();
   await page.getByRole("heading",{name:"Вход исполнителя"}).waitFor();
   assert.equal(await page.locator("#email").inputValue(),"");
   await page.locator("#email").fill("demo-browserqa@example.invalid");await page.locator("#pwd").fill(pass);
   await page.locator('[data-action="7"]').click();
   await page.locator('.role-choice.helper[aria-pressed="true"]').waitFor();
   assert.equal(await page.locator(".role-links button").count(),8);
   assert.equal(await page.locator(".role-links.helper button").last().getAttribute("data-screen-link"),"support");
   assert.equal(await page.locator(".volunteer-card .volunteer-icon").count(),1);
   page.on("dialog",d=>d.accept());
   await page.locator('.role-choice.customer').click();
   await page.locator('.role-choice.customer[aria-pressed="true"]').waitFor();
   assert.equal(await page.locator(".volunteer-card").count(),0);
   assert.equal(await page.locator(".role-menu-label").count(),0);
   assert.equal(await page.locator(".role-links.customer button").count(),9);
   assert.equal(await page.locator(".role-links.customer button").last().getAttribute("data-screen-link"),"support");
   assert.equal(await page.locator(".role-links.customer button").first().getAttribute("data-screen-link"),"helpers");
   assert.equal(await page.locator(".role-directory-link svg").count(),1);
   for(const width of [375,390,414]){
     await page.setViewportSize({width,height:844});
     await page.waitForTimeout(300);
     const layout=await page.evaluate(()=>{const profile=document.querySelector('.role-links.customer [data-screen-link="profile"]').getBoundingClientRect(),nav=document.querySelector("#bottomNav").getBoundingClientRect(),role=document.querySelector(".role-choice").getBoundingClientRect(),search=document.querySelector(".role-directory-link").getBoundingClientRect();return {profile:profile.bottom,nav:nav.top,role:role.height,search:search.height,scroll:document.documentElement.scrollWidth,viewport:innerWidth};});
     assert.ok(layout.profile<=layout.nav+1&&layout.role<=90&&layout.search<=80&&layout.scroll<=layout.viewport+1,JSON.stringify(layout));
   }
   await page.locator('[data-catalogue-open="paid"]').click();
   assert.match(await page.locator("[data-early-access-order]").innerText(),/не создаёт реального заказа/);
   const categories=(await (await context.request.get(base+"/api/categories")).json());
   assert.equal(await page.locator(".catalogue-choice").count(),categories.filter(c=>c.id!==13&&!c.restricted).length);
   assert.equal(await page.locator('[data-catalogue-category="21"]').isDisabled(),true);
   assert.match(await page.locator('[data-catalogue-category="21"]').innerText(),/Юридическая помощь/);
   assert.equal(await page.locator("select#orderCategory").count(),0);
   await page.locator('[data-catalogue-view="list"]').click();assert.equal(await page.locator("#catalogueChoices.list").count(),1);
   assert.equal(await page.evaluate(()=>localStorage.getItem("apukaveri-catalogue-view")),"list");
   await page.locator('[data-catalogue-view="tiles"]').click();assert.equal(await page.locator("#catalogueChoices.tiles").count(),1);
   await page.locator('[data-catalogue-category="3"]').click();
   await page.locator("#labour").fill("25");
   await page.locator('[data-help-mode="free"]').click();
   assert.equal(await page.locator(".catalogue-choice").count(),categories.filter(c=>c.free_allowed&&!c.restricted).length);
   assert.equal(await page.locator("#catalogueChoices .catalogue-choice").last().getAttribute("data-catalogue-category"),"13");
   const vol=page.locator('[data-catalogue-category="13"]');assert.equal(await vol.locator(".volunteer-icon").count(),1);
   await vol.click();assert.equal(await page.locator("#orderCategory").inputValue(),"13");
   assert.equal(await page.locator("#labour").inputValue(),"0");
   assert.equal(await page.locator("#labour").isVisible(),false);assert.equal(await page.locator("#expenses").isVisible(),false);
   for(const width of [320,375,390,414,768]){
    await page.setViewportSize({width,height:844});
    const bounds=await page.evaluate(()=>{const root=document.querySelector("#catalogueChoices").getBoundingClientRect(),v=document.querySelector(".catalogue-volunteer").getBoundingClientRect();return {delta:Math.abs(root.width-v.width),scroll:document.documentElement.scrollWidth,viewport:innerWidth};});
    assert.ok(bounds.delta<=1&&bounds.scroll<=bounds.viewport+1,JSON.stringify(bounds));
   }
   await page.locator('[data-help-mode="paid"]').click();assert.equal(await page.locator("#labour").inputValue(),"25");
   assert.equal(await page.locator("#labour").isVisible(),true);assert.equal(await page.locator("#orderCategory").inputValue(),"");
   await page.locator('[data-catalogue-category="3"]').click();
   await page.locator('[data-catalogue-view="list"]').click();
   await page.reload();await page.locator('#bottomNav').waitFor();await page.locator('#bottomNav [data-nav="home"]').click();
   await page.locator('[data-catalogue-open="free"]').click();assert.equal(await page.locator("#catalogueChoices.list").count(),1);
   await page.locator('[data-catalogue-view="tiles"]').click();
   await page.locator('#bottomNav [data-nav="home"]').click();
   const me=await (await context.request.get(base+"/api/me")).json();assert.equal(me.pilot_role,"customer");assert.notEqual(me.id,102);assert.equal(me.linked_account,101);
   await page.locator('.role-choice.helper').click();
   await page.locator('.role-choice.helper[aria-pressed="true"]').waitFor();
   assert.equal((await (await context.request.get(base+"/api/me")).json()).id,101);
   await page.locator('.role-links.helper [data-screen-link="profile"]').click();
   await page.locator("#helperCv").waitFor({state:"visible"});
   await page.locator("#cv-bio").fill("I can assist with routine tasks and careful dog walking.");
   await page.locator("#cv-experience").fill("Several years of helping neighbours.");
   await page.locator("#saveHelperCv").click();
   await page.locator("#cvStatus.ready").waitFor();
   const stepIds=["helperCv","businessForm","serviceFieldset","helperReview"];
   assert.deepEqual(await page.locator(".helper-steps button").evaluateAll(nodes=>nodes.map(n=>n.dataset.helperStep)),stepIds);
   assert.deepEqual(await page.locator(".helper-steps button small").allTextContents(),["О себе","Статус","Услуги","Проверка"]);
   const checkStep=async id=>{for(const key of stepIds)assert.equal(await page.locator("#"+key).isVisible(),key===id,key);assert.equal(await page.locator('[data-helper-step="'+id+'"]').getAttribute("aria-current"),"step");assert.equal(await page.locator(".helper-steps button").count(),4);};
   await checkStep("helperCv");
   const savedBio=await page.locator("#cv-bio").inputValue(),savedExperience=await page.locator("#cv-experience").inputValue();
   await page.locator("#cv-bio").fill(savedBio+" Unsaved draft.");
   for(const id of ["serviceFieldset","helperReview","businessForm","helperCv"]){await page.locator('[data-helper-step="'+id+'"]').click();await checkStep(id);}
   assert.equal(await page.locator("#cv-bio").inputValue(),savedBio+" Unsaved draft.");
   assert.equal(await page.locator("#cv-experience").inputValue(),savedExperience);
   await page.locator("#cv-bio").fill(savedBio);
   await page.locator('[data-helper-step="businessForm"]').click();await checkStep("businessForm");
   assert.match(await page.locator("#businessForm").innerText(),/Если у вас нет Y-tunnus, платные услуги недоступны/);
   assert.match(await page.locator("#businessForm").innerText(),/Пока проверка не завершена, можно оказывать бесплатную помощь/);
   const businessId=page.locator("#businessId"),businessName=page.locator("#businessName"),businessSave=page.locator("#saveBusiness");
   await businessName.fill("Synthetic QA company");
   await businessId.fill("1234567-8");assert.equal(await businessSave.isDisabled(),true);assert.equal(await businessId.getAttribute("aria-invalid"),"true");assert.match(await page.locator("#businessIdHint").innerText(),/Y-tunnus введён некорректно/);
   await businessId.fill("1234567-1");assert.equal(await businessSave.isEnabled(),true);assert.equal(await businessId.getAttribute("aria-invalid"),"false");assert.match(await page.locator("#businessIdHint").innerText(),/YTJ/);
   await businessSave.click();await page.locator("#businessForm .cv-status").filter({hasText:"Ожидает проверки"}).waitFor();
   await checkStep("businessForm");
   assert.match(await page.locator("#pendingSchedule").innerText(),/Пока вы ожидаете проверку Y-tunnus, можете заполнить своё расписание/);
   await page.locator("#pendingSchedule button").click();await page.locator("#availabilityCalendar").waitFor({state:"visible"});
   await page.locator('#bottomNav [data-nav="profile"]').click();await checkStep("businessForm");
   assert.equal(await page.locator(".helper-steps button").count(),4);
   await page.locator('[data-helper-step="serviceFieldset"]').click();await checkStep("serviceFieldset");
   const volTile=page.locator(".service-tile").filter({has:page.locator('input[value="13"]')});assert.equal(await volTile.locator(".volunteer-icon").count(),1);assert.match(await volTile.innerText(),/Волонтёрство/);assert.match(await volTile.innerText(),/Бесплатно/);assert.equal(await volTile.locator(".access-paid").count(),0);
   // Approval in a separate administrator session must unlock the already open helper form.
   const furniture=categories.find(c=>c.ru==="Сборка мебели и мелкий ремонт");
   assert.ok(furniture);
   const paidChoice=page.locator('#serviceChoices input[value="'+furniture.id+'"]');
   assert.equal(await paidChoice.isDisabled(),true);
   await page.locator('#serviceChoices input[value="13"]').check();
   const approvalContext=await browser.newContext({ignoreHTTPSErrors:true,serviceWorkers:"block"});
   const auth=await approvalContext.request.post(base+"/api/admin/login",{headers:{Origin:base},data:{password:secret}});assert.equal(auth.status(),200);
   const decision={action:"review",id:101,status:"approved",reasonCode:"verified",expectedStatus:"pending",expectedBusinessId:"1234567-1",expectedBusinessName:"Synthetic QA company",expectedReason:null};
   const approval=await approvalContext.request.post(base+"/api/admin/helper-access",{headers:{Origin:base},data:decision});assert.equal(approval.status(),200,await approval.text());
   await page.waitForFunction(id=>!document.querySelector('#serviceChoices input[value="'+id+'"]').disabled,furniture.id,{timeout:35000});
   assert.equal(await page.locator('#serviceChoices input[value="13"]').isChecked(),true);
   assert.equal(await paidChoice.isChecked(),false);
   assert.match(await page.locator("#businessForm .cv-status").textContent(),/Подтвержд/);
   await paidChoice.check();
   const approvedBusiness=(await (await context.request.get(base+"/api/me")).json()).business;
   const revoke=await approvalContext.request.post(base+"/api/admin/helper-access",{headers:{Origin:base},data:{...decision,status:"rejected",reasonCode:"other_rejected",reason:"Synthetic QA revocation",expectedStatus:"approved",expectedReason:approvedBusiness.review_reason}});assert.equal(revoke.status(),200,await revoke.text());
   await page.waitForFunction(id=>document.querySelector('#serviceChoices input[value="'+id+'"]').disabled,furniture.id,{timeout:35000});
   assert.equal(await paidChoice.isChecked(),false);assert.equal(await page.locator('#serviceChoices input[value="13"]').isChecked(),true);
   await approvalContext.close();
   // Restore the original persisted choices rather than saving test drafts.
   await page.locator('#serviceChoices input[value="13"]').uncheck();
   await page.locator('[data-helper-step="businessForm"]').click();await page.locator("#saveBusiness").click();await page.locator("#businessForm .cv-status").filter({hasText:"Ожидает проверки"}).waitFor();
   console.log("PASS "+kind+": live business approval and revocation without losing service draft");
   for(const width of [320,390,768]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
   await page.locator('#bottomNav [data-nav="home"]').click();
   await page.locator('.role-links [data-screen-link="calendar"]').click();
   const calendar=page.locator("#availabilityCalendar");
   await calendar.waitFor({state:"visible"});
   assert.equal(await calendar.locator(".cal-grid").count(),1);
   if(await calendar.locator(".cal-always").count())assert.match(await calendar.locator(".cal-always").innerText(),/24\/7/);
   for(const width of [320,375,390,768]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
   assert.equal(await calendar.locator('[data-cal-action="prev"]').isDisabled(),true);
   await calendar.locator('[data-cal-action="next"]').click();
   await calendar.locator('[data-cal-action="today"]').click();
   assert.equal(await calendar.locator('[data-cal-action="prev"]').isDisabled(),true);
   assert.equal(await calendar.locator('[data-cal-date][aria-pressed="true"]').count(),1);
   await calendar.locator('[data-cal-action="next"]').click();
   const days=calendar.locator("[data-cal-date]");
   const date=await days.first().getAttribute("data-cal-date");await days.first().click();
   // Remove inherited hours and enter two explicit intervals.
   while(await calendar.locator('[data-cal-remove^="day:"]').count())await calendar.locator('[data-cal-remove^="day:"]').first().click();
   await calendar.locator('[data-cal-action="addDay"]').click();
   await calendar.locator('[data-cal-time="day:0:start"]').fill("09:00");await calendar.locator('[data-cal-time="day:0:end"]').fill("12:00");
   await calendar.locator('[data-cal-action="addDay"]').click();
   await calendar.locator('[data-cal-time="day:1:start"]').fill("15:00");await calendar.locator('[data-cal-time="day:1:end"]').fill("19:00");
   const [savedCalendar]=await Promise.all([page.waitForResponse(r=>r.url().endsWith("/api/profile/availability")),calendar.locator('[data-cal-action="saveDay"]').click()]);assert.equal(savedCalendar.status(),200,await savedCalendar.text());await calendar.locator(".cal-status").filter({hasText:/\S/}).waitFor();assert.equal(await calendar.locator(".cal-status").innerText(),"График сохранён");
   const stored=await (await context.request.get(base+"/api/me")).json();
   assert.deepEqual(JSON.parse(stored.schedule).overrides[date],[{start:"09:00",end:"12:00"},{start:"15:00",end:"19:00"}]);
   await Promise.all([page.waitForResponse(r=>r.url().endsWith("/api/profile/availability")),calendar.locator('[data-cal-action="offDay"]').click()]);
   const changed=await (await context.request.get(base+"/api/me")).json();assert.deepEqual(JSON.parse(changed.schedule).overrides[date],[]);
   const ownerContext=await browser.newContext({ignoreHTTPSErrors:true,serviceWorkers:"block"});
   const ownerAuth=await ownerContext.request.post(base+"/api/admin/login",{headers:{Origin:base},data:{password:secret}});assert.equal(ownerAuth.status(),200);
   await ownerContext.addInitScript(()=>localStorage.setItem("apukaveri-demo-language","ru"));
   const ownerPage=await ownerContext.newPage();await ownerPage.goto(base+"/admin#users");await ownerPage.locator('[data-admin-fold="invitations"] > summary').click();
   const create=ownerPage.locator("#createPilotInvitation");await create.waitFor({state:"visible"});
   assert.ok(await create.isDisabled());
   await ownerPage.locator("#pilotInviteName").fill("Виктория");
   const [generated]=await Promise.all([ownerPage.waitForResponse(r=>r.url().endsWith("/api/admin/invitations")&&r.request().method()==="POST"),create.click()]);
   assert.equal(generated.status(),201,await generated.text());const {token}=await generated.json();
   const inviteLink=ownerPage.locator("#pilotInviteList .pilot-invite-link");await inviteLink.waitFor({state:"attached"});assert.equal(await inviteLink.inputValue(),base+"/#invite="+token);
   await ownerPage.locator("#pilotInviteStatus").getByText("Приглашение создано.",{exact:true}).waitFor();
   await ownerPage.evaluate(()=>{Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async v=>{window.__inviteCopied=v;}}});});
   await ownerPage.locator("#pilotInviteList [data-invite-copy]").click();assert.equal(await ownerPage.evaluate(()=>window.__inviteCopied),base+"/#invite="+token);
   await ownerPage.locator("#pilotInviteStatus").getByText("Ссылка скопирована",{exact:true}).waitFor();
   assert.ok(await create.isDisabled());
   await ownerPage.reload();await ownerPage.locator('[data-admin-fold="invitations"] > summary').click();await inviteLink.waitFor({state:"attached"});assert.equal(await inviteLink.inputValue(),base+"/#invite="+token);
   assert.equal(await ownerPage.locator("#pilotInviteList strong").innerText(),"Виктория");
   assert.match(await ownerPage.locator("#pilotInviteList small").innerText(),/^#[A-F0-9]{6} ·/);
   assert.equal(await ownerPage.locator("#pilotInviteCount").innerText(),"Неиспользованные приглашения: 1");
   assert.equal(await ownerPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   const newcomer=await browser.newContext({...devices["iPhone 13"],viewport:{width:390,height:844},ignoreHTTPSErrors:true,serviceWorkers:"block"});
   await newcomer.addInitScript(()=>localStorage.setItem("apukaveri-demo-language","ru"));
   const signup=await newcomer.newPage();await signup.goto(base+"/#invite="+token);
   await signup.locator('[data-entry-role="customer"]').click();
   await signup.getByRole("heading",{name:"Регистрация по приглашению"}).waitFor();
   const username="test"+kind.toLowerCase();
   assert.match(await signup.locator("[data-early-access-notice]").innerText(),/не выполняйте реальные услуги/);
   await signup.locator("#inviteLogin").fill(username);await signup.locator("#invitePassword").fill(pass);await signup.locator("#inviteRepeat").fill(pass);
   await signup.locator("#acceptTerms").check();await signup.locator("#ackPrivacy").check();
   const [created]=await Promise.all([signup.waitForResponse(r=>r.url().endsWith("/api/pilot/register")),signup.locator("#registerInvite").click()]);assert.equal(created.status(),201,await created.text());
   await signup.locator('.role-choice.customer[aria-pressed="true"]').waitFor();
   assert.equal((await (await newcomer.request.get(base+"/api/me")).json()).pilot_role,"customer");
   assert.ok(!signup.url().includes("invite="));
   assert.equal((await (await newcomer.request.get(base+"/api/wallet")).json()).balance,20000);
   await signup.locator('[data-nav="balance"]:visible').first().click();
   await signup.locator("#walletAmount").fill("10");
   signup.on("dialog",d=>d.accept());
   for(const [outcome,expected] of [["declined",20000],["cancelled",20000],["approved",21000]]){
    await signup.locator("#walletCheckoutOutcome").selectOption(outcome);
    const attempt=signup.waitForResponse(r=>r.url().endsWith("/api/wallet/topup/checkout")&&r.request().method()==="POST");
    await signup.locator('[data-wallet="checkout"]').click();const response=await attempt;assert.equal(response.status(),200);
    assert.equal((await response.json()).real_charge_cents,0);
    assert.equal((await (await newcomer.request.get(base+"/api/wallet")).json()).balance,expected);
    await signup.locator('[data-wallet="checkout"]:enabled').waitFor();
   }
   await signup.locator('[data-nav="home"]:visible').first().click();
   await signup.locator('[data-app-screen="home"] [data-screen-link="support"]').click();
   await signup.locator("#jessicaSupport").waitFor();
   assert.ok(await signup.locator(".jessica-head img").evaluate(e=>e.complete&&e.naturalWidth>0));
   await signup.locator(".jessica-topics button").first().click();
   await signup.locator(".jessica-status").waitFor({state:"visible"});
   await signup.waitForFunction(()=>document.querySelector(".jessica-status").textContent==="");
   assert.equal(await signup.locator("#walletPanel").isVisible(),false);
    for(const question of ["Как мне стать помощником и начать зарабатывать на Apukaveri?","Я иногда помогаю соседям по хозяйству. Могу ли я получать за это деньги, если у меня нет своей фирмы?"]){
     await signup.locator(".jessica-form input").fill(question);await signup.locator(".jessica-form button").click();
     await signup.waitForFunction(()=>document.querySelector(".jessica-status").textContent==="");
     assert.match(await signup.locator(".jessica-bubble:not(.own)").last().innerText(),/Реального заработка и выплат в пилоте пока нет/);
     assert.equal(await signup.locator(".jessica-history .jessica-human").count(),0);
    }
    await signup.locator(".jessica-form input").fill("Не пришла конкретная выплата номер 999");
   await signup.locator(".jessica-form button").click();
   await signup.locator(".jessica-history .jessica-human").click();
   assert.equal(await signup.locator("#siteFeedbackMessage").inputValue(),"Не пришла конкретная выплата номер 999");
   await signup.locator("#siteFeedbackMessage").fill("");
   for(const width of [320,390,768]){
    await signup.setViewportSize({width,height:844});
    const metrics=await signup.locator("#siteFeedbackMessage").evaluate(e=>({font:getComputedStyle(e).fontSize,parent:getComputedStyle(e.parentElement).fontSize,height:e.getBoundingClientRect().height,scroll:document.documentElement.scrollWidth,viewport:innerWidth}));
    assert.equal(metrics.font,metrics.parent);assert.ok(metrics.height>=179.5&&metrics.scroll<=metrics.viewport+1,JSON.stringify(metrics));
   }
   await signup.setViewportSize({width:390,height:844});
   await signup.locator("#siteFeedbackMessage").fill("Please improve the mobile layout "+kind);
   const [feedback]=await Promise.all([signup.waitForResponse(r=>r.url().endsWith("/api/site-feedback")&&r.request().method()==="POST"),signup.locator("#siteFeedback").getByRole("button",{name:"Отправить",exact:true}).click()]);
   assert.equal(feedback.status(),201);
   await signup.locator("#siteFeedbackList").getByText("Please improve the mobile layout "+kind,{exact:true}).waitFor();
   const threads=await (await newcomer.request.get(base+"/api/site-feedback")).json();
   const reply=await ownerContext.request.post(base+"/api/admin/site-feedback",{headers:{Origin:base},data:{action:"reply",id:threads[0].id,text:"QA support reply "+kind}});
   assert.equal(reply.status(),201);
   await signup.locator("#siteFeedback").getByRole("button",{name:"Обновить",exact:true}).click();
   await signup.locator("#siteFeedbackList").getByText("QA support reply "+kind,{exact:true}).waitFor();
   const replyMetrics=await signup.locator("#siteFeedbackList textarea").first().evaluate(e=>({font:getComputedStyle(e).fontSize,parent:getComputedStyle(e.parentElement).fontSize,height:e.getBoundingClientRect().height}));
   assert.equal(replyMetrics.font,replyMetrics.parent);assert.ok(replyMetrics.height>=43.5);
   const makeInvite=async note=>{await ownerPage.locator("#pilotInvitations label input").fill(note);const [r]=await Promise.all([ownerPage.waitForResponse(r=>r.url().endsWith("/api/admin/invitations")&&r.request().method()==="POST"),ownerPage.locator("#createPilotInvitation").click()]);assert.equal(r.status(),201);return r.json();};
   const second=await makeInvite("Tester A"),third=await makeInvite("Tester B");
   await ownerPage.locator("#pilotInviteCount").getByText("Неиспользованные приглашения: 2",{exact:true}).waitFor();
   const rowA=ownerPage.locator('[data-invite-id="'+second.id+'"]'),rowB=ownerPage.locator('[data-invite-id="'+third.id+'"]');
   assert.equal(await rowA.locator("input").inputValue(),base+"/#invite="+second.token);assert.equal(await rowB.locator("input").inputValue(),base+"/#invite="+third.token);
   await ownerPage.reload();await ownerPage.locator('[data-admin-fold="invitations"] > summary').click();await rowA.waitFor();await rowB.waitFor();assert.equal(await rowA.locator("input").inputValue(),base+"/#invite="+second.token);
   await ownerPage.evaluate(()=>{window.__invitePanel=document.querySelector("#pilotInvitations");});
   ownerPage.once("dialog",d=>d.accept());await rowA.locator("[data-invite-revoke]").click();await rowA.waitFor({state:"detached"});assert.equal(await rowB.locator("input").inputValue(),base+"/#invite="+third.token);
   ownerPage.once("dialog",d=>d.accept());
   await ownerPage.locator("#pilotInvitations").getByRole("button",{name:"Отозвать все неиспользованные приглашения"}).click();
   await ownerPage.locator("#pilotInviteCount").getByText("Неиспользованные приглашения: 0",{exact:true}).waitFor();
   assert.equal(await ownerPage.locator("#pilotInviteList .pilot-invite-link").count(),0);
   assert.equal(await ownerPage.evaluate(()=>window.__invitePanel===document.querySelector("#pilotInvitations")),true);
   assert.ok(await ownerPage.locator("#createPilotInvitation").isDisabled());
   await ownerContext.close();
   await newcomer.request.post(base+"/api/logout",{headers:{Origin:base},data:{}});await signup.goto(base+"/");
   await signup.locator('[data-entry-role="customer"]').click();await signup.locator("#email").fill(username);await signup.locator("#pwd").fill(pass);await signup.locator('[data-action="7"]').click();
   await signup.locator('.role-choice.customer[aria-pressed="true"]').waitFor();await newcomer.close();
   console.log("PASS "+kind+": entry portals, mismatched login, secure switching, separate sessions");
  }finally{await browser.close();}
 }
}finally{await new Promise(resolve=>server.close(resolve));rmSync(temp,{recursive:true,force:true});}