import {insuranceDemoForContract} from "./insurance-demo.mjs";
// RUN-024 pilot foundation. These documents record simulated terms, not real contracts.
export const CONTRACT_TEMPLATE_VERSION="pilot-order-2026-12-01.1";
const fields=["id","revision","customer","provider","category","city","start","end","labour","reimbursement","fee","percent","model","specialty","task_description"];
const pick=o=>Object.fromEntries(fields.map(k=>[k,o[k]??null]));
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,"0")).join("");
const material=o=>JSON.stringify({template:CONTRACT_TEMPLATE_VERSION,order:pick(o)});
const language=["fi","en","ru"];
export const orderTerms={
 fi:["Tämä on suljetun testin asiakirja. Se ei velvoita tekemään todellista työtä tai maksamaan oikeaa rahaa.","Auttaja ja tilaaja hyväksyvät saman tilauksen kuvauksen, ajan ja testihinnan. Muutos edellyttää uutta hyväksyntää.","Tilaaja ilmoittaa tehtävän ja turvallisen pääsyn. Auttaja ilmoittaa esteistä ja suorittaa vain sallitut tehtävät.","Apukaveri välittää tilauksen ja ylläpitää testipalvelua. Ilmoita ongelmasta tilauksen kautta. Vakuutusturvaa ei ole vahvistettu."],
 en:["This document is for the closed pilot. It does not create an actual obligation to work or pay real money.","The helper and customer accept the same task description, time and test price. Changes require new acceptance.","The customer describes the task and safe access. The helper reports obstacles and performs only permitted tasks.","Apukaveri facilitates the booking and operates the test service. Report problems through the order. Insurance coverage has not been confirmed."],
 ru:["Это документ закрытого тестирования. Он не создаёт обязанности выполнять реальные работы или платить настоящие деньги.","Исполнитель и заказчик принимают одинаковое описание задачи, время и тестовую цену. Изменения требуют нового согласия.","Заказчик описывает задачу и безопасный доступ. Исполнитель сообщает о препятствиях и выполняет только допустимые задачи.","Apukaveri организует оформление заявки и работу тестового сервиса. О проблемах сообщайте через заказ. Страховое покрытие не подтверждено."]
};
export const orderSafety={
 fi:{animal:"Sovi eläimen turvallisesta käsittelystä, välineistä ja erityisistä tarpeista. Älä tee eläinlääkinnällisiä toimenpiteitä.",home:"Sovi pääsystä, avainten käsittelystä ja tehtävän rajauksesta. Älä käytä asiakkaan omaisuutta ilman lupaa.",restricted:"Tämä asiakirja ei anna lupaa säänneltyyn toimintaan. Tarkista erikseen pätevyys ja sallitut tehtävät.",free:"Maksuton testiapu: ei työkorvausta, kulukorvausta tai palvelumaksua."},
 en:{animal:"Agree on safe animal handling, equipment and special needs. Do not perform veterinary procedures.",home:"Agree on access, handling of keys and task scope. Do not use the customer's property without permission.",restricted:"This document is not a licence for regulated work. Qualifications and permitted activities need separate review.",free:"Free test assistance: no labour payment, expense reimbursement or service fee."},
 ru:{animal:"Согласуйте безопасное обращение с животным, принадлежности и особые потребности. Не выполняйте ветеринарные процедуры.",home:"Согласуйте доступ, обращение с ключами и границы работы. Не используйте имущество заказчика без разрешения.",restricted:"Этот документ не является разрешением на регулируемую деятельность. Квалификация и допустимые работы проверяются отдельно.",free:"Бесплатная тестовая помощь: без оплаты труда, возмещения расходов и комиссии."}
};
function snapshot(o){
 const group=[3,4].includes(o.category)?"animal":[1,2,7,8,21].includes(o.category)?"restricted":[9,10,11,14,18].includes(o.category)?"home":null;
 return {template_version:CONTRACT_TEMPLATE_VERSION,pilot:true,order:pick(o),category_labels:{fi:o.cat_fi,en:o.cat_en,ru:o.cat_ru},parties:{customer:{id:o.customer,alias:o.customer_alias},provider:{id:o.provider,alias:o.provider_alias}},terms:Object.fromEntries(language.map(k=>[k,[...orderTerms[k],...(group?[orderSafety[k][group]]:[]),...(o.labour===0&&o.reimbursement===0&&o.fee===0?[orderSafety[k].free]:[])]]))};
}
const orderSelect="SELECT o.*,c.fi cat_fi,c.en cat_en,c.ru cat_ru,COALESCE(cp.alias,'#'||o.customer) customer_alias,COALESCE(hp.alias,'#'||o.provider) provider_alias,EXISTS(SELECT 1 FROM events e WHERE e.order_id=o.id AND e.kind='completion_confirmed') completed,EXISTS(SELECT 1 FROM confirmations c WHERE c.order_id=o.id) has_confirmation,EXISTS(SELECT 1 FROM order_disputes d WHERE d.order_id=o.id AND d.status='open') disputed FROM orders o JOIN categories c ON c.id=o.category LEFT JOIN profiles cp ON cp.user=o.customer LEFT JOIN profiles hp ON hp.user=o.provider";
const match=fields.map(k=>"o."+k+" IS ?").join(" AND ");
const guard=match+" AND o.cancelled=0 AND o.deleted_at IS NULL AND o.start>? AND NOT EXISTS(SELECT 1 FROM confirmations c WHERE c.order_id=o.id) AND NOT EXISTS(SELECT 1 FROM events e WHERE e.order_id=o.id AND e.kind='completion_confirmed') AND NOT EXISTS(SELECT 1 FROM order_disputes d WHERE d.order_id=o.id AND d.status='open')";
const params=(o,now)=>[...fields.map(k=>o[k]??null),now];
const acceptable=(o,now)=>!o.cancelled&&o.deleted_at==null&&!o.completed&&!o.has_confirmation&&!o.disputed&&o.start>now;
function publicVersion(row,acceptances){
 return {id:row.id,hash:row.document_hash,created:row.created,snapshot:JSON.parse(row.snapshot),acceptances:acceptances.filter(a=>a.contract_id===row.id).map(({actor,role,language,accepted_at})=>({actor,role,language,accepted_at}))};
}
export async function contractsApi({path,post,b,user,sql,json,now,env,url}){
 const admin=path==="/api/admin/contracts",insuranceAction=path==="/api/contracts/insurance";
 if(!admin&&!insuranceAction&&path!=="/api/contracts")return;
 if(insuranceAction&&!post)return json({},405);
 if(!env.invitationPilot||admin&&(!user.owner||post)||!admin&&(user.owner||!["customer","helper"].includes(user.pilot_role)))return json({},403);
 if(!await sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='order_contract_versions'").first())return json({error:"contracts_migration_required"},503);
 const id=post?b.id:url.searchParams.has("id")?Number(url.searchParams.get("id")):null;
 if(id===null&&!post){
  const before=Number(url.searchParams.get("before")||Number.MAX_SAFE_INTEGER);
  if(!Number.isSafeInteger(before)||before<=0)return json({},400);
  const items=(await sql(orderSelect+" WHERE o.provider IS NOT NULL AND o.id<? AND (?=1 OR o.customer=? OR o.provider=?) AND (o.deleted_at IS NULL OR EXISTS(SELECT 1 FROM order_contract_versions v WHERE v.order_id=o.id)) ORDER BY o.id DESC LIMIT 21",before,admin?1:0,user.id,user.id).all()).results;
  const rows=[];
  for(const o of items.slice(0,20)){
   const key=await hash(material(o));
   const v=await sql("SELECT v.id,(SELECT COUNT(*) FROM order_contract_acceptances a WHERE a.contract_id=v.id) accepted FROM order_contract_versions v WHERE v.order_id=? AND v.material_key=?",o.id,key).first();
   rows.push({id:o.id,category:{fi:o.cat_fi,en:o.cat_en,ru:o.cat_ru},start:o.start,total:o.labour+o.reimbursement+o.fee,cancelled:!!o.cancelled,completed:!!o.completed,disputed:!!o.disputed,accepted:v?.accepted??0});
  }
  return json({items:rows,next:items.length>20?rows.at(-1).id:null});
 }
 if(!Number.isSafeInteger(id)||id<=0)return json({},400);
 const o=await sql(orderSelect+" WHERE o.id=? AND o.provider IS NOT NULL AND (?=1 OR o.customer=? OR o.provider=?)",id,admin?1:0,user.id,user.id).first();
 if(!o||o.customer===o.provider)return json({},404);
 const materialKey=await hash(material(o));
 const stored=await sql("SELECT * FROM order_contract_versions WHERE order_id=? AND material_key=?",id,materialKey).first();
 const document=stored?JSON.parse(stored.snapshot):snapshot(o),docText=JSON.stringify(document),documentHash=stored?stored.document_hash:await hash(docText);
 const demoArgs={o,stored,sql,user,now,acceptable:acceptable(o,now),admin,env,guard,guardParams:params(o,now),b,post,json};
 if(insuranceAction)return insuranceDemoForContract(demoArgs);
 if(post){
  if(Object.keys(b).some(k=>!["id","hash","language","accepted"].includes(k))||b.accepted!==true||!language.includes(b.language)||typeof b.hash!=="string"||!/^[a-f0-9]{64}$/.test(b.hash))return json({error:"invalid_contract_acceptance"},400);
  if(b.hash!==documentHash||!acceptable(o,now))return json({error:"contract_changed"},409);
  const role=o.customer===user.id?"customer":"provider";
  const insert=sql("INSERT INTO order_contract_versions(order_id,customer,provider,order_revision,material_key,document_hash,template_version,snapshot,created) SELECT o.id,o.customer,o.provider,o.revision,?,?,?,?,? FROM orders o WHERE "+guard+" ON CONFLICT(order_id,material_key) DO NOTHING",materialKey,documentHash,CONTRACT_TEMPLATE_VERSION,docText,now,...params(o,now));
  const accept=sql("INSERT INTO order_contract_acceptances(contract_id,actor,role,language,document_hash,accepted_at) SELECT v.id,?,?,?,?,? FROM order_contract_versions v JOIN orders o ON o.id=v.order_id WHERE v.order_id=? AND v.material_key=? AND v.document_hash=? AND "+guard+" ON CONFLICT(contract_id,actor) DO NOTHING",user.id,role,b.language,documentHash,now,id,materialKey,documentHash,...params(o,now));
  await env.DB.batch([insert,accept]);
  const recorded=await sql("SELECT a.accepted_at FROM order_contract_acceptances a JOIN order_contract_versions v ON v.id=a.contract_id WHERE v.order_id=? AND v.material_key=? AND v.document_hash=? AND a.actor=?",id,materialKey,documentHash,user.id).first();
  return recorded?json({accepted_at:recorded.accepted_at,hash:documentHash}):json({error:"contract_changed"},409);
 }
 const versions=(await sql("SELECT * FROM order_contract_versions WHERE order_id=? AND (?=1 OR customer=? OR provider=?) ORDER BY id DESC",id,admin?1:0,user.id,user.id).all()).results;
 const acceptances=(await sql("SELECT a.* FROM order_contract_acceptances a JOIN order_contract_versions v ON v.id=a.contract_id WHERE v.order_id=? AND (?=1 OR v.customer=? OR v.provider=?) ORDER BY a.accepted_at",id,admin?1:0,user.id,user.id).all()).results;
 const current=stored?publicVersion(stored,acceptances):{id:null,hash:documentHash,created:null,snapshot:document,acceptances:[]};
 const insurance_demo=await insuranceDemoForContract(demoArgs);
 const history=[];for(const v of versions.filter(v=>v.id!==stored?.id)){const old=publicVersion(v,acceptances);old.insurance_demo=await insuranceDemoForContract({...demoArgs,o:old.snapshot.order,stored:v,acceptable:false,post:false,historical:true});history.push(old);}
 return json({order_id:id,current,insurance_demo,history,can_accept:!admin&&acceptable(o,now)&&!current.acceptances.some(a=>a.actor===user.id),status:o.cancelled?"cancelled":o.disputed?"disputed":o.completed?"completed":current.acceptances.length===2?"accepted":"pending"});
}
