import test from "node:test";
import assert from "node:assert/strict";
import {database} from "../server/local.mjs";
import worker,{password} from "../server/worker.mjs";

test("required task, correct recipient, author-only revisions and promotion",async()=>{
 const db=database(),run=(q,...a)=>db.prepare(q).bind(...a).run(),one=(q,...a)=>db.prepare(q).bind(...a).first();
 const origin="https://pilot.example.invalid",pass="test-chat-password-000",aiCalls=[],env={MODE:"synthetic",DB:db,invitationPilot:true,CHAT_VOICE_KEY:Buffer.alloc(32,19).toString("base64"),TRANSLATION_FREE_CONFIRMED:"true",AI:{run:async(model,input)=>{aiCalls.push(input.messages[1].content);await new Promise(r=>setTimeout(r,15));return {response:"Перевод "+aiCalls.length};}}};
 run("UPDATE translation_settings SET enabled=1 WHERE id=1");
 const call=(path,body,cookie)=>worker.fetch(new Request(origin+"/api/"+path,{method:body===undefined?"GET":"POST",headers:{...(body===undefined?{}:{"Content-Type":"application/json",Origin:origin}),...(cookie?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})}),env);
 const signIn=async id=>{const r=await call("login",{email:"demo-task"+id+"@example.invalid",password:pass});assert.equal(r.status,200,await r.clone().text());return r.headers.get("Set-Cookie").split(";")[0];};
 const schedule=JSON.stringify({weekly:Object.fromEntries(Array.from({length:7},(_,i)=>[i,[{start:"00:00",end:"24:00"}]]))});
 for(const [id,role] of [[101,"customer"],[102,"helper"],[103,"helper"]]){
  run("INSERT INTO accounts(id,email,password,verified,pilot_role) VALUES(?,?,?,1,?)",id,"demo-task"+id+"@example.invalid",await password(pass,"test-"+id),role);
  run("INSERT INTO profiles(user,alias,city,category,schedule,available,helper_bio,helper_experience) VALUES(?,?,?,?,?,1,'Synthetic helper introduction for browser and API tests','Synthetic test experience')",id,"Same display name","Kitee",3,schedule);
 }
 for(const id of [102,103])run("INSERT INTO helper_business(helper,business_id,business_name,status) VALUES(?,'0000000-0','Synthetic QA','test_approved')",id);
 const buyer=await signIn(101),helper=await signIn(102),outsider=await signIn(103);
 const thumbnail=Buffer.alloc(48*48*4,120).toString("base64");
 run("INSERT INTO avatars(user,pixels) VALUES(?,?)",102,thumbnail);
 const directory=await (await call("helpers/directory",undefined,buyer)).json();assert.equal(directory.total,2);assert.ok(directory.helpers.every(h=>!Object.hasOwn(h,"email")&&!Object.hasOwn(h,"schedule")));
 assert.equal(directory.helpers.find(h=>h.user===102).avatar,thumbnail);
 assert.equal(directory.helpers.find(h=>h.user===103).avatar,null);
 assert.equal((await (await call("helpers/directory?id=102&sort=rating",undefined,buyer)).json()).helpers.length,1);
 assert.equal((await call("helpers/directory?sort=bad",undefined,buyer)).status,400);
 assert.equal((await call("helpers/directory",undefined,helper)).status,403);
 const start=Math.ceil(Date.now()/60000)*60000+86400000,slot={kind:"planned",target:102,city:"Kitee",category:3,start,end:start+3600000,labour:2500};
 assert.equal((await call("orders",slot,buyer)).status,400);
 assert.equal((await call("orders",{...slot,description:"    x    "},buyer)).status,400);
 const description="Walk the dog for an hour; keep it on a leash.";
 const open=await call("orders",{...slot,kind:"urgent",target:null,description,start:start+7200000,end:start+10800000},buyer);assert.equal(open.status,201);const openId=(await open.json()).id;
 assert.equal((await call("orders/offer-helper",{id:openId,helper:102,revision:0},outsider)).status,400);
 assert.equal((await call("orders/offer-helper",{id:openId,helper:102,revision:0},buyer)).status,200);
 assert.equal(one("SELECT target FROM orders WHERE id=?",openId).target,102);
 assert.equal((await call("orders/offer-helper",{id:openId,helper:103,revision:0},buyer)).status,409);
 assert.equal((await call("orders",{...slot,target:101,description},buyer)).status,409);
 const created=await call("orders",{...slot,description},buyer);assert.equal(created.status,201,await created.clone().text());const {id}=await created.json();
 const updated=description+" Use the blue leash.";
 const edit=await call("orders/reschedule",{id,revision:0,start,end:slot.end,description:updated},buyer);assert.equal(edit.status,200,await edit.clone().text());
 const rows=await (await call("orders",undefined,helper)).json();assert.equal(rows.find(o=>o.id===id).task_description,updated);
 const pair={id,helper:102},pre="chat/pre/thread?id="+id+"&helper=102";
 const thread=await (await call(pre,undefined,helper)).json();assert.equal(thread.order.customer,101);assert.equal(thread.order.helper,102);assert.equal(thread.order.task_description,updated);
 assert.equal((await call("chat/pre/thread?id="+id+"&helper=101",undefined,buyer)).status,404);
 assert.equal((await call(pre,undefined,outsider)).status,404);
 assert.equal((await call("chat/pre/send",{...pair,text:"Wrong original message"},helper)).status,201);
 const message=(await (await call(pre,undefined,buyer)).json()).messages[0];
 const translate=(text,messageId,extra={})=>({text,target:"ru",consent:true,field:"chat",chat:{order:id,helper:102,message:messageId},...extra});
 const original=translate(message.body,message.id);
 const first=await (await call("translation",original,helper)).json();
 assert.equal(first.cached,false);assert.equal(aiCalls.length,1);
 const second=await (await call("translation",original,buyer)).json();assert.equal(second.cached,true);assert.equal(second.text,first.text);assert.equal(aiCalls.length,1);
 assert.equal((await call("translation",original,outsider)).status,404);
 assert.equal((await call("translation",{...original,text:"Forged text"},buyer)).status,409);
 const usage=(await (await call(pre,undefined,helper)).json()).chatUsage;assert.equal(usage.messages,1);assert.equal(usage.chars,"Wrong original message".length);assert.equal(usage.warning,5000);
 assert.equal((await call("chat/pre/send",{...pair,text:"x".repeat(1001)},helper)).status,400);
 assert.equal((await call("chat/pre/edit",{...pair,message:message.id,text:"Not mine"},buyer)).status,409);
 const revised=await call("chat/pre/edit",{...pair,message:message.id,text:"Corrected message"},helper);assert.equal(revised.status,200,await revised.clone().text());const rev=(await revised.json()).revision;
 assert.equal((await call("chat/pre/edit",{...pair,message:message.id,text:"Stale edit"},helper)).status,409);
 const seen=(await (await call(pre,undefined,buyer)).json()).messages[0];assert.equal(seen.body,"Corrected message");assert.equal(seen.revision_id,rev);assert.ok(seen.edited_at);
 assert.equal((await call("translation",original,buyer)).status,409);
 const changed=await (await call("translation",translate(seen.body,seen.id),buyer)).json();assert.equal(changed.cached,false);assert.equal(aiCalls.length,2);
 assert.equal((await call("chat/pre/delete",{...pair,message:message.id,revision:rev},helper)).status,200);
 assert.equal((await call("chat/pre/edit",{...pair,message:message.id,revision:rev,text:"Restore"},helper)).status,409);
 const deleted=(await (await call(pre,undefined,buyer)).json()).messages[0];assert.equal(deleted.deleted,1);assert.equal(deleted.body,"");assert.equal(one("SELECT body FROM pre_order_messages WHERE id=?",message.id).body,"Wrong original message");
 assert.equal((await call("chat/pre/send",{...pair,text:"I will bring the leash"},buyer)).status,201);
 assert.equal((await call("translation",translate(seen.body,seen.id),buyer)).status,409);
 const next=(await (await call(pre,undefined,buyer)).json()).messages.find(m=>m.body==="I will bring the leash");
 const pairReq=translate(next.body,next.id);
 const simultaneous=await Promise.all([call("translation",pairReq,buyer),call("translation",pairReq,helper)]);const pairData=await Promise.all(simultaneous.map(r=>r.json()));
 assert.equal(pairData.filter(x=>x.status==="ok"&&!x.cached).length,1);assert.ok(pairData.every(x=>["ok","busy"].includes(x.status)));assert.equal(aiCalls.length,3);
 const claim=await call("claim",{id,revision:1},helper);assert.equal(claim.status,200,await claim.clone().text());
 assert.equal((await (await call(pre,undefined,buyer)).json()).promoted,true);
 const final="chat/thread?id="+id;let full=await (await call(final,undefined,buyer)).json();
 assert.equal(full.chatUsage.messages,1);assert.equal(full.chatUsage.chars,"I will bring the leash".length);
 assert.equal(full.order.task_description,updated);assert.equal(full.messages[0].deleted,1);assert.equal(full.messages[0].body,"");
 const promoted=full.messages.find(m=>m.body==="I will bring the leash");
 const finalReq=translate(promoted.body,promoted.id,{chat:{order:id,message:promoted.id}});
 const finalCache=await (await call("translation",finalReq,helper)).json();assert.equal(finalCache.cached,true);assert.equal(aiCalls.length,3);
 assert.equal((await call("translation",finalReq,outsider)).status,404);
 assert.equal(one("SELECT count(*) n FROM translation_attempts").n,3);
 assert.equal((await call("chat/edit",{id,message:promoted.id,text:"I will bring two leashes"},buyer)).status,200);
 assert.equal((await call("chat/send",{id,text:"Another accidental message"},helper)).status,201);
 const after=(await (await call(final,undefined,helper)).json()).chatUsage;assert.equal(after.messages,2);assert.equal(after.chars,"Wrong original message".length+"Another accidental message".length);
 full=await (await call(final,undefined,buyer)).json();assert.ok(full.messages.some(m=>m.body==="I will bring two leashes"));
 const own=full.messages.find(m=>m.body==="Another accidental message");
 assert.equal((await call("chat/delete",{id,message:own.id},buyer)).status,409);
 assert.equal((await call("chat/delete",{id,message:own.id},helper)).status,200);
 assert.equal((await (await call(final,undefined,buyer)).json()).messages.find(m=>m.id===own.id).deleted,1);
 assert.equal((await call(final,undefined,outsider)).status,404);
 run("INSERT INTO order_disputes(order_id,opened_by,reason,description,requested,created) VALUES(?,101,'quality','Formal dispute evidence','other',?)",id,Date.now());
 full=await (await call(final,undefined,buyer)).json();const formal=full.messages.find(m=>m.body==="Formal dispute evidence");
 assert.equal(formal.editable,0);assert.equal((await call("chat/delete",{id,message:formal.id},buyer)).status,409);
 assert.ok(one("SELECT count(*) n FROM chat_text_revisions").n>=4);
 // Voice transport, quota and expiry: use a synthetic container header for API boundary tests.
 const payload=Buffer.concat([Buffer.from([0x1a,0x45,0xdf,0xa3]),Buffer.alloc(64)]).toString("base64"),voice={audio:payload,mime:"audio/webm",duration:20};
 assert.equal((await call("chat/send",{id,voice:{...voice,duration:31}},helper)).status,400);
 assert.equal((await call("chat/send",{id,voice},outsider)).status,404);
 assert.equal((await call("chat/send",{id,voice},helper)).status,201);
 const voiceThread=await (await call(final,undefined,buyer)).json(),voiceMessage=voiceThread.messages.find(m=>m.body.startsWith("[[ak-voice:"));
 assert.ok(voiceMessage);assert.ok(!JSON.stringify(voiceThread).includes(payload));
 const voicePath="chat/voice?id="+id+"&message="+voiceMessage.id;
 assert.equal((await call(voicePath,undefined,outsider)).status,404);
 assert.deepEqual(await (await call(voicePath,undefined,buyer)).json(),voice);
 const stored=one("SELECT audio FROM chat_voice WHERE order_id=?",id).audio;assert.ok(stored.startsWith("v1."));assert.ok(!stored.includes(payload));
 const secret=env.CHAT_VOICE_KEY;delete env.CHAT_VOICE_KEY;
 assert.equal((await call("chat/send",{id,voice},helper)).status,503);
 assert.equal((await call(voicePath,undefined,buyer)).status,503);
 env.CHAT_VOICE_KEY=Buffer.alloc(32,20).toString("base64");
 assert.equal((await call(voicePath,undefined,buyer)).status,503);
 env.CHAT_VOICE_KEY=secret;
 assert.deepEqual(await (await call(voicePath,undefined,buyer)).json(),voice);
 assert.equal((await call("chat/edit",{id,message:voiceMessage.id,text:"Replace voice"},helper)).status,409);
 assert.equal((await call("chat/send",{id,text:voiceMessage.body},helper)).status,400);
 for(let i=1;i<20;i++)assert.equal((await call("chat/send",{id,voice},helper)).status,201);
 assert.equal((await call("chat/send",{id,voice},helper)).status,429);
 run("UPDATE chat_voice SET expires=? WHERE order_id=?",Date.now()-1,id);
 assert.equal((await call(voicePath,undefined,buyer)).status,410);
 assert.equal(one("SELECT count(*) n FROM chat_voice WHERE order_id=?",id).n,0);

 // Real per-order metadata for an authorized participant.
 const chatList=await (await call("chat/list",undefined,buyer)).json();
 const chat=chatList.find(x=>x.id===id&&!x.preliminary);assert.equal(chat.avatar,thumbnail);assert.ok(chat.message_count>=3);assert.equal(chat.dispute_status,"open");
 // Evidence is submitted by either party and never changes the financial balance.
 const evidencePath="chat/dispute/evidence",evidenceQuery=evidencePath+"?id="+id,note="Synthetic evidence statement: item missing after visit";
 const balances=()=>JSON.stringify(db.prepare("SELECT * FROM test_wallet_entries ORDER BY id").bind().all().results),beforeEvidence=balances();
 assert.equal((await call(evidencePath,{id,note},outsider)).status,404);
 assert.equal((await call(evidencePath,{id,note:"x"},buyer)).status,400);
 assert.equal((await call(evidencePath,{id,note,jpeg:"invalid"},buyer)).status,400);
 const saved=await call(evidencePath,{id,note},buyer);assert.equal(saved.status,201,await saved.clone().text());const ev=(await saved.json()).id;
 const storedEvidence=one("SELECT payload FROM dispute_evidence WHERE id=?",ev).payload;assert.ok(storedEvidence.startsWith("v1."));assert.ok(!storedEvidence.includes(note));
 const listEvidence=await (await call(evidenceQuery,undefined,helper)).json();assert.equal(listEvidence.length,1);assert.equal(listEvidence[0].sender,101);assert.ok(!Object.hasOwn(listEvidence[0],"payload"));
 const evQuery=evidenceQuery+"&evidence="+ev;
 assert.equal((await call(evQuery,undefined,outsider)).status,404);
 assert.deepEqual(await (await call(evQuery,undefined,helper)).json(),{note});
 assert.equal((await call(evidencePath,{id,note:"Synthetic reply from helper"},helper)).status,201);
 // External links are references only: restrict HTTPS sharing providers; preserve original link encrypted.
 const link="https://drive.google.com/file/d/syntheticReceipt123/view?usp=sharing";
 for(const bad of ["javascript:alert(1)","http://drive.google.com/file/d/synthetic/view","https://drive.google.com.evil.example/file/d/synthetic/view","https://drive.google.com@evil.example/file/d/synthetic/view","https://drive.google.com:444/file/d/synthetic/view","https://drive.google.com/redirect?url=https://evil.example","https://example.invalid/video.mp4",null]){
   assert.equal((await call(evidencePath,{id,note,link:bad},buyer)).status,400);
 }
 const linked=await call(evidencePath,{id,note:"Synthetic scanned receipt and video reference",link},buyer);
 assert.equal(linked.status,201,await linked.clone().text());const linkedId=(await linked.json()).id;
 const linkedStored=one("SELECT payload FROM dispute_evidence WHERE id=?",linkedId).payload;assert.ok(linkedStored.startsWith("v1."));assert.ok(!linkedStored.includes(link));
 const linkedPath=evidenceQuery+"&evidence="+linkedId;
 assert.deepEqual(await (await call(linkedPath,undefined,helper)).json(),{note:"Synthetic scanned receipt and video reference",link});
 assert.equal((await call(linkedPath,undefined,outsider)).status,404);
 assert.ok(!(await (await call(evidenceQuery,undefined,helper)).json()).some(x=>Object.hasOwn(x,"link")));
 // Upload originalFile bytes, not a public URL. Use two chunks to exercise reassembly and integrity.
 const pdf=Buffer.concat([Buffer.from("%PDF-1.7\nSynthetic receipt\n"),Buffer.alloc(400000,65)]);
 const originalFile={name:"receipt.pdf",mime:"application/pdf",base64:pdf.toString("base64")};
 for(const bad of [{...originalFile,mime:"text/html"},{...originalFile,name:"../receipt.pdf"},{...originalFile,base64:Buffer.from("<html>wrong format</html>").toString("base64")},{...originalFile,base64:Buffer.alloc(2097153,65).toString("base64")},null]){
  assert.equal((await call(evidencePath,{id,note,file:bad},buyer)).status,400);
 }
 assert.equal((await call(evidencePath,{id,note,file:originalFile},outsider)).status,404);
 const uploaded=await call(evidencePath,{id,note,file:originalFile},buyer);assert.equal(uploaded.status,201,await uploaded.clone().text());const fileId=(await uploaded.json()).id;
 const fileQuery=evidenceQuery+"&evidence="+fileId;
 const meta=await (await call(fileQuery,undefined,helper)).json();
 assert.equal(meta.file.name,"receipt.pdf");assert.equal(meta.file.size,pdf.length);assert.match(meta.file.sha256,/^[a-f0-9]{64}$/);assert.equal(meta.file.base64,undefined);
 assert.equal(one("SELECT parts FROM dispute_evidence_files WHERE evidence_id=?",fileId).parts,2);
 const ciphertext=one("SELECT ciphertext FROM dispute_evidence_file_parts WHERE evidence_id=? AND part=0",fileId).ciphertext;assert.ok(ciphertext.startsWith("v1."));assert.ok(!ciphertext.includes(originalFile.base64.slice(0,100)));
 const download=await call(fileQuery+"&download=1",undefined,helper);assert.equal(download.status,200);assert.equal(download.headers.get("content-type"),"application/octet-stream");assert.match(download.headers.get("content-disposition"),/attachment/);assert.equal(download.headers.get("cache-control"),"private, no-store");assert.deepEqual(Buffer.from(await download.arrayBuffer()),pdf);
 assert.equal((await call(fileQuery+"&download=1",undefined,outsider)).status,404);
 assert.equal((await call(evQuery+"&download=1",undefined,helper)).status,404);
 // MP4 signature and originalFile bytes; disallow arbitrary active content.
 const video=Buffer.concat([Buffer.from([0,0,0,24]),Buffer.from("ftypmp42"),Buffer.alloc(80,0)]);
 const videoResponse=await call(evidencePath,{id,note,file:{name:"video.mp4",mime:"video/mp4",base64:video.toString("base64")}},helper);assert.equal(videoResponse.status,201,await videoResponse.clone().text());
 const videoId=(await videoResponse.json()).id;const videoDownload=await call(evidenceQuery+"&evidence="+videoId+"&download=1",undefined,buyer);assert.deepEqual(Buffer.from(await videoDownload.arrayBuffer()),video);
 // Corruption must never return the wrong originalFile.
 run("UPDATE dispute_evidence_file_parts SET ciphertext=? WHERE evidence_id=? AND part=0","v1.invalid",fileId);
 assert.equal((await call(fileQuery+"&download=1",undefined,helper)).status,503);
 run("UPDATE dispute_evidence_file_parts SET ciphertext=? WHERE evidence_id=? AND part=0",ciphertext,fileId);


 const evidenceSecret=env.CHAT_VOICE_KEY;delete env.CHAT_VOICE_KEY;
 assert.equal((await call(evidencePath,{id,note},buyer)).status,503);
 assert.equal((await call(evQuery,undefined,buyer)).status,503);env.CHAT_VOICE_KEY=evidenceSecret;
 for(let i=3;i<10;i++)assert.equal((await call(evidencePath,{id,note:"Additional statement "+i},buyer)).status,201);
 assert.equal((await call(evidencePath,{id,note},buyer)).status,409);
 assert.equal(balances(),beforeEvidence);

 const now=Date.now();
 run("INSERT INTO orders(id,customer,provider,category,city,start,end,kind,labour,fee,percent) VALUES(904,101,102,3,'Kitee',?,?,'planned',10000,1500,15)",now-7200000,now-3600000);
 run("INSERT INTO test_card_payments(order_id,cents,expires) VALUES(904,11500,?)",Math.floor(now/1000)+86400);
 const completion={id:904,topic:"completion",answer:"yes"};
 assert.equal((await call("confirm",completion,buyer)).status,409);
 assert.equal(one("SELECT status FROM test_card_payments WHERE order_id=904").status,"reserved");
 assert.equal((await call("rating/prepare",{id:904,stars:0},buyer)).status,400);
 assert.equal((await call("rating/prepare",{id:904,stars:2},helper)).status,409);
 assert.equal((await call("rating/prepare",{id:904,stars:2},buyer)).status,200);
 assert.equal(one("SELECT status FROM test_card_payments WHERE order_id=904").status,"reserved");
 assert.equal(one("SELECT stars FROM ratings WHERE order_id=904"),undefined);
 assert.equal((await (await call("orders",undefined,buyer)).json()).find(x=>x.id===904).rating_prepared,2);
 assert.equal((await (await call("orders",undefined,helper)).json()).find(x=>x.id===904).rating_prepared,null);
 assert.equal((await call("confirm",completion,buyer)).status,200);
 assert.equal(one("SELECT status FROM test_card_payments WHERE order_id=904").status,"captured");
 assert.equal(one("SELECT stars FROM ratings WHERE order_id=904").stars,2);
 assert.equal((await call("confirm",completion,buyer)).status,200);
 assert.equal((await call("rating/prepare",{id:904,stars:5},buyer)).status,409);
 run("INSERT INTO orders(id,customer,provider,category,city,start,end,kind,labour,fee,percent) VALUES(905,101,102,3,'Kitee',?,?,'planned',10000,1500,15)",now-14400000,now-10800000);
 assert.equal((await call("wallet/pay",{id:905},buyer)).status,409);
 run("INSERT INTO test_card_payments(order_id,cents,expires) VALUES(905,11500,?)",Math.floor(now/1000)+86400);
 assert.equal((await call("rating/prepare",{id:905,stars:1},buyer)).status,200);
 run("INSERT INTO order_disputes(order_id,opened_by,reason,description,requested,created) VALUES(905,101,'quality','Formal dispute evidence','other',?)",now);
 assert.equal((await call("confirm",{...completion,id:905},buyer)).status,409);
 assert.equal(one("SELECT status FROM test_card_payments WHERE order_id=905").status,"reserved");
 assert.equal(one("SELECT stars FROM ratings WHERE order_id=905"),undefined);
 // A voice note sent before booking stays accessible to the same participants after promotion.
 const openPair={id:openId,helper:102};
 assert.equal((await call("chat/pre/send",{...openPair,voice},buyer)).status,201);
 const preVoiceThread=await (await call("chat/pre/thread?id="+openId+"&helper=102",undefined,helper)).json(),preVoice=preVoiceThread.messages.find(m=>m.body.startsWith("[[ak-voice:"));
 assert.ok(preVoice);
 const preVoicePath="chat/pre/voice?id="+openId+"&helper=102&message="+preVoice.id;
 assert.equal((await call(preVoicePath,undefined,outsider)).status,404);
 assert.deepEqual(await (await call(preVoicePath,undefined,helper)).json(),voice);
 const offered=one("SELECT revision FROM orders WHERE id=?",openId);
 const booked=await call("claim",{id:openId,revision:offered.revision},helper);assert.equal(booked.status,200,await booked.clone().text());
 const bookedVoice=(await (await call("chat/thread?id="+openId,undefined,buyer)).json()).messages.find(m=>m.body===preVoice.body);
 assert.ok(bookedVoice);assert.deepEqual(await (await call("chat/voice?id="+openId+"&message="+bookedVoice.id,undefined,helper)).json(),voice);


});
