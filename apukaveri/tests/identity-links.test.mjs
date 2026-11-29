import test from "node:test";
import assert from "node:assert/strict";
import {database} from "../server/local.mjs";
import worker,{password} from "../server/worker.mjs";
import {notifyOffers} from "../server/pilot-push.mjs";
test("linked accounts never receive their own offers; independent users still can",async()=>{
 const db=database(),run=(q,...a)=>db.prepare(q).bind(...a).run(),one=(q,...a)=>db.prepare(q).bind(...a).first();
 const origin="https://pilot.example.invalid",pass="test-identity-password-000",secret="test-owner-secret-not-a-real-password-000",env={MODE:"synthetic",DB:db,invitationPilot:true,PILOT_ADMIN_PASSWORD:secret};
 const call=(path,body,cookie)=>worker.fetch(new Request(origin+"/api/"+path,{method:body===undefined?"GET":"POST",headers:{...(body===undefined?{}:{"Content-Type":"application/json",Origin:origin}),...(cookie?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})}),env);
 const login=async(path,data)=>{const r=await call(path,data);assert.equal(r.status,200,await r.clone().text());return r.headers.get("Set-Cookie").split(";")[0];};
 const schedule=JSON.stringify({weekly:Object.fromEntries(Array.from({length:7},(_,i)=>[i,[{start:"00:00",end:"24:00"}]]))});
 for(const [id,role] of [[101,"customer"],[102,"helper"],[103,"helper"],[104,"customer"]]){
  run("INSERT INTO accounts(id,email,password,verified,pilot_role) VALUES(?,?,?,1,?)",id,"demo-link"+id+"@example.invalid",await password(pass,"test-"+id),role);
  run("INSERT INTO profiles(user,alias,city,category,schedule,available) VALUES(?,?,?,?,?,?)",id,"QA "+id,"Kitee",3,schedule,Number(role==="helper"));
 }
 const [buyer,helper,other,otherBuyer]=await Promise.all([101,102,103,104].map(id=>login("login",{email:"demo-link"+id+"@example.invalid",password:pass})));
 const owner=await login("admin/login",{password:secret}),link={customer:101,helper:102,reason:"Confirmed both synthetic accounts belong to one tester",confirmed:true};
 assert.equal((await call("admin/users/link-identity",link,buyer)).status,401);
 assert.equal((await call("admin/users/link-identity",{...link,confirmed:false},owner)).status,400);
 const start=Math.ceil(Date.now()/60000)*60000+86400000,slot={kind:"listing",city:"Kitee",category:3,start,end:start+3600000,labour:2500,description:"Walk the dog and use a leash"};
 const initial=await call("orders",slot,buyer);assert.equal(initial.status,201,await initial.clone().text());const {id:old}=await initial.json();
 assert.equal(one("SELECT count(*) n FROM offers WHERE order_id=? AND helper=102",old).n,1);
 const r=await call("admin/users/link-identity",link,owner);assert.equal(r.status,201,await r.clone().text());
 assert.equal((await call("admin/users/link-identity",{...link,helper:103},owner)).status,409);
 assert.equal((await (await call("me",undefined,buyer)).json()).linked_account,102);
 assert.equal((await (await call("me",undefined,helper)).json()).linked_account,101);
 assert.equal((await call("orders",{...slot,kind:"planned",target:102,start:start+7200000,end:start+10800000},buyer)).status,409);
 const search=await (await call("search",slot,buyer)).json();assert.ok(search.some(x=>x.user===103));assert.ok(!search.some(x=>x.user===102));
 assert.ok(!(await (await call("orders",undefined,helper)).json()).some(x=>x.id===old));
 assert.ok(!(await (await call("inbox",undefined,helper)).json()).items.some(x=>x.order_id===old));
 assert.ok((await (await call("inbox",undefined,other)).json()).items.some(x=>x.order_id===old));
 assert.equal((await call("claim",{id:old},helper)).status,409);
 assert.equal((await call("chat/pre/thread?id="+old+"&helper=102",undefined,helper)).status,404);
 assert.equal((await call("chat/pre/send",{id:old,helper:102,text:"Self"},helper)).status,404);
 assert.equal((await call("favourites",{helper:102,enabled:true},buyer)).status,400);
 assert.throws(()=>run("UPDATE orders SET provider=102 WHERE id=?",old),/self_order/);
 // A previously queued offer is checked again at push delivery.
 const pushQueries=[];await notifyOffers((q,...a)=>{pushQueries.push(q);return {all:()=>({results:[]})};},old,origin);
 assert.ok(pushQueries[0].includes("same_person_accounts"));
 const later={...slot,start:start+7200000,end:start+10800000};const created=await call("orders",later,buyer);assert.equal(created.status,201,await created.clone().text());const {id}=await created.json();
 assert.equal(one("SELECT count(*) n FROM offers WHERE order_id=? AND helper=102",id).n,0);
 assert.equal(one("SELECT count(*) n FROM offers WHERE order_id=? AND helper=103",id).n,1);
 assert.equal((await call("orders/reschedule",{id,revision:0,start:start+10800000,end:start+14400000,description:slot.description},buyer)).status,200);
 assert.equal(one("SELECT count(*) n FROM offers WHERE order_id=? AND helper=102",id).n,0);
 const independent=await call("orders",{...slot,kind:"planned",target:102},otherBuyer);assert.equal(independent.status,201,await independent.clone().text());
 const {id:external}=await independent.json();assert.equal((await call("claim",{id:external},helper)).status,200);
 assert.equal(one("SELECT provider FROM orders WHERE id=?",external).provider,102);
 assert.throws(()=>run("INSERT INTO offers(order_id,helper) VALUES(?,102)",id),/self_order/);
});
