// Signaling for authorized preliminary and assigned order participants. No media recording.
// SDP contains network metadata; seal it with a dedicated key, erase on end/expiry.
import {voiceKey,seal,unseal} from "./chat-voice.mjs";
import {preliminaryChat} from "./pre-order-chat.mjs";
import {nativeCallDeviceAPI, notifyNativeCall} from "./native-call-push.mjs";
const active="('ringing','accepted')";
// The non-null provider must remain the exact peer. Unassigned calls use the
// existing preliminary chat ACL below; the SQL also rejects stale target/candidate changes.
const eligible=`EXISTS(SELECT 1 FROM orders o JOIN accounts a ON a.id=o.customer
 JOIN accounts z ON z.id=CASE WHEN o.customer=c.caller THEN c.callee ELSE c.caller END
 WHERE o.id=c.order_id AND o.customer IN(c.caller,c.callee) AND z.id<>a.id
 AND (o.provider=z.id OR (o.provider IS NULL AND o.start>CAST(strftime('%s','now') AS INTEGER)*1000
 AND (o.target IS NULL OR o.target=z.id)
 AND (o.candidate IS NULL OR o.candidate=z.id OR o.candidate_until<=CAST(strftime('%s','now') AS INTEGER)*1000)
 AND (o.target=z.id OR o.candidate=z.id OR EXISTS(SELECT 1 FROM visible_pre_messages m WHERE m.order_id=o.id AND m.helper=z.id))))
 AND a.account_state='active' AND z.account_state='active' AND a.verified=1 AND z.verified=1
 AND a.pilot_role='customer' AND z.pilot_role='helper' AND o.deleted_at IS NULL AND o.cancelled=0
 AND NOT EXISTS(SELECT 1 FROM same_person_accounts s WHERE (s.account_id=o.customer AND s.related_id=z.id) OR (s.account_id=z.id AND s.related_id=o.customer))
 AND NOT EXISTS(SELECT 1 FROM same_person_accounts s JOIN accounts l ON l.id=s.related_id WHERE s.account_id IN(a.id,z.id) AND l.account_state<>'active')
 AND NOT EXISTS(SELECT 1 FROM events e WHERE e.order_id=o.id AND e.kind='completion_confirmed')
 AND NOT EXISTS(SELECT 1 FROM order_disputes d WHERE d.order_id=o.id AND d.status='open'))`;
