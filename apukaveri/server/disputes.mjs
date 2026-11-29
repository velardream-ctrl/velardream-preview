import {notifyUser} from "./pilot-push.mjs";
const reasons=["not_done","quality","no_show","payment","conditions","conduct","other"];
const requests=["full_refund","partial_refund","payment","other"];
const validText=(text,max,min=3)=>typeof text==="string"&&text.trim().length>=min&&text.trim().length<=max;
export async function disputeApi({path,post,b,user,sql,json,now,env,url}){
 if(!["/api/chat/dispute/open","/api/admin/disputes/reply","/api/admin/disputes/resolve"].includes(path)||!post)return;
 if(!Number.isSafeInteger(b.id)||b.id<=0)return json({},400);
 const admin=path.startsWith("/api/admin/");
 if(admin&&!user.owner)return json({},403);
 const o=await sql("SELECT o.*,(SELECT refundable_cents FROM dispute_refund_basis WHERE order_id=o.id) refundable_cents,d.id dispute_id,d.status dispute_status,(SELECT -cents FROM test_wallet_entries WHERE ref='payment-'||o.id AND account=o.customer AND kind='payment') wallet_total,(SELECT cents FROM test_card_payments WHERE order_id=o.id AND status='reserved') card_total FROM orders o LEFT JOIN order_disputes d ON d.order_id=o.id WHERE o.id=? AND o.provider IS NOT NULL AND o.deleted_at IS NULL AND (?=1 OR o.customer=? OR o.provider=?)",b.id,admin?1:0,user.id,user.id).first();
 if(!o)return json({},404);
 const tell=id=>{if(env.queuePush)env.queuePush(notifyUser(sql,id,url.origin));};
 if(!admin){
  if(!reasons.includes(b.reason)||!requests.includes(b.requested)||!validText(b.description,1500))return json({},400);
  const limit=o.refundable_cents||0;
  const requestedRefund=b.requested==="full_refund"?limit:b.requested==="partial_refund"?b.requestedRefundCents:null;
  if(b.requested==="partial_refund"&&(!Number.isSafeInteger(requestedRefund)||requestedRefund<=0||requestedRefund>=limit)||b.requested==="full_refund"&&limit<=0||!["full_refund","partial_refund"].includes(b.requested)&&b.requestedRefundCents!=null)return json({error:"invalid_refund_amount"},400);
  const result=await sql("INSERT INTO order_disputes(order_id,opened_by,reason,description,requested,created,requested_refund_cents) VALUES(?,?,?,?,?,?,?) ON CONFLICT(order_id) DO NOTHING",o.id,user.id,b.reason,b.description.trim(),b.requested,now,requestedRefund).run();
  if(!result.meta.changes)return json({error:"order_locked"},409);
  tell(user.id===o.customer?o.provider:o.customer);
  for(const a of (await sql("SELECT id FROM accounts WHERE owner=1").all()).results)tell(a.id);
  return json({},201);
 }
 if(o.dispute_status!=="open")return json({error:"order_locked"},409);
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
