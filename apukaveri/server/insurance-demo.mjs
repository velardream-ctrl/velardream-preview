// Closed-pilot insurance exercise. No insurer, no real cover, no external payments.
const version="demo-insurance-2026-12-01.1";
const languages=["fi","en","ru"];
export const demoInsuranceTerms={
 fi:["HARJOITUS – ei vakuutus. Tämä asiakirja ei anna vakuutusturvaa eikä oikeutta korvaukseen.","Kuvitteellinen vakuutusmaksu on 3 % työn hinnasta, vähintään 0,50 euroa. Kuvitteellinen korvausraja 1 000 euroa ja omavastuu 50 euroa.","Molemmat osapuolet hyväksyvät tämän version. Tilaaja vahvistaa simuloidun maksun. Mitään rahaa ei veloiteta. Asiakirja on voimassa vain tämän tilausversion harjoituksessa.","Älä tee oikeaa työtä tai ilmoita todellista vahinkoa tämän harjoituksen perusteella."],
 en:["EXERCISE – not insurance. This document gives no insurance coverage or right to compensation.","The fictional premium is 3% of labour, at least EUR 0.50. Fictional limit EUR 1,000 and deductible EUR 50.","Both parties accept this version. The customer confirms a simulated payment. No money is charged. The document applies only to this order revision exercise.","Do not perform actual work or report a real loss based on this exercise."],
 ru:["УЧЕБНЫЙ ДОКУМЕНТ — не страховой полис. Не предоставляет страхового покрытия или права на компенсацию.","Условный взнос — 3% стоимости работы, минимум 0,50 евро. Учебный лимит — 1 000 евро, франшиза — 50 евро.","Обе стороны принимают эту редакцию. Заказчик подтверждает имитацию оплаты. Деньги не списываются. Документ относится только к данной редакции заказа.","Не выполняйте реальные услуги и не заявляйте реальный ущерб на основании этого упражнения."]
};
const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,"0")).join("");
const settings=sql=>sql("SELECT enabled,version FROM insurance_demo_settings WHERE id=1").first();
const ready=sql=>sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='insurance_demo_settings'").first();
const flags={simulation:true,coverage_confirmed:false,real_charge_cents:0,real_policy_id:null,wallet_debit_cents:0};
export async function insuranceDemoAdmin({path,post,b,user,env,sql,json}){
 if(path!=="/api/admin/insurance/demo")return;
 if(!env.invitationPilot||env.MODE!=="synthetic"||user.owner!==1)return json({},403);
 if(!await ready(sql))return json({error:"demo_migration_required"},503);
 if(post){
  if(Object.keys(b).some(k=>!["enabled","version"].includes(k))||typeof b.enabled!=="boolean"||!Number.isSafeInteger(b.version)||b.version<1)return json({},400);
  const r=await sql("UPDATE insurance_demo_settings SET enabled=?,version=version+1 WHERE id=1 AND version=?",Number(b.enabled),b.version).run();
  if(!r.meta.changes)return json({error:"demo_settings_changed"},409);
 }
 const cfg=await settings(sql);
 const count=await sql("SELECT COUNT(*) n FROM insurance_demo_payments").first();
 return json({...flags,enabled:!!cfg.enabled,version:cfg.version,issued_count:count.n});
}
export async function insuranceDemoForContract({o,stored,sql,user,now,acceptable,admin,env,guard,guardParams,b,post,json,historical=false}){
 if(!env.invitationPilot||env.MODE!=="synthetic"||!await ready(sql))return post?json({error:"demo_unavailable"},503):null;
 if(!stored)return post?json({error:"contract_consent_required"},409):null;
 const contractId=stored.id;
 const cfg=await settings(sql);
 const p=await sql("SELECT * FROM insurance_demo_policies WHERE contract_id=?",contractId).first();
 const contractAccepted=await sql("SELECT COUNT(*) n FROM order_contract_acceptances WHERE contract_id=?",contractId).first();
 if(!p&&(historical||!cfg.enabled||contractAccepted.n!==2||o.category===13||o.labour+o.reimbursement<=0))return post?json({error:"demo_unavailable"},409):null;
 const snapshot=p?JSON.parse(p.snapshot):{terms_version:version,contract_hash:stored.document_hash,contract_id:contractId,order_id:o.id,order_revision:o.revision,customer:o.customer,provider:o.provider,premium_cents:Math.max(50,Math.round(o.labour*300/10000)),limit_cents:100000,deductible_cents:5000,terms:demoInsuranceTerms,simulation:true};
 const hash=p?.document_hash??await digest(JSON.stringify(snapshot));
 const readConsents=()=>sql("SELECT actor,language,accepted_at FROM insurance_demo_consents WHERE contract_id=? ORDER BY accepted_at",contractId).all();
 let consents=(await readConsents()).results,payment=await sql("SELECT cents,paid_at FROM insurance_demo_payments WHERE contract_id=?",contractId).first();
 const eligible=cfg.enabled&&acceptable&&!admin&&contractAccepted.n===2;
 if(post){
  if(!eligible)return json({error:"demo_unavailable"},409);
  if(!["accept","pay"].includes(b.action)||b.hash!==hash||Object.keys(b).some(k=>!["id","action","hash","language","accepted"].includes(k))||b.accepted!==true||!languages.includes(b.language))return json({},400);
  // Current order revision and settings are checked in the same SQL transaction as the write.
  const allowed="EXISTS(SELECT 1 FROM orders o WHERE "+guard+") AND EXISTS(SELECT 1 FROM insurance_demo_settings WHERE id=1 AND enabled=1) AND (SELECT COUNT(*) FROM order_contract_acceptances WHERE contract_id=?)=2";
  const values=[...guardParams,contractId];
  if(b.action==="accept"){
   const insert=sql("INSERT INTO insurance_demo_policies(contract_id,terms_version,document_hash,snapshot,premium_cents,limit_cents,deductible_cents,created) SELECT ?,?,?,?,?,?,?,? WHERE "+allowed+" ON CONFLICT(contract_id) DO NOTHING",contractId,snapshot.terms_version,hash,JSON.stringify(snapshot),snapshot.premium_cents,snapshot.limit_cents,snapshot.deductible_cents,now,...values);
   const accept=sql("INSERT INTO insurance_demo_consents(contract_id,actor,language,accepted_at) SELECT ?,?,?,? WHERE "+allowed+" AND EXISTS(SELECT 1 FROM insurance_demo_policies WHERE contract_id=? AND document_hash=?) ON CONFLICT(contract_id,actor) DO NOTHING",contractId,user.id,b.language,now,...values,contractId,hash);
   await env.DB.batch([insert,accept]);
   consents=(await readConsents()).results;
   if(!consents.some(c=>c.actor===user.id))return json({error:"demo_changed"},409);
  }else{
   if(o.customer!==user.id||!p||consents.length!==2)return json({error:"demo_consent_required"},409);
   await sql("INSERT INTO insurance_demo_payments(contract_id,actor,cents,paid_at) SELECT ?,?,?,? WHERE "+allowed+" AND EXISTS(SELECT 1 FROM insurance_demo_policies WHERE contract_id=? AND document_hash=?) ON CONFLICT(contract_id) DO NOTHING",contractId,user.id,snapshot.premium_cents,now,...values,contractId,hash).run();
   payment=await sql("SELECT cents,paid_at FROM insurance_demo_payments WHERE contract_id=?",contractId).first();
   if(!payment)return json({error:"demo_changed"},409);
  }
  return json({...flags,ok:true});
 }
 return {...flags,hash,snapshot,consents,payment:payment??null,number:payment?"DEMO-INS-"+contractId:null,status:historical?"archived":o.cancelled?"cancelled":payment?"simulated_issued":consents.length===2?"awaiting_simulated_payment":"awaiting_consent",can_accept:eligible&&!payment&&!consents.some(c=>c.actor===user.id),can_pay:eligible&&!payment&&consents.length===2&&o.customer===user.id};
}