async function pairAllowed({sql,json,now,env,url,covers},orderId,caller,callee){
 const o=await sql("SELECT customer,provider FROM orders WHERE id=?",orderId).first();
 if(!o||caller===callee||![caller,callee].includes(o.customer))return false;
 const helper=o.customer===caller?callee:caller;
 if(o.provider!==null)return o.provider===helper;
 if(typeof covers!=="function")return false;
 const check=async(id,role)=>await preliminaryChat({path:"/api/chat/pre/thread",post:true,b:{id:orderId,helper},user:{id,pilot_role:role},sql,json,now,env,url,covers,callAccess:true})===true;
 return await check(o.customer,"customer")&&await check(helper,"helper");
}
const validSession=(role)=>`EXISTS(SELECT 1 FROM tokens t WHERE t.hash=c.${role}_session AND t.user=c.${role} AND t.purpose='session' AND t.expires>?)`;
const participant="(c.caller=? AND c.caller_session=? OR c.callee=? AND (c.state='ringing' OR c.callee_session=?))";
const uuid=x=>typeof x==="string"&&/^[a-f0-9-]{36}$/.test(x);
const aad=(id,kind)=>new TextEncoder().encode("apukaveri-call-v1:"+id+":"+kind);
export async function purgeCalls(sql,now){
 if(!await sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='pilot_calls'").first())return;
 await sql("UPDATE pilot_calls AS c SET state=CASE WHEN expires<=? THEN CASE WHEN state='ringing' THEN 'missed' ELSE 'expired' END ELSE 'failed' END,offer=NULL,answer=NULL WHERE state IN "+active+" AND (expires<=? OR NOT "+eligible+" OR NOT "+validSession("caller")+" OR (state='accepted' AND NOT "+validSession("callee")+"))",now,now,now,now).run();
 await sql("DELETE FROM pilot_calls WHERE created<? AND state NOT IN "+active,now-30*86400000).run();
}
export async function callApi({path,post,b,user,sql,json,now,env,session,url,covers}){
 if(!path.startsWith("/api/calls/"))return;
 const key=env.invitationPilot&&env.CALLS_PILOT_ENABLED==="true"&&await voiceKey(env.CALLS_SIGNAL_KEY);
 if(!key||!user.pilot_role||!session)return path==="/api/calls/current"&&!post?json({enabled:false,call:null}):json({},403);
 if(path.startsWith("/api/calls/native/"))return nativeCallDeviceAPI({path,post,b,user,sql,json,now,env,session,url});
 if(!await sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='pilot_calls'").first())return json({},503);
 await purgeCalls(sql,now);
 const args=[user.id,session,user.id,session];
 const find=id=>sql("SELECT c.* FROM pilot_calls c WHERE c.id=? AND "+participant,id,...args).first();
 const allowed=(orderId,caller,callee)=>pairAllowed({sql,json,now,env,url,covers},orderId,caller,callee);
 const invalidate=async c=>sql("UPDATE pilot_calls SET state='failed',offer=NULL,answer=NULL WHERE id=? AND state IN "+active,c.id).run();
 if(path==="/api/calls/current"&&!post){
  const c=await sql("SELECT c.* FROM pilot_calls c WHERE c.state IN "+active+" AND "+participant+" ORDER BY c.created DESC LIMIT 1",...args).first();
  if(!c)return json({enabled:true,stun:env.CALLS_STUN_ENABLED==="true",call:null});
  if(!await allowed(c.order_id,c.caller,c.callee)){await invalidate(c);return json({enabled:true,call:null});}
  const caller=c.caller===user.id,peer=caller?c.callee:c.caller;
  const name=await sql("SELECT alias FROM profiles WHERE user=?",peer).first();
  const data={id:c.id,order_id:c.order_id,peer,alias:name?.alias||"#"+peer,mode:c.mode,state:c.state,incoming:!caller,created:c.created,accepted:c.accepted,expires:c.expires,peer_video:!!(caller?c.callee_video:c.caller_video)};
  const kind=caller?"answer":"offer",value=c[kind];
  if(c.state==="accepted"&&value)try{data[kind]=atob(await unseal(key,value,aad(c.id,kind)));}catch{return json({},503);}
  return json({enabled:true,stun:env.CALLS_STUN_ENABLED==="true",call:data});
 }
 if(!post)return json({},405);
 if(path==="/api/calls/start"){
  if(!Number.isSafeInteger(b.order)||b.order<=0||!["audio","video"].includes(b.mode)||b.helper!==undefined&&(!Number.isSafeInteger(b.helper)||b.helper<=0))return json({},400);
  const c=await sql("SELECT customer,provider FROM orders WHERE id=?",b.order).first();
  const helper=c?.provider??b.helper;
  if(!c||!helper||b.helper!==undefined&&b.helper!==helper||![c.customer,helper].includes(user.id)||c.customer===helper)return json({},404);
  const peer=c.customer===user.id?helper:c.customer,id=crypto.randomUUID();
  if(!await allowed(b.order,user.id,peer))return json({},404);
  const r=await sql(`INSERT INTO pilot_calls(id,order_id,caller,callee,caller_session,mode,state,created,expires,caller_video)
   SELECT c.id,c.order_id,c.caller,c.callee,c.caller_session,c.mode,'ringing',?,?,CASE WHEN c.mode='video' THEN 1 ELSE 0 END FROM
   (SELECT ? id,? order_id,? caller,? callee,? caller_session,? mode) c
   WHERE `+eligible+" AND "+validSession("caller")+" AND NOT EXISTS(SELECT 1 FROM pilot_calls x WHERE x.state IN "+active+" AND x.expires>? AND (x.caller IN(c.caller,c.callee) OR x.callee IN(c.caller,c.callee))) AND (SELECT COUNT(*) FROM pilot_calls x WHERE x.caller=c.caller AND x.created>?)<5",now,now+45000,id,b.order,user.id,peer,session,b.mode,now,now,now-600000).run();
  if(r.meta.changes&&b.mode==="audio"&&env.NATIVE_VOIP_ENABLED==="true"&&env.queuePush)env.queuePush(
    notifyNativeCall({env,url,sql,callee:peer,id,mode:b.mode,expires:now+45000})
      .catch(()=>console.warn("Native VoIP dispatch unavailable"))
  );
  return json(r.meta.changes?{id}:{error:"call_unavailable"},r.meta.changes?201:409);
 }
 if(!uuid(b.id))return json({},400);
 const c=await find(b.id);if(!c)return json({},404);
 if(!await allowed(c.order_id,c.caller,c.callee)){await invalidate(c);return json({},404);}
 if(path==="/api/calls/accept"){
  if(c.callee!==user.id)return json({},403);
  const r=await sql("UPDATE pilot_calls AS c SET state='accepted',callee_session=?,accepted=?,expires=?,callee_video=CASE WHEN mode='video' THEN 1 ELSE 0 END WHERE id=? AND state='ringing' AND expires>? AND callee=? AND "+eligible+" AND "+validSession("caller"),session,now,now+15*60000,c.id,now,user.id,now).run();
  return json({},r.meta.changes?200:409);
 }
 if(path==="/api/calls/end"){
  const next=c.state==="ringing"?(c.caller===user.id?"cancelled":"declined"):"ended";
  const r=await sql("UPDATE pilot_calls AS c SET state=?,offer=NULL,answer=NULL WHERE id=? AND state IN "+active+" AND "+participant,next,c.id,...args).run();
  return json({},r.meta.changes?200:409);
 }
 if(path==="/api/calls/camera"){
  if(c.mode!=="video"||typeof b.enabled!=="boolean")return json({},400);
  const column=c.caller===user.id?"caller_video":"callee_video";
  const r=await sql("UPDATE pilot_calls AS c SET "+column+"=? WHERE id=? AND state='accepted' AND expires>? AND "+participant+" AND "+eligible,Number(b.enabled),c.id,now,...args).run();
  return json({},r.meta.changes?200:409);
 }
 if(path==="/api/calls/signal"){
  const kind=c.caller===user.id?"offer":"answer";
  if(b.kind!==kind||typeof b.sdp!=="string"||b.sdp.length<10||b.sdp.length>12000||!/^v=0\r?\n/.test(b.sdp)||/[^\x09\x0a\x0d\x20-\x7e]/.test(b.sdp))return json({},400);
  const encrypted=await seal(key,btoa(b.sdp),aad(c.id,kind));
  const r=await sql("UPDATE pilot_calls AS c SET "+kind+"=? WHERE id=? AND state='accepted' AND expires>? AND "+kind+" IS NULL AND "+participant+" AND "+eligible+" AND "+validSession("caller")+" AND "+validSession("callee")+(kind==="answer"?" AND offer IS NOT NULL":""),encrypted,c.id,now,...args,now,now).run();
  return json({},r.meta.changes?200:409);
 }
 return json({},404);
}
