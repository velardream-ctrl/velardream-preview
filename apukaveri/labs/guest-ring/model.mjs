// Offline contract only. No HTTP, production imports, database or device APIs.
// The adapter supplies verified server-side owner and pair records, never request fields.
export function lab({now, owner, secret, digest}) {
 const grants=new Map(), limits=new Map();
 function allow(key,max){
  const t=now(), hits=(limits.get(key)||[]).filter(x=>x>t-60000);
  if(hits.length>=max)return false;
  hits.push(t);limits.set(key,hits);return true;
 }
 function valid(g){
  const o=owner(g.owner);
  return !!o&&o.id===g.owner&&o.active===true&&o.isOwner===true&&o.enabled===true&&
   o.session===g.session&&o.until>now()&&o.synthetic===true&&o.customer===g.customer&&
   o.helper===g.helper&&o.pairRevision===g.revision&&g.until>now()&&!g.revoked;
 }
 async function issue(actor,role){
  if(!["customer","helper"].includes(role))return null;
  const o=owner(actor.id);
  if(!o||!actor.session||actor.session!==o.session||!o.customer||!o.helper||
    o.customer===o.helper||!o.pairRevision||!allow("issue:"+actor.id,3))return null;
  const g={owner:o.id,session:o.session,customer:o.customer,helper:o.helper,revision:o.pairRevision,
   role,until:Math.min(o.until,now()+300000),redeemUntil:now()+60000,used:false,revoked:false};
  const token=secret(), hash=await digest(token);
  if(!valid(g)||grants.has(hash))return null;
  for(const previous of grants.values())if(previous.owner===o.id)previous.revoked=true;
  grants.set(hash,g);
  return token;
 }
 async function redeem(token,bucket){
  if(!bucket||!allow("redeem:"+bucket,5)||typeof token!=="string"||token.length!==64)return null;
  const grantHash=await digest(token),guest=secret(),guestHash=await digest(guest);
  const g=grants.get(grantHash);
  // Synchronous model of the single conditional write in the SQLite contract.
  if(!g||g.used||g.redeemUntil<=now()||!valid(g))return null;
  g.used=true;g.guestHash=guestHash;return guest;
 }
 async function signal(guest){
  if(typeof guest!=="string"||guest.length!==64)return false;
  const h=await digest(guest);
  const g=[...grants.values()].find(x=>x.used&&x.guestHash===h);
  if(!g||!valid(g)||g.sent||!allow("ring:"+g.owner,2))return false;
  g.sent=true;g.stopAt=Math.min(now()+7632,g.until);
  return true;
 }
 function revoke(actor){
  for(const g of grants.values())if(g.owner===actor.id&&g.session===actor.session)g.revoked=true;
 }
 // Only the owner on the opposite test role can observe this projection.
 function take(actor){
  for(const g of grants.values()){
   if(g.owner!==actor.id||g.session!==actor.session||!valid(g)||!g.sent||g.taken||
      now()>=g.stopAt||actor.role!==(g.role==="customer"?"helper":"customer"))continue;
   g.taken=true;
   return {kind:"diagnostic",durationMs:g.stopAt-now()};
  }
  return null;
 }
 return {issue,redeem,signal,revoke,take};
}
