import {sendVoice,readVoice,reservedVoiceText,voiceMetadata} from "./chat-voice.mjs";
import {notifyUser} from "./pilot-push.mjs";

// Availability is calculated independently of conversation history. Opening chat never claims a job.
export async function preliminaryChat({path,post,b,user,sql,json,now,env,url,covers,callAccess=false}) {
 if(!path.startsWith("/api/chat/pre")&&path!=="/api/chat/list")return;
 const role=user.pilot_role;
 const pairQuery="SELECT o.id,o.customer,o.provider,o.candidate,o.candidate_until,o.target,o.category,o.task_description,o.start,o.end,o.cancelled,o.deleted_at,o.revision,h.user helper,h.schedule,COALESCE(p.alias,'Demo '||CASE WHEN o.customer=? THEN h.user ELSE o.customer END) alias, (SELECT MAX(id) FROM visible_pre_messages WHERE order_id=o.id AND helper=h.user) last_id,(SELECT COUNT(*) FROM visible_pre_messages WHERE order_id=o.id AND helper=h.user) message_count,(SELECT COUNT(*) FROM visible_pre_messages WHERE order_id=o.id AND helper=h.user AND sender<>? AND id>COALESCE((SELECT last_id FROM pre_order_reads WHERE order_id=o.id AND helper=h.user AND reader=?),0)) unread, (SELECT body FROM visible_pre_messages WHERE order_id=o.id AND helper=h.user ORDER BY id DESC LIMIT 1) last_body,(SELECT deleted FROM visible_pre_messages WHERE order_id=o.id AND helper=h.user ORDER BY id DESC LIMIT 1) last_deleted,(SELECT sender FROM visible_pre_messages WHERE order_id=o.id AND helper=h.user ORDER BY id DESC LIMIT 1) last_sender,(SELECT MAX(created) FROM visible_pre_messages WHERE order_id=o.id AND helper=h.user) last_at, (h.available=1 AND EXISTS(SELECT 1 FROM helper_order_access x WHERE x.order_id=o.id AND x.helper=h.user) AND h.city=o.city AND EXISTS(SELECT 1 FROM json_each(COALESCE(h.service_categories,json_array(h.category))) s JOIN categories c ON c.id=s.value AND c.restricted=0 WHERE s.value=o.category) AND (o.specialty IS NULL OR EXISTS(SELECT 1 FROM json_each(h.specialties) j WHERE j.value=o.specialty)) AND (o.audience='all' OR (o.audience='first' AND o.expand_at<=?) OR EXISTS(SELECT 1 FROM recipients WHERE order_id=o.id AND helper=h.user)) AND NOT EXISTS(SELECT 1 FROM offers f WHERE f.order_id=o.id AND f.helper=h.user AND f.declined_at IS NOT NULL) AND NOT EXISTS(SELECT 1 FROM orders x WHERE x.id<>o.id AND x.cancelled=0 AND (x.provider=h.user OR (x.candidate=h.user AND x.candidate_until>?)) AND x.start<o.end AND x.end>o.start) AND NOT EXISTS(SELECT 1 FROM orders x WHERE x.id<>o.id AND x.cancelled=0 AND x.customer=o.customer AND x.category=o.category AND x.provider IS NOT NULL AND x.start<o.end AND x.end>o.start)) eligible FROM orders o JOIN profiles h ON h.user<>o.customer AND NOT EXISTS(SELECT 1 FROM same_person_accounts s WHERE s.account_id=o.customer AND s.related_id=h.user) JOIN accounts a ON a.id=h.user JOIN accounts buyer ON buyer.id=o.customer LEFT JOIN profiles p ON p.user=CASE WHEN o.customer=? THEN h.user ELSE o.customer END WHERE (a.pilot_role IS NULL OR a.pilot_role='helper') AND (a.pilot_role IS NOT NULL)=? AND (buyer.pilot_role IS NOT NULL)=? AND (o.customer=? OR (h.user=? AND ?<>'customer')) ";
 const args=[user.id,user.id,user.id,now,now,user.id,role?1:0,role?1:0,user.id,user.id,role||""];
 const writable=o=>!o.provider&&!o.cancelled&&!o.deleted_at&&o.start>now&&(!o.target||o.target===o.helper)&&(!o.candidate||o.candidate===o.helper||o.candidate_until<=now)&&!!o.eligible&&covers(JSON.parse(o.schedule||"{}"),o.start,o.end);
 const describe=o=>({id:o.id,helper:o.helper,chat_key:"pre:"+o.id+":"+o.helper,preliminary:true,alias:o.alias,category:o.category,task_description:o.task_description,start:o.start,end:o.end,cancelled:o.cancelled,customer:o.customer,provider:o.provider,last_id:o.last_id,message_count:o.message_count,last_at:o.last_at,last_sender:o.last_sender,last_body:o.last_body,last_deleted:o.last_deleted,last_kind:o.last_id?"text":null,unread:o.unread,can_write:writable(o)});
 if(path==="/api/chat/list"&&!post){
  const rows=(await sql(pairQuery+"AND (EXISTS(SELECT 1 FROM visible_pre_messages m WHERE m.order_id=o.id AND m.helper=h.user) OR (o.provider IS NULL AND o.cancelled=0 AND o.deleted_at IS NULL AND o.start>? AND (o.target IS NULL OR o.target=h.user) AND (o.candidate IS NULL OR o.candidate=h.user OR o.candidate_until<=?) AND (h.user=? OR (o.customer=? AND (o.target=h.user OR o.candidate=h.user)))))",...args,now,now,user.id,user.id).all()).results;
  return rows.filter(o=>o.provider!==o.helper&&(o.last_id||writable(o))).map(describe);
 }
 const id=post?b.id:Number(url.searchParams.get("id")),helper=post?b.helper:Number(url.searchParams.get("helper"));
 if(!Number.isSafeInteger(id)||id<=0||!Number.isSafeInteger(helper)||helper<=0)return json({},400);
 const o=await sql(pairQuery+"AND o.id=? AND h.user=?",...args,id,helper).first();
 if(!o)return json({},404);
 if(o.provider===helper)return path==="/api/chat/pre/thread"&&!post?json({promoted:true,id}):json({error:"order_locked"},409);
 const canWrite=writable(o);
 // Customer may initiate only with a selected/candidate helper or a helper who wrote first.
 const permitted=o.last_id||canWrite&&(user.id===helper||o.target===helper||o.candidate===helper);
 if(!permitted)return json({},404);
 const other=user.id===helper?o.customer:helper;
 if(other===user.id)return json({},403);
 // Internal caller checks both sides of the very same writable conversation policy.
 if(callAccess)return canWrite===true;
 if(path==="/api/chat/pre/voice"&&!post){const mid=Number(url.searchParams.get("message"));if(!Number.isSafeInteger(mid)||mid<=0)return json({},400);return readVoice({sql,json,now,secret:env.CHAT_VOICE_KEY,id,row:await sql("SELECT sender,body,deleted FROM visible_pre_messages WHERE order_id=? AND helper=? AND id=?",id,helper,mid).first()});}
 if(path==="/api/chat/pre/thread"&&!post){
  const before=Number(url.searchParams.get("before")||Number.MAX_SAFE_INTEGER);
  if(!Number.isSafeInteger(before)||before<=0)return json({},400);
  const messages=(await sql("SELECT id,sender,body,created,revision_id,deleted,edited_at,1 editable,'text' kind FROM visible_pre_messages WHERE order_id=? AND helper=? AND id<? ORDER BY id DESC LIMIT 100",id,helper,before).all()).results.reverse();
  const read=await sql("SELECT last_id FROM pre_order_reads WHERE order_id=? AND helper=? AND reader=?",id,helper,other).first();
  return json({order:describe(o),messages:await voiceMetadata(sql,now,id,messages),can_write:canWrite,can_propose:false,pending_id:null,other_read:read?.last_id||0,preliminary:true});
 }
 if(post&&["/api/chat/pre/edit","/api/chat/pre/delete"].includes(path)){
  const body=path.endsWith("/delete")?null:typeof b.text==="string"?b.text.trim():"";
  if(!Number.isSafeInteger(b.message)||b.message<=0||body!==null&&(!body||body.length>2000||reservedVoiceText(body)))return json({},400);
  const r=await sql("INSERT INTO chat_text_revisions(source,message_id,actor,body,created) SELECT 'pre',m.id,?,?,? FROM visible_pre_messages m JOIN orders o ON o.id=m.order_id WHERE m.id=? AND m.order_id=? AND m.helper=? AND m.sender=? AND m.deleted=0 AND (? IS NULL OR instr(m.body,'[[ak-voice:')=0) AND m.revision_id IS ? AND o.provider IS NOT ? AND o.deleted_at IS NULL",user.id,body,now,b.message,id,helper,user.id,body,b.revision??null,helper).run();
  if(r.meta.changes&&env.queuePush)env.queuePush(notifyUser(sql,other,url.origin));
  return json(r.meta.changes?{revision:r.meta.last_row_id}:{error:"order_locked"},r.meta.changes?200:409);
 }
 if(path==="/api/chat/pre/send"&&post){
  if(b.voice!==undefined){if(!env.invitationPilot)return json({},403);if(!canWrite)return json({error:"order_locked"},409);const result=await sendVoice({sql,db:env.DB,json,now,secret:env.CHAT_VOICE_KEY,id,user,voice:b.voice,message:(body,token)=>sql("INSERT INTO pre_order_messages(order_id,helper,sender,body,created) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM chat_voice WHERE token=?) AND EXISTS(SELECT 1 FROM orders WHERE id=? AND provider IS NULL AND cancelled=0 AND deleted_at IS NULL AND start>?)",id,helper,user.id,body,now,token,id,now)});if(result.ok&&env.queuePush)env.queuePush(notifyUser(sql,other,url.origin));return result;}
  const body=typeof b.text==="string"?b.text.trim():"";
  if(!body||body.length>2000||reservedVoiceText(body))return json({},400);
  if(!canWrite)return json({error:"order_locked"},409);
  const result=await sql("INSERT INTO pre_order_messages(order_id,helper,sender,body,created) VALUES(?,?,?,?,?)",id,helper,user.id,body,now).run();
  if(result.meta.changes&&env.queuePush)env.queuePush(notifyUser(sql,other,url.origin));
  return json({},result.meta.changes?201:409);
 }
 if(path==="/api/chat/pre/read"&&post){
  if(!Number.isSafeInteger(b.last)||b.last<0)return json({},400);
  await sql("INSERT INTO pre_order_reads(order_id,helper,reader,last_id) SELECT ?,?,?,COALESCE(MAX(id),0) FROM visible_pre_messages WHERE order_id=? AND helper=? AND id<=? ON CONFLICT(order_id,helper,reader) DO UPDATE SET last_id=MAX(last_id,excluded.last_id)",id,helper,user.id,id,helper,b.last).run();
  return json({});
 }
 return json({},404);
}
