import {notifyUser} from "./pilot-push.mjs";
const reasons=["not_done","quality","no_show","payment","conditions","conduct","other"];
const requests=["full_refund","partial_refund","payment","other"];
const validText=(text,max,min=3)=>typeof text==="string"&&text.trim().length>=min&&text.trim().length<=max;
export async function disputeApi({path,post,b,user,sql,json,now,env,url}){
 if(!["/api/chat/dispute/open","/api/chat/dispute/offer","/api/chat/dispute/decision","/api/admin/disputes/reply","/api/admin/disputes/resolve","/api/admin/disputes/paid-decision","/api/admin/disputes/paid-collect"].includes(path)||!post)return;
 if(!Number.isSafeInteger(b.id)||b.id<=0)return json({},400);
 const admin=path.startsWith("/api/admin/");
 if(admin&&!user.owner)return json({},403);
 const o=await sql("SELECT o.*,(SELECT refundable_cents FROM dispute_refund_basis WHERE order_id=o.id) refundable_cents,d.id dispute_id,d.status dispute_status,d.escalated,(SELECT -cents FROM test_wallet_entries WHERE ref='payment-'||o.id AND account=o.customer AND kind='payment') wallet_total,(SELECT cents FROM test_card_payments WHERE order_id=o.id AND status='reserved') card_total FROM orders o LEFT JOIN order_disputes d ON d.order_id=o.id WHERE o.id=? AND o.provider IS NOT NULL AND o.deleted_at IS NULL AND (?=1 OR o.customer=? OR o.provider=?)",b.id,admin?1:0,user.id,user.id).first();
 if(!o)return json({},404);
 const tell=id=>{if(env.queuePush)env.queuePush(notifyUser(sql,id,url.origin));};
 // Synthetic credits only; no real payment provider.
 if(admin&&path.endsWith("/paid-decision")){
  if(o.dispute_status!=="open"||o.escalated!==1||!["refund","damage","reject"].includes(b.kind)||!validText(b.reason,1200)||!Number.isSafeInteger(b.amount)||b.amount<0||b.amount>10000000)return json({error:"order_locked"},409);
  const basis=await sql("SELECT * FROM paid_dispute_basis WHERE order_id=?",o.id).first();
  if(!basis||b.expectedTotal!==basis.total)return json({error:"order_locked"},409);
  if(b.kind==="refund"&&(b.amount<=0||b.amount>basis.total)||b.kind==="damage"&&b.amount<=0||b.kind==="reject"&&b.amount!==0)return json({error:"invalid_refund_amount"},400);
  const fee=b.kind==="refund"?Math.round(b.amount*basis.fee/basis.total):0;
  await sql("INSERT INTO paid_dispute_decisions(dispute_id,order_id,actor,kind,original_total,original_fee,amount,fee_credit,helper_due,reason,created) VALUES(?,?,?,?,?,?,?,?,?,?,?)",o.dispute_id,o.id,user.id,b.kind,basis.total,basis.fee,b.amount,fee,b.amount-fee,b.reason.trim(),now).run();
  tell(o.customer);tell(o.provider);return json({ok:true});
 }
 if(admin&&path.endsWith("/paid-collect")){
  const result=await sql("INSERT INTO paid_dispute_collections(dispute_id,actor,helper_cents,fee_cents,created) SELECT d.dispute_id,?,MIN(d.debt,MAX(0,COALESCE((SELECT SUM(w.cents) FROM test_wallet_entries w WHERE w.account=o.provider),0))),d.fee_pending,? FROM paid_dispute_status d JOIN orders o ON o.id=d.order_id WHERE d.order_id=? AND d.debt+d.fee_pending>0 AND d.fee_pending+MIN(d.debt,MAX(0,COALESCE((SELECT SUM(w.cents) FROM test_wallet_entries w WHERE w.account=o.provider),0)))>0",user.id,now,o.id).run();
  if(!result.meta.changes)return json({error:"test_wallet_insufficient"},409);
  tell(o.customer);tell(o.provider);return json({ok:true});
 }
 if(!admin&&path.endsWith("/open")){
  if(!reasons.includes(b.reason)||!requests.includes(b.requested)||!validText(b.description,1200))return json({},400);
  const limit=o.refundable_cents||0;
  const requestedRefund=b.requested==="full_refund"?limit:b.requested==="partial_refund"?b.requestedRefundCents:null;
  if(b.requested==="partial_refund"&&(!Number.isSafeInteger(requestedRefund)||requestedRefund<=0||requestedRefund>=limit)||b.requested==="full_refund"&&limit<=0||!["full_refund","partial_refund"].includes(b.requested)&&b.requestedRefundCents!=null)return json({error:"invalid_refund_amount"},400);
  const result=await sql("INSERT INTO order_disputes(order_id,opened_by,reason,description,requested,created,requested_refund_cents,escalated) VALUES(?,?,?,?,?,?,?,0) ON CONFLICT(order_id) DO NOTHING",o.id,user.id,b.reason,b.description.trim(),b.requested,now,requestedRefund).run();
  if(!result.meta.changes)return json({error:"order_locked"},409);
  tell(user.id===o.customer?o.provider:o.customer);
  return json({},201);
 }
 if(o.dispute_status!=="open"||(admin?o.escalated!==1:o.escalated!==0))return json({error:"order_locked"},409);
 if(!admin){
  const last=await sql("SELECT * FROM dispute_negotiation_offers WHERE dispute_id=? ORDER BY round DESC LIMIT 1",o.dispute_id).first();
  if(!last||b.offerId!==last.id)return json({error:"order_locked"},409);
  if(path.endsWith("/offer")){
   if(last.status!=="rejected"||last.decided_by!==user.id||last.round>=3||!validText(b.note,1200))return json({error:"order_locked"},409);
   const amount=b.refundCents,limit=o.refundable_cents||0;
   if(amount!==null&&(!Number.isSafeInteger(amount)||amount<0||amount>limit||limit<=0))return json({error:"invalid_refund_amount"},400);
   await sql("INSERT INTO dispute_negotiation_offers(dispute_id,round,proposer,refund_cents,total,note,created) VALUES(?,?,?,?,?,?,?)",o.dispute_id,last.round+1,user.id,amount,limit,b.note.trim(),now).run();
  }else{
   if(!["accepted","rejected"].includes(b.decision)||last.status!=="pending"||last.proposer===user.id)return json({error:"order_locked"},409);
   const result=await sql("UPDATE dispute_negotiation_offers SET status=?,decided_by=?,decided_at=? WHERE id=? AND status='pending'",b.decision,user.id,now,last.id).run();
   if(!result.meta.changes)return json({error:"order_locked"},409);
   if(last.round===3&&b.decision==="rejected")for(const a of (await sql("SELECT id FROM accounts WHERE owner=1").all()).results)tell(a.id);
  }
  tell(user.id===o.customer?o.provider:o.customer);
  return json({ok:true});
 }
 if(path.endsWith("/reply")){
  if(!validText(b.text,2000,1))return json({},400);
  const result=await sql("INSERT INTO order_messages(order_id,sender,kind,body,created,dispute_admin) SELECT order_id,?,'text',?,?,1 FROM order_disputes WHERE id=? AND status='open'",user.id,b.text.trim(),now,o.dispute_id).run();
  if(!result.meta.changes)return json({error:"order_locked"},409);
 }else{
  if(!validText(b.reason,1200))return json({},400);
  if(b.refundCents===null||(b.refundCents===undefined&&b.refundPercent===null)){
   const result=await sql("UPDATE order_disputes SET status='resolved',resolved_by=?,resolved_at=?,resolution=? WHERE id=? AND status='open'",user.id,now,b.reason.trim(),o.dispute_id).run();
   if(!result.meta.changes)return json({error:"order_locked"},409);
  }else{
   if(b.refundCents===undefined&&(!Number.isInteger(b.refundPercent)||b.refundPercent<0||b.refundPercent>100))return json({},400);
   const method=o.wallet_total?"wallet":"card",total=o.wallet_total||o.card_total;
   if(!Number.isSafeInteger(total)||total<=0||total!==b.expectedTotal)return json({error:"order_locked"},409);
   const refund=b.refundCents===undefined?Math.round(total*b.refundPercent/100):b.refundCents;
   if(!Number.isSafeInteger(refund)||refund<0||refund>total)return json({error:"invalid_refund_amount"},400);
   const fee=Math.round((total-refund)*Math.min(o.fee,total)/total),helper=total-refund-fee;
   await sql("INSERT INTO dispute_settlements(dispute_id,order_id,actor,method,total,refund,helper,fee,reason,created) VALUES(?,?,?,?,?,?,?,?,?,?)",o.dispute_id,o.id,user.id,method,total,refund,helper,fee,b.reason.trim(),now).run();
  }
 }
 tell(o.customer);tell(o.provider);return json({ok:true});
}
