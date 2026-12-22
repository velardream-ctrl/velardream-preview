import {sendVoice,readVoice,reservedVoiceText,voiceMetadata} from "./chat-voice.mjs";
import {preliminaryChat} from "./pre-order-chat.mjs";
import { notifyUser } from "./pilot-push.mjs";

// All reads and mutations are scoped to the final participants, not provisional candidates.
export async function orderChat({path,post,b,user,sql,json,now,env,url,covers}) {
  if (!path.startsWith("/api/chat")) return;
  const pre=await preliminaryChat({path,post,b,user,sql,json,now,env,url,covers});
  if(path.startsWith("/api/chat/pre"))return pre;
  const tell = id => { if(env.queuePush) env.queuePush(notifyUser(sql,id,url.origin)); };
  const mine = "o.provider IS NOT NULL AND o.customer<>o.provider AND NOT EXISTS(SELECT 1 FROM same_person_accounts s WHERE s.account_id=o.customer AND s.related_id=o.provider) AND o.deleted_at IS NULL AND (o.customer=? OR o.provider=?)";
  if(path==="/api/chat/list"&&!post){
    const {results}=await sql("SELECT o.id,o.category,o.start,o.end,o.cancelled,o.customer,o.provider,EXISTS(SELECT 1 FROM events e WHERE e.order_id=o.id AND e.kind='completion_confirmed') completed,EXISTS(SELECT 1 FROM order_proposals op WHERE op.order_id=o.id AND op.status='pending' AND op.expires>CAST(strftime('%s','now') AS INTEGER)*1000) pending_reply,(SELECT COUNT(*) FROM visible_order_messages WHERE order_id=o.id) message_count,COALESCE(p.alias,'Demo '||CASE WHEN o.customer=? THEN o.provider ELSE o.customer END) alias,(SELECT body FROM visible_order_messages WHERE order_id=o.id ORDER BY id DESC LIMIT 1) last_body,(SELECT deleted FROM visible_order_messages WHERE order_id=o.id ORDER BY id DESC LIMIT 1) last_deleted,(SELECT kind FROM visible_order_messages WHERE order_id=o.id ORDER BY id DESC LIMIT 1) last_kind,(SELECT MAX(created) FROM visible_order_messages WHERE order_id=o.id) last_at,(SELECT MAX(id) FROM visible_order_messages WHERE order_id=o.id) last_id,(SELECT sender FROM visible_order_messages WHERE order_id=o.id ORDER BY id DESC LIMIT 1) last_sender,(SELECT dispute_admin FROM visible_order_messages WHERE order_id=o.id ORDER BY id DESC LIMIT 1) last_admin,(SELECT status FROM order_disputes WHERE order_id=o.id) dispute_status,(SELECT COUNT(*) FROM visible_order_messages m WHERE m.order_id=o.id AND m.sender<>? AND m.id>COALESCE((SELECT last_id FROM order_chat_reads WHERE order_id=o.id AND reader=?),0)) unread FROM orders o LEFT JOIN profiles p ON p.user=CASE WHEN o.customer=? THEN o.provider ELSE o.customer END WHERE "+mine+" ORDER BY COALESCE(last_at,0) DESC,o.start DESC",user.id,user.id,user.id,user.id,user.id,user.id).all();
    const rows=[...results,...(pre||[])].sort((a,b)=>(b.last_at||0)-(a.last_at||0)||a.start-b.start);
    // Look up thumbnails and helper ratings only for already-authorized chat participants.
    const peerOf=r=>r.customer===user.id?(r.helper??r.provider):r.customer;
    if(url.searchParams.has("photo")){
      const id=Number(url.searchParams.get("photo"));
      if(!Number.isSafeInteger(id)||id<=0||!rows.some(r=>peerOf(r)===id))return json({},404);
      const active=await sql("SELECT 1 FROM accounts WHERE id=? AND account_state='active'",id).first();
      if(!active)return json({},404);
      if(!await sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='avatar_photos'").first())return json({});
      return json((await sql("SELECT jpeg FROM avatar_photos WHERE user=?",id).first())||{});
    }
    const peers=[...new Set(rows.map(peerOf).filter(id=>Number.isSafeInteger(id)&&id>0&&id!==user.id))],profiles=new Map();
    for(let i=0;i<peers.length;i+=40){const ids=peers.slice(i,i+40),marks=ids.map(()=>"?").join(",");const {results:people}=await sql("SELECT p.user,a.pixels avatar,(SELECT AVG(r.stars) FROM ratings r JOIN orders o ON o.id=r.order_id WHERE o.provider=p.user) rating,(SELECT COUNT(*) FROM ratings r JOIN orders o ON o.id=r.order_id WHERE o.provider=p.user) rating_count FROM profiles p LEFT JOIN avatars a ON a.user=p.user WHERE p.user IN ("+marks+")",...ids).all();for(const p of people)profiles.set(p.user,p);}
    return json(rows.map(r=>{const p=profiles.get(peerOf(r));return {...r,avatar:p?.avatar||null,rating:r.customer===user.id?p?.rating??null:null,rating_count:r.customer===user.id?p?.rating_count??0:0};}));
  }
  if(path==="/api/chat/support-list"&&!post){
    if(!user.owner)return json({},403);
    return json((await sql("WITH latest AS (SELECT order_id,MAX(seq) seq FROM events WHERE kind IN ('chat_support_requested','disputed','dispute_opened','dispute_escalated') GROUP BY order_id) SELECT o.id,o.customer,o.provider,o.category,o.city,COALESCE(cp.alias,'#'||o.customer) customer_alias,COALESCE(hp.alias,'#'||o.provider) helper_alias,e.actor,e.stamp,e.kind,e.seq,(SELECT MAX(id) FROM visible_order_messages WHERE order_id=o.id) support_last_message,o.fee order_fee,CASE WHEN o.cancelled=0 AND o.model='online' AND NOT EXISTS(SELECT 1 FROM ledger l WHERE l.order_id=o.id) AND NOT EXISTS(SELECT 1 FROM test_wallet_entries w WHERE w.order_id=o.id AND w.kind IN ('earning','refund')) AND NOT EXISTS(SELECT 1 FROM events z WHERE z.order_id=o.id AND z.kind='completion_confirmed') THEN COALESCE((SELECT -cents FROM test_wallet_entries WHERE ref='payment-'||o.id),(SELECT cents FROM test_card_payments WHERE order_id=o.id AND status='reserved')) END unsettled_total,EXISTS(SELECT 1 FROM test_card_payments WHERE order_id=o.id AND status='reserved' AND expires<=unixepoch()) expired_hold,d.id dispute_id,d.reason dispute_reason,d.description dispute_description,d.requested dispute_requested,d.requested_refund_cents,(SELECT refund_cents FROM dispute_negotiation_offers WHERE dispute_id=d.id ORDER BY round DESC LIMIT 1) last_offer_cents,(SELECT MAX(round) FROM dispute_negotiation_offers WHERE dispute_id=d.id) negotiation_round,(SELECT json_group_array(json_object('round',n.round,'proposer',n.proposer,'refund_cents',n.refund_cents,'total',n.total,'note',n.note,'status',n.status,'decided_by',n.decided_by,'created',n.created,'decided_at',n.decided_at)) FROM (SELECT * FROM dispute_negotiation_offers WHERE dispute_id=d.id ORDER BY round) n) negotiation_history,COALESCE((SELECT -cents FROM test_wallet_entries WHERE ref='payment-'||o.id AND account=o.customer AND kind='payment'),(SELECT cents FROM test_card_payments WHERE order_id=o.id)) original_payment_total,pb.total paid_basis_total,pb.fee paid_basis_fee,pb.earning paid_basis_earning,MAX(0,COALESCE((SELECT SUM(w.cents) FROM test_wallet_entries w WHERE w.account=o.provider),0)) paid_provider_balance,pd.kind paid_kind,pd.amount paid_amount,pd.returned paid_returned,pd.debt paid_debt,pd.fee_credit paid_fee_credit,d.status dispute_status,d.resolution dispute_resolution,s.total settlement_total,s.refund settlement_refund,s.helper settlement_helper,s.fee settlement_fee,CASE WHEN d.status='open' AND NOT EXISTS(SELECT 1 FROM events z WHERE z.order_id=o.id AND z.kind='chat_support_viewed' AND z.seq>e.seq) THEN 'new' WHEN d.status='open' THEN 'viewed' WHEN d.status='resolved' AND pd.debt+pd.fee_pending>0 THEN 'viewed' WHEN d.status='resolved' THEN 'resolved' WHEN EXISTS(SELECT 1 FROM events z WHERE z.order_id=o.id AND z.kind='chat_support_resolved' AND z.seq>e.seq) THEN 'resolved' WHEN EXISTS(SELECT 1 FROM events z WHERE z.order_id=o.id AND z.kind='chat_support_viewed' AND z.seq>e.seq) THEN 'viewed' ELSE 'new' END status FROM latest l JOIN events e ON e.seq=l.seq JOIN orders o ON o.id=l.order_id LEFT JOIN profiles cp ON cp.user=o.customer LEFT JOIN profiles hp ON hp.user=o.provider LEFT JOIN order_disputes d ON d.order_id=o.id LEFT JOIN dispute_settlements s ON s.order_id=o.id LEFT JOIN paid_dispute_basis pb ON pb.order_id=o.id LEFT JOIN paid_dispute_status pd ON pd.order_id=o.id WHERE o.provider IS NOT NULL AND (d.id IS NULL OR d.escalated=1) ORDER BY CASE WHEN status='resolved' THEN 1 ELSE 0 END,e.seq DESC LIMIT 100").all()).results);
  }
  if(path==="/api/chat/support-resolve"&&post){
    if(!user.owner)return json({},403);
    if(!Number.isSafeInteger(b.id)||!Number.isSafeInteger(b.seq))return json({},400);
    const r=await sql("INSERT INTO events(actor,order_id,kind) SELECT ?,?,'chat_support_resolved' WHERE ?=(SELECT MAX(seq) FROM events WHERE order_id=? AND kind IN ('chat_support_requested','disputed','dispute_opened','dispute_escalated')) AND NOT EXISTS(SELECT 1 FROM events WHERE order_id=? AND kind='chat_support_resolved' AND seq>?) AND NOT EXISTS(SELECT 1 FROM order_disputes WHERE order_id=? AND status='open')",user.id,b.id,b.seq,b.id,b.id,b.seq,b.id).run();
    return json({},r.meta.changes?200:409);
  }
  if(["/api/chat/support-read","/api/chat/support-voice"].includes(path)&&post){
    if(!user.owner)return json({},403);
    if(!Number.isSafeInteger(b.id))return json({},400);
    const permitted=await sql("SELECT 1 FROM events WHERE order_id=? AND kind IN ('chat_support_requested','disputed','dispute_opened','dispute_escalated') LIMIT 1",b.id).first();
    const privateCase=await sql("SELECT 1 FROM order_disputes WHERE order_id=? AND escalated=0",b.id).first();
    if(privateCase)return json({},403);
    if(!permitted)return json({},403);
    if(path==="/api/chat/support-voice"){if(!Number.isSafeInteger(b.message)||b.message<=0)return json({},400);return readVoice({sql,json,now,secret:env.CHAT_VOICE_KEY,id:b.id,row:await sql("SELECT sender,body,deleted FROM visible_order_messages WHERE order_id=? AND id=?",b.id,b.message).first()});}
    await sql("INSERT INTO events(actor,order_id,kind) VALUES(?,?,'chat_support_viewed')",user.id,b.id).run();
    const before=b.before??Number.MAX_SAFE_INTEGER;
    if(!Number.isSafeInteger(before)||before<=0)return json({},400);
    const {results}=await sql("SELECT m.*,raw.body original_body,p.kind proposal_kind,p.reason,p.new_start,p.new_end,p.status FROM visible_order_messages m JOIN order_messages raw ON raw.id=m.id LEFT JOIN order_proposals p ON p.id=m.proposal_id WHERE m.order_id=? AND m.id<? ORDER BY m.id DESC LIMIT 100",b.id,before).all();
    return json(results.reverse());
  }
  const id=post?b.id:Number(url.searchParams.get("id"));
  if(!Number.isSafeInteger(id)||id<=0)return json({},400);
  const order=await sql("SELECT o.*,COALESCE(p.alias,'Demo '||CASE WHEN o.customer=? THEN o.provider ELSE o.customer END) alias FROM orders o LEFT JOIN profiles p ON p.user=CASE WHEN o.customer=? THEN o.provider ELSE o.customer END WHERE o.id=? AND "+mine,user.id,user.id,id,user.id,user.id).first();
  if(!order)return json({},404);
  const other=order.customer===user.id?order.provider:order.customer;
  if(other===user.id)return json({},403);
  const dispute=await sql("SELECT d.*,s.total settlement_total,s.refund settlement_refund,s.helper settlement_helper,s.fee settlement_fee,s.method settlement_method,pd.kind paid_kind,pd.amount paid_amount,pd.returned paid_returned,pd.debt paid_debt,pd.fee_credit paid_fee_credit FROM order_disputes d LEFT JOIN dispute_settlements s ON s.dispute_id=d.id LEFT JOIN paid_dispute_status pd ON pd.dispute_id=d.id WHERE d.order_id=?",id).first();
  const inDispute=dispute?.status==="open";
  const open=await sql("SELECT 1 FROM orders o WHERE o.id=? AND o.cancelled=0 AND o.start>? AND NOT EXISTS(SELECT 1 FROM confirmations WHERE order_id=o.id) AND NOT EXISTS(SELECT 1 FROM ledger WHERE order_id=o.id) AND NOT EXISTS(SELECT 1 FROM test_card_payments WHERE order_id=o.id AND status='captured') AND NOT EXISTS(SELECT 1 FROM test_wallet_entries WHERE order_id=o.id AND kind IN ('earning','refund'))",id,now).first();
  const writable=await sql("SELECT 1 FROM orders o WHERE o.id=? AND o.cancelled=0 AND NOT EXISTS(SELECT 1 FROM events WHERE order_id=o.id AND kind='completion_confirmed')",id).first();
  await sql("UPDATE order_proposals SET status='expired',decided_at=? WHERE order_id=? AND status='pending' AND expires<=?",now,id,now).run();
  if(path==="/api/chat/voice"&&!post){const mid=Number(url.searchParams.get("message"));if(!Number.isSafeInteger(mid)||mid<=0)return json({},400);return readVoice({sql,json,now,secret:env.CHAT_VOICE_KEY,id,row:await sql("SELECT sender,body,deleted FROM visible_order_messages WHERE order_id=? AND id=?",id,mid).first()});}
  if(path==="/api/chat/thread"&&!post){
    const before=Number(url.searchParams.get("before")||Number.MAX_SAFE_INTEGER);
    if(!Number.isSafeInteger(before)||before<=0)return json({},400);
    const {results}=await sql("SELECT m.*,p.proposer,p.kind proposal_kind,p.reason,p.new_start,p.new_end,p.status,p.expires,p.decided_by FROM visible_order_messages m LEFT JOIN order_proposals p ON p.id=m.proposal_id WHERE m.order_id=? AND m.id<? ORDER BY m.id DESC LIMIT 100",id,before).all();
    const read=await sql("SELECT last_id FROM order_chat_reads WHERE order_id=? AND reader=?",id,other).first();
    const pending=await sql("SELECT id FROM order_proposals WHERE order_id=? AND status='pending'",id).first();
    const basis=await sql("SELECT refundable_cents FROM dispute_refund_basis WHERE order_id=?",id).first();
    const negotiation=dispute?(await sql("SELECT * FROM dispute_negotiation_offers WHERE dispute_id=? ORDER BY round",dispute.id).all()).results:[];
    const unsettled=await sql("SELECT total,expired_hold FROM dispute_unsettled_basis WHERE order_id=?",id).first();
    return json({order:{id,customer:order.customer,provider:order.provider,task_description:order.task_description,refundable_cents:basis?.refundable_cents||0,alias:order.alias,category:order.category,start:order.start,end:order.end,cancelled:order.cancelled,revision:order.revision},messages:await voiceMetadata(sql,now,id,results.reverse()),can_propose:!!open&&!inDispute,can_write:!!writable||inDispute,dispute:dispute||null,negotiation,unsettled:unsettled||null,other_read:read?.last_id||0,pending_id:pending?.id||null});
  }
  if(path==="/api/chat/support"&&post){
    if(dispute)return json({error:"order_locked"},409);
    const r=await sql("INSERT INTO events(actor,order_id,kind) SELECT ?,?,'chat_support_requested' WHERE NOT EXISTS(SELECT 1 FROM events WHERE order_id=? AND kind='chat_support_requested' AND actor=? AND seq>COALESCE((SELECT MAX(seq) FROM events WHERE order_id=? AND kind='chat_support_resolved'),0))",user.id,id,id,user.id,id).run();
    if(r.meta.changes){
      const {results}=await sql("SELECT id FROM accounts WHERE owner=1").all();
      for(const owner of results)tell(owner.id);
    }
    return json({});
  }
  if(path==="/api/chat/read"&&post){
    if(!Number.isSafeInteger(b.last)||b.last<0)return json({},400);
    await sql("INSERT INTO order_chat_reads(order_id,reader,last_id) SELECT ?,?,COALESCE(MAX(id),0) FROM visible_order_messages WHERE order_id=? AND id<=? ON CONFLICT(order_id,reader) DO UPDATE SET last_id=MAX(last_id,excluded.last_id)",id,user.id,id,b.last).run();
    return json({});
  }
  if(post&&["/api/chat/edit","/api/chat/delete"].includes(path)){
    const body=path.endsWith("/delete")?null:typeof b.text==="string"?b.text.trim():"";
    if(!Number.isSafeInteger(b.message)||b.message<=0||body!==null&&(!body||body.length>2000||reservedVoiceText(body)))return json({},400);
    const r=await sql("INSERT INTO chat_text_revisions(source,message_id,actor,body,created) SELECT CASE WHEN m.pre_message_id IS NULL THEN 'order' ELSE 'pre' END,COALESCE(m.pre_message_id,m.id),?,?,? FROM visible_order_messages m JOIN orders o ON o.id=m.order_id WHERE m.id=? AND m.order_id=? AND m.sender=? AND m.editable=1 AND m.deleted=0 AND (? IS NULL OR instr(m.body,'[[ak-voice:')=0) AND m.revision_id IS ? AND o.customer<>o.provider AND o.deleted_at IS NULL",user.id,body,now,b.message,id,user.id,body,b.revision??null).run();
    if(r.meta.changes)tell(other);
    return json(r.meta.changes?{revision:r.meta.last_row_id}:{error:"order_locked"},r.meta.changes?200:409);
  }
  if(path==="/api/chat/send"&&post){
    if(b.voice!==undefined){if(!env.invitationPilot)return json({},403);if(!writable&&!inDispute)return json({error:"order_locked"},409);
      const result=await sendVoice({sql,db:env.DB,json,now,secret:env.CHAT_VOICE_KEY,id,user,voice:b.voice,message:(body,token)=>sql("INSERT INTO order_messages(order_id,sender,kind,body,created) SELECT id,?,'text',?,? FROM orders o WHERE id=? AND EXISTS(SELECT 1 FROM chat_voice WHERE token=?) AND ((cancelled=0 AND NOT EXISTS(SELECT 1 FROM events WHERE order_id=o.id AND kind='completion_confirmed')) OR EXISTS(SELECT 1 FROM order_disputes WHERE order_id=o.id AND status='open'))",user.id,body,now,id,token)});if(result.ok){tell(other);if(inDispute&&dispute.escalated===1)for(const a of (await sql("SELECT id FROM accounts WHERE owner=1").all()).results)tell(a.id);}return result;}
    const body=typeof b.text==="string"?b.text.trim():"";
    if(!body||body.length>2000||reservedVoiceText(body))return json({},400);
    const r=await sql("INSERT INTO order_messages(order_id,sender,kind,body,created) SELECT id,?,'text',?,? FROM orders o WHERE id=? AND ((cancelled=0 AND NOT EXISTS(SELECT 1 FROM events WHERE order_id=o.id AND kind='completion_confirmed')) OR EXISTS(SELECT 1 FROM order_disputes WHERE order_id=o.id AND status='open'))",user.id,body,now,id).run();
    if(r.meta.changes){tell(other);if(inDispute&&dispute.escalated===1)for(const a of (await sql("SELECT id FROM accounts WHERE owner=1").all()).results)tell(a.id);}
    return json({},r.meta.changes?201:409);
  }
  async function validateMove(start,end){
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start%60000||end%60000||start<=now||end<=start||end-start>86400000||end>now+366*86400000)return "invalid_time";
    const p=await sql("SELECT schedule FROM profiles WHERE user=?",order.provider).first();
    if(!p||!covers(JSON.parse(p.schedule),start,end))return "helper_unavailable";
    const conflict=await sql("SELECT id FROM orders x WHERE x.id<>? AND x.cancelled=0 AND x.start<? AND x.end>? AND (x.provider=? OR (x.candidate=? AND x.candidate_until>?) OR (x.customer=? AND (x.category=? OR COALESCE(x.provider,x.target)=?))) LIMIT 1",id,end,start,order.provider,order.provider,now,order.customer,order.category,order.provider).first();
    if(conflict)return "customer_occupied";
    if(await sql("SELECT 1 FROM test_card_payments WHERE order_id=? AND status='reserved' AND expires>? AND expires*1000<=?",id,Math.floor(now/1000),end).first())return "hold_too_short";
    return {schedule:p.schedule};
  }
  if(path==="/api/chat/propose"&&post){
    if(!open||inDispute)return json({error:"order_locked"},409);
    if(!["move","cancel"].includes(b.kind)||typeof b.reason!=="string"||b.reason.length>1000||b.revision!==order.revision)return json({},400);
    if(b.kind==="move"){
      const check=await validateMove(b.start,b.end);
      if(typeof check==="string")return json({error:check},409);
      if(b.start===order.start&&b.end===order.end)return json({error:"invalid_time"},400);
    }
    const r=await sql("INSERT INTO order_proposals(order_id,proposer,kind,reason,new_start,new_end,base_revision,created,expires) SELECT id,?,?,?,?,?,revision,?,? FROM orders o WHERE id=? AND revision=? AND cancelled=0 AND start>? AND NOT EXISTS(SELECT 1 FROM confirmations WHERE order_id=o.id) AND NOT EXISTS(SELECT 1 FROM order_proposals WHERE order_id=o.id AND status='pending')",user.id,b.kind,b.reason.trim(),b.kind==="move"?b.start:null,b.kind==="move"?b.end:null,now,Math.min(order.start,now+86400000,b.kind==="move"?b.start:Number.MAX_SAFE_INTEGER),id,b.revision,now).run();
    if(r.meta.changes)tell(other);
    return json({},r.meta.changes?201:409);
  }
  if(path==="/api/chat/decide"&&post){
    if(!["accepted","rejected","withdrawn"].includes(b.decision)||!Number.isSafeInteger(b.proposal))return json({},400);
    const p=await sql("SELECT * FROM order_proposals WHERE id=? AND order_id=? AND status='pending'",b.proposal,id).first();
    if(!p||p.expires<=now||(b.decision==="withdrawn"?p.proposer!==user.id:p.proposer===user.id))return json({error:"order_locked"},409);
    let schedule=null;
    if(b.decision==="accepted"){
      if(!open||p.base_revision!==order.revision)return json({error:"order_locked"},409);
      if(p.kind==="move"){
        const check=await validateMove(p.new_start,p.new_end);
        if(typeof check==="string")return json({error:check},409);
        schedule=check.schedule;
      }
    }
    const r=await sql("UPDATE order_proposals SET status=?,decided_by=?,decided_at=? WHERE id=? AND order_id=? AND status='pending' AND expires>? AND (? IS NULL OR EXISTS(SELECT 1 FROM profiles WHERE user=? AND schedule=?))",b.decision,user.id,now,p.id,id,now,schedule,order.provider,schedule).run();
    if(r.meta.changes)tell(other);
    return json({},r.meta.changes?200:409);
  }
  return json({},404);
}
