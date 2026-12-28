import {LEGAL_COUNTRIES} from "../legal-countries.mjs";
import {registrationCopy,termsVersion,privacyVersion} from "../registration-terms.mjs";
import {orderTerms,orderSafety,CONTRACT_TEMPLATE_VERSION} from "./order-contracts.mjs";
import {demoInsuranceTerms} from "./insurance-demo.mjs";
const keys=["terms","privacy","order","insurance","cancellation","disputes","tester_terms","tester_benefit","order_animal","order_home","order_restricted","order_free","insurance_payment"],langs=["fi","en","ru"];
const validLogin=x=>typeof x==="string"&&/^[a-z0-9][a-z0-9._-]{2,39}$/.test(x);
const validName=x=>typeof x==="string"&&x===x.trim()&&x.length>=2&&x.length<=60&&!/[\u0000-\u001f]/.test(x);
const validPassword=x=>typeof x==="string"&&x.length>=16&&x.length<=128;
const randomToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,"0")).join("");
const validToken=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const active="a.account_state='active' AND a.verified=1 AND (a.owner=1 OR (a.staff_role='admin' AND a.pilot_role IS NULL AND c.enabled=1))";
// Resolve columns on the current connection without reading credentials or caching
// a migration decision across requests. Only a verified legacy DB may omit team ACLs.
export async function teamSchema(sql){
 try{
  await sql("SELECT c.account_id,c.enabled,p.admin_id,p.customer,p.helper,x.session_hash,x.admin_id,x.admin_session_hash FROM admin_team_credentials c,admin_test_pairs p,admin_test_sessions x LIMIT 0").first();
  return {ready:true};
 }catch(error){
  if(!/\bno such table: (?:main\.)?(?:admin_team_credentials|admin_test_pairs|admin_test_sessions)\b/i.test(String(error?.cause||error)))throw error;
  const {results}=await sql("SELECT name FROM sqlite_master WHERE name IN ('admin_team_credentials','admin_test_pairs','admin_test_sessions')").all();
  const names=new Set(results.map(row=>row.name));
  return {ready:false,partial:names.size>0,pairs:names.has("admin_test_pairs"),sessions:names.has("admin_test_sessions")};
 }
}
export const teamReady=async sql=>(await teamSchema(sql)).ready;
export const namedOwner=sql=>sql("SELECT 1 FROM admin_team_credentials c JOIN accounts a ON a.id=c.account_id WHERE a.owner=1").first();
export async function teamMember(sql,user){return !!user&&(user.owner===1||!!await sql("SELECT 1 FROM admin_team_credentials WHERE account_id=? AND enabled=1",user.id).first());}
async function issueSession({sql,digest,adminSecret,now,json},id,remember=false){
 const token=crypto.randomUUID(),ttl=(remember?30:1)*86400000;
 await sql("INSERT INTO tokens VALUES(?,?,?,?)",await digest(token+"."+adminSecret),id,"admin_session",now+ttl).run();
 return json({ok:true},200,{"Set-Cookie":"ak_admin_session="+token+"; HttpOnly; SameSite=Strict; Path=/; Secure; Max-Age="+ttl/1000});
}
export async function teamAuth(ctx){
 const {path,post,b,sql,json,env,adminEnabled,password,digest,now}=ctx;
 if(!["/api/admin/team-login","/api/admin/team-activate","/api/admin/team-recover"].includes(path))return;
 if(!env.invitationPilot||!adminEnabled||!(ctx.teamAvailable??await teamReady(sql)))return json({},503);
 if(!post)return json({},405);
 if(path.endsWith("team-recover")){
  if(!validLogin(b.login)||!validPassword(b.password)||!validToken(b.code)||!validToken(b.new_code)||b.code===b.new_code||typeof b.bootstrap!=="string"||b.bootstrap.length>128||b.password===ctx.adminSecret)return json({},400);
  const old=await digest(b.bootstrap),expected=await digest(ctx.adminSecret);
  let different=0;for(let i=0;i<expected.length;i++)different|=old.charCodeAt(i)^expected.charCodeAt(i);
  if(different)return json({},401);
  const codeHash=await digest(b.code),nextHash=await digest(b.new_code);
  const a=await sql("SELECT a.id FROM accounts a JOIN admin_team_credentials c ON c.account_id=a.id JOIN admin_owner_recovery r ON r.account_id=a.id WHERE a.owner=1 AND a.account_state='active' AND c.login=? AND c.enabled=1 AND r.code_hash=?",b.login,codeHash).first();
  if(!a)return json({},401);
  const hash=await password(b.password,crypto.randomUUID());
  const result=await env.DB.batch([
   sql("UPDATE admin_team_credentials SET password_hash=? WHERE account_id=? AND EXISTS(SELECT 1 FROM admin_owner_recovery WHERE account_id=? AND code_hash=?)",hash,a.id,a.id,codeHash),
   sql("DELETE FROM tokens WHERE user=? AND purpose='admin_session' AND EXISTS(SELECT 1 FROM admin_owner_recovery WHERE account_id=? AND code_hash=?)",a.id,a.id,codeHash),
   sql("INSERT INTO events(actor,kind,detail) SELECT ?,'admin_owner_recovered','password and recovery code rotated' WHERE EXISTS(SELECT 1 FROM admin_owner_recovery WHERE account_id=? AND code_hash=?)",a.id,a.id,codeHash),
   sql("UPDATE admin_owner_recovery SET code_hash=?,updated=? WHERE account_id=? AND code_hash=?",nextHash,now,a.id,codeHash)
  ]);
  if(!result[3].meta.changes)return json({},401);
  return json({ok:true});
 }
 if(path.endsWith("team-login")){
  if(!validLogin(b.login)||!validPassword(b.password))return json({},401);
  const a=await sql("SELECT a.id,c.password_hash FROM admin_team_credentials c JOIN accounts a ON a.id=c.account_id WHERE c.login=? AND c.enabled=1 AND "+active,b.login).first();
  const hash=await password(b.password,a?.password_hash.split(".")[0]||"invalid-team-account");
  if(!a||hash!==a.password_hash)return json({},401);
  return issueSession(ctx,a.id,b.remember===true);
 }
 if(!validToken(b.token)||!validPassword(b.password))return json({},400);
 const tokenHash=await digest(b.token);
 const resetTable=await sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='admin_team_resets'").first();
 if(resetTable){
  const reset=await sql("SELECT r.account_id FROM admin_team_resets r JOIN accounts a ON a.id=r.account_id JOIN admin_team_credentials c ON c.account_id=a.id WHERE r.token_hash=? AND r.used_at IS NULL AND r.revoked_at IS NULL AND r.expires>? AND a.owner=0 AND a.staff_role='admin' AND a.account_state='active' AND c.enabled=0",tokenHash,now).first();
  if(reset){
   const hash=await password(b.password,crypto.randomUUID());
   const guard="EXISTS(SELECT 1 FROM admin_team_resets WHERE account_id=? AND token_hash=? AND used_at IS NULL AND revoked_at IS NULL AND expires>?) AND EXISTS(SELECT 1 FROM accounts WHERE id=? AND owner=0 AND staff_role='admin' AND account_state='active')";
   const args=[reset.account_id,tokenHash,now,reset.account_id];
   const r=await env.DB.batch([
    sql("UPDATE admin_team_credentials SET password_hash=?,enabled=1 WHERE account_id=? AND enabled=0 AND "+guard,hash,reset.account_id,...args),
    sql("DELETE FROM tokens WHERE user=? AND purpose='admin_session' AND "+guard,reset.account_id,...args),
    sql("INSERT INTO events(actor,kind,detail) SELECT ?,'admin_team_reset_completed','personal password replaced' WHERE "+guard,reset.account_id,...args),
    sql("UPDATE admin_team_resets SET used_at=? WHERE account_id=? AND token_hash=? AND used_at IS NULL AND revoked_at IS NULL AND expires>? AND EXISTS(SELECT 1 FROM admin_team_credentials c JOIN accounts a ON a.id=c.account_id WHERE c.account_id=? AND c.enabled=1 AND a.owner=0 AND a.staff_role='admin' AND a.account_state='active')",now,reset.account_id,tokenHash,now,reset.account_id)
   ]);
   if(!r[0].meta.changes||!r[3].meta.changes)return json({},403);
   return issueSession(ctx,reset.account_id);
  }
 }
 const i=await sql("SELECT * FROM admin_team_invites WHERE token_hash=? AND used_at IS NULL AND revoked_at IS NULL AND expires>?",tokenHash,now).first();
 if(!i)return json({},403);
 const email="team-"+crypto.randomUUID()+"@example.invalid",hash=await password(b.password,crypto.randomUUID());
 try{
  await env.DB.batch([
   sql("INSERT INTO accounts(email,password,verified,owner,pilot_role,staff_role) SELECT ?,?,1,0,NULL,'admin' WHERE EXISTS(SELECT 1 FROM admin_team_invites WHERE token_hash=? AND used_at IS NULL AND revoked_at IS NULL AND expires>?)",email,"disabled-team-"+crypto.randomUUID(),tokenHash,now),
   sql("INSERT INTO profiles(user,alias) SELECT id,? FROM accounts WHERE email=?",i.display_name,email),
   sql("INSERT INTO admin_team_credentials(account_id,login,password_hash,display_name,created) SELECT id,?,?,?,? FROM accounts WHERE email=?",i.login,hash,i.display_name,now,email),
   sql("UPDATE admin_team_invites SET used_at=? WHERE token_hash=? AND used_at IS NULL AND revoked_at IS NULL AND expires>? AND EXISTS(SELECT 1 FROM accounts WHERE email=?)",now,tokenHash,now,email)
  ]);
 }catch{return json({},409);}
 const account=await sql("SELECT id FROM accounts WHERE email=?",email).first();
 if(!account)return json({},403);
 return issueSession(ctx,account.id);
}
const isTeamPath=path=>path.startsWith("/api/admin/team/")||path==="/api/admin/legal-drafts";
export async function teamApi(ctx){
 const {path,post,b,user,env,sql,json,now,password,digest,url}=ctx;
 if(!isTeamPath(path))return;
 if(!env.invitationPilot||!(ctx.teamAvailable??await teamReady(sql)))return json({},503);
 if(!await teamMember(sql,user))return json({},403);
 const owner=user.owner===1;
 if(path==="/api/admin/team/list"&&!post){
  const members=(await sql("SELECT a.id,CASE WHEN a.owner=1 THEN 'owner' ELSE 'admin' END role,COALESCE(c.display_name,p.alias,'Owner') display_name,c.login,COALESCE(c.enabled,1) enabled FROM accounts a LEFT JOIN admin_team_credentials c ON c.account_id=a.id LEFT JOIN profiles p ON p.user=a.id WHERE a.owner=1 OR c.account_id IS NOT NULL ORDER BY a.owner DESC,a.id").all()).results;
  const invites=owner?(await sql("SELECT login,display_name,expires,used_at,revoked_at FROM admin_team_invites ORDER BY created DESC LIMIT 50").all()).results:[];
  const test_pair=await sql("SELECT customer,helper FROM admin_test_pairs WHERE admin_id=?",user.id).first();
  return json({members,invites,self:user.id,named_owner:!!await namedOwner(sql),recovery_configured:owner?!!await sql("SELECT 1 FROM admin_owner_recovery WHERE account_id=?",user.id).first():false,test_pair:test_pair??null,test_terms:{termsVersion,privacyVersion,registrationCopy}});
 }
 if(path==="/api/admin/team/owner"&&post){
  if(!owner)return json({},403);
  if(await namedOwner(sql))return json({error:"owner_already_named"},409);
  if(!validLogin(b.login)||!validName(b.display_name)||!validPassword(b.password)||b.password===ctx.adminSecret||b.confirm!==true||!validToken(b.recovery_code)||b.recovery_saved!==true)return json({error:"recovery_code_required"},400);
  const hash=await password(b.password,crypto.randomUUID()),token=crypto.randomUUID(),ttl=86400000;
  try{await env.DB.batch([
   sql("INSERT INTO admin_team_credentials(account_id,login,password_hash,display_name,created) VALUES(?,?,?,?,?)",user.id,b.login,hash,b.display_name,now),
   sql("INSERT INTO admin_owner_recovery(account_id,code_hash,updated) VALUES(?,?,?)",user.id,await digest(b.recovery_code),now),
   sql("DELETE FROM tokens WHERE user=? AND purpose='admin_session'",user.id),
   sql("INSERT INTO tokens VALUES(?,?,?,?)",await digest(token+"."+ctx.adminSecret),user.id,"admin_session",now+ttl),
   sql("INSERT INTO events(actor,kind,detail) VALUES(?,'admin_team_owner_setup','named owner activated; previous owner sessions revoked')",user.id)
  ]);}catch{return json({},409);}
  return json({ok:true},200,{"Set-Cookie":"ak_admin_session="+token+"; HttpOnly; SameSite=Strict; Path=/; Secure; Max-Age=86400"});
 }
 if(path==="/api/admin/team/recovery"&&post){
  if(!owner||!validPassword(b.password)||!validToken(b.recovery_code)||b.recovery_saved!==true)return json({},403);
  const a=await sql("SELECT password_hash FROM admin_team_credentials WHERE account_id=? AND enabled=1",user.id).first();
  if(!a||await password(b.password,a.password_hash.split(".")[0])!==a.password_hash)return json({},401);
  await env.DB.batch([
   sql("INSERT INTO admin_owner_recovery(account_id,code_hash,updated) VALUES(?,?,?) ON CONFLICT(account_id) DO UPDATE SET code_hash=excluded.code_hash,updated=excluded.updated",user.id,await digest(b.recovery_code),now),
   sql("INSERT INTO events(actor,kind,detail) VALUES(?,'admin_owner_recovery_setup','offline recovery credential rotated')",user.id)
  ]);return json({ok:true});
 }
 if(path==="/api/admin/team/invite"&&post){
  if(!owner)return json({},403);
  if(!await namedOwner(sql))return json({error:"name_owner_first"},409);
  if(!validLogin(b.login)||!validName(b.display_name))return json({},400);
  const token=randomToken(),hash=await digest(token);
  if(await sql("SELECT 1 FROM admin_team_credentials WHERE login=?",b.login).first())return json({},409);
  const r=await sql("INSERT INTO admin_team_invites(token_hash,login,display_name,created_by,created,expires) VALUES(?,?,?,?,?,?) ON CONFLICT(login) DO UPDATE SET token_hash=excluded.token_hash,display_name=excluded.display_name,created_by=excluded.created_by,created=excluded.created,expires=excluded.expires,revoked_at=NULL WHERE used_at IS NULL AND (revoked_at IS NOT NULL OR expires<=?)",hash,b.login,b.display_name,user.id,now,now+86400000,now).run();
  if(!r.meta.changes)return json({},409);
  await sql("INSERT INTO events(actor,kind,detail) VALUES(?,'admin_team_invite',?)",user.id,b.login).run();
  return json({token,expires:now+86400000},201);
 }
 if(path==="/api/admin/team/reset"&&post){
  if(!owner)return json({},403);
  if(!validLogin(b.login)||!validPassword(b.password)||b.confirm!==true)return json({},400);
  if(!await sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='admin_team_resets'").first())return json({},503);
  const own=await sql("SELECT password_hash FROM admin_team_credentials WHERE account_id=? AND enabled=1",user.id).first();
  if(!own||await password(b.password,own.password_hash.split(".")[0])!==own.password_hash)return json({},401);
  const a=await sql("SELECT a.id FROM accounts a JOIN admin_team_credentials c ON c.account_id=a.id WHERE c.login=? AND a.owner=0 AND a.staff_role='admin' AND a.account_state='active'",b.login).first();
  if(!a)return json({},404);
  const token=randomToken(),hash=await digest(token),expires=now+3600000;
  await env.DB.batch([
   sql("UPDATE admin_team_credentials SET enabled=0 WHERE account_id=? AND EXISTS(SELECT 1 FROM accounts WHERE id=? AND owner=0 AND staff_role='admin')",a.id,a.id),
   sql("DELETE FROM tokens WHERE user=? AND purpose='admin_session'",a.id),
   sql("INSERT INTO admin_team_resets(account_id,token_hash,created_by,created,expires) VALUES(?,?,?,?,?) ON CONFLICT(account_id) DO UPDATE SET token_hash=excluded.token_hash,created_by=excluded.created_by,created=excluded.created,expires=excluded.expires,used_at=NULL,revoked_at=NULL",a.id,hash,user.id,now,expires),
   sql("INSERT INTO events(actor,kind,detail) VALUES(?,'admin_team_reset_requested',?)",user.id,b.login)
  ]);
  return json({token,expires},201);
 }
 if(path==="/api/admin/team/revoke"&&post){
  if(!owner||!validLogin(b.login))return json({},403);
  const resetTable=await sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='admin_team_resets'").first();
  await env.DB.batch([
   ...(resetTable?[sql("UPDATE admin_team_resets SET revoked_at=? WHERE used_at IS NULL AND revoked_at IS NULL AND account_id IN(SELECT c.account_id FROM admin_team_credentials c JOIN accounts a ON a.id=c.account_id WHERE c.login=? AND a.owner=0)",now,b.login)]:[]),
   sql("UPDATE admin_team_invites SET revoked_at=? WHERE login=? AND used_at IS NULL AND revoked_at IS NULL",now,b.login),
   sql("UPDATE admin_team_credentials SET enabled=0 WHERE login=? AND account_id IN(SELECT id FROM accounts WHERE owner=0)",b.login),
   sql("DELETE FROM tokens WHERE purpose='admin_session' AND user IN(SELECT c.account_id FROM admin_team_credentials c JOIN accounts a ON a.id=c.account_id WHERE c.login=? AND a.owner=0)",b.login),
   sql("INSERT INTO events(actor,kind,detail) VALUES(?,'admin_team_revoke',?)",user.id,b.login)
  ]);return json({ok:true});
 }
 if(path==="/api/admin/team/test-role"&&post){
  if(!["customer","helper"].includes(b.role)||Object.keys(b).some(k=>!["role","language","acceptTerms","ackPrivacy","termsVersion","privacyVersion"].includes(k)))return json({},400);
  const credential=await sql("SELECT display_name FROM admin_team_credentials WHERE account_id=? AND enabled=1",user.id).first();
  if(!credential)return json({error:"personal_login_required"},409);
  let pair=await sql("SELECT customer,helper FROM admin_test_pairs WHERE admin_id=?",user.id).first();
  if(!pair){
   if(b.acceptTerms!==true||b.ackPrivacy!==true||b.termsVersion!==termsVersion||b.privacyVersion!==privacyVersion||!langs.includes(b.language))return json({error:"test_terms_required",termsVersion,privacyVersion,registrationCopy},409);
   const id=crypto.randomUUID().replaceAll("-",""),customer="demo-tc"+id.slice(0,20)+"@example.invalid",helper="demo-w"+id.slice(0,20)+"@example.invalid";
   try{await env.DB.batch([
    sql("INSERT INTO accounts(email,password,verified,owner,pilot_role) VALUES(?,?,1,0,'customer')",customer,"disabled-team-test-"+crypto.randomUUID()),
    sql("INSERT INTO accounts(email,password,verified,owner,pilot_role) VALUES(?,?,1,0,'helper')",helper,"disabled-workspace-"+crypto.randomUUID()),
    sql("INSERT INTO profiles(user,alias,available) SELECT id,?,0 FROM accounts WHERE email=?",credential.display_name.slice(0,30)+" · QA",customer),
    sql("INSERT INTO profiles(user,alias,available) SELECT id,?,0 FROM accounts WHERE email=?",credential.display_name.slice(0,30)+" · QA",helper),
    sql("INSERT INTO registration_terms(account_id,terms_version,privacy_version,language) SELECT id,?,?,? FROM accounts WHERE email IN (?,?)",termsVersion,privacyVersion,b.language,customer,helper),
    sql("INSERT INTO pilot_workspace_origins(primary_account,workspace) SELECT c.id,h.id FROM accounts c JOIN accounts h ON h.email=? WHERE c.email=?",helper,customer),
    sql("INSERT INTO admin_test_pairs(admin_id,customer,helper,created) SELECT ?,c.id,h.id,? FROM accounts c JOIN accounts h ON h.email=? WHERE c.email=?",user.id,now,helper,customer),
    sql("INSERT INTO test_wallet_entries(account,kind,cents,ref) SELECT id,'topup',20000,'early-access-starter-'||id FROM accounts WHERE email=?",customer),
    sql("INSERT INTO events(actor,kind,detail) VALUES(?,'admin_test_pair_created','dedicated synthetic role pair')",user.id)
   ]);}catch{/* concurrent first launch may have created the same pair */}
   pair=await sql("SELECT customer,helper FROM admin_test_pairs WHERE admin_id=?",user.id).first();
   if(!pair)return json({error:"test_pair_unavailable"},409);
  }
  const account=pair[b.role],token=crypto.randomUUID(),hash=await digest(token),ttl=1800000;
  // No password or bearer token in URL. The short user cookie is tied to the current admin session.
  const allowed="EXISTS(SELECT 1 FROM tokens t JOIN accounts a ON a.id=t.user JOIN admin_team_credentials c ON c.account_id=a.id WHERE t.hash=? AND t.user=? AND t.purpose='admin_session' AND t.expires>? AND a.account_state='active' AND c.enabled=1 AND (a.owner=1 OR a.staff_role='admin')) AND EXISTS(SELECT 1 FROM accounts WHERE id=? AND account_state='active') AND EXISTS(SELECT 1 FROM accounts WHERE id=? AND account_state='active')";
  const params=[ctx.session,user.id,now,pair.customer,pair.helper];
  const r=await env.DB.batch([
   sql("INSERT INTO tokens(hash,user,purpose,expires) SELECT ?,?,'session',? WHERE "+allowed,hash,account,now+ttl,...params),
   sql("INSERT INTO admin_test_sessions(session_hash,admin_session_hash,admin_id) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM tokens WHERE hash=?)",hash,ctx.session,user.id,hash),
   sql("INSERT INTO events(actor,kind,detail) SELECT ?,'admin_test_role_open',? WHERE EXISTS(SELECT 1 FROM tokens WHERE hash=?)",user.id,JSON.stringify({role:b.role,account}),hash)
  ]);
  if(!r[0].meta.changes)return json({},403);
  return json({ok:true,role:b.role,account,expires:now+ttl},200,{"Set-Cookie":"ak_session="+token+"; HttpOnly; SameSite=Strict; Path=/; Secure; Max-Age=1800"});
 }
 if(path==="/api/admin/team/messages"){
  const other=post?b.recipient:Number(url.searchParams.get("recipient")),before=Number(url.searchParams.get("before")||Number.MAX_SAFE_INTEGER);
  if(!Number.isSafeInteger(other)||other===user.id||other<=0||!Number.isSafeInteger(before)||before<=0)return json({},400);
  const recipient=await sql("SELECT a.id FROM accounts a LEFT JOIN admin_team_credentials c ON c.account_id=a.id WHERE a.id=? AND "+active,other).first();
  if(!recipient)return json({},404);
  if(post){
   const body=typeof b.body==="string"?b.body.trim():"";
   if(!body||body.length>2000)return json({},400);
   const r=await sql("INSERT INTO admin_team_messages(sender,recipient,body,created) VALUES(?,?,?,?)",user.id,other,body,now).run();
   return json({id:r.meta.last_row_id},201);
  }
  return json({items:(await sql("SELECT id,sender,recipient,body,created FROM admin_team_messages WHERE id<? AND ((sender=? AND recipient=?) OR (sender=? AND recipient=?)) ORDER BY id DESC LIMIT 50",before,user.id,other,other,user.id).all()).results.reverse()});
 }
 if(path==="/api/admin/legal-drafts"){
  const key=post?b.key:url.searchParams.get("key"),language=post?b.language:url.searchParams.get("language");
  // Requests from older admin tabs have no country and still address Finland.
  const country=post?(Object.hasOwn(b,"country")?b.country:"FI"):(url.searchParams.get("country")??"FI");
  if(!keys.includes(key)||!langs.includes(language)||!LEGAL_COUNTRIES.includes(country))return json({},400);
  const finland=country==="FI";
  if(!finland&&!await sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='legal_market_drafts'").first())return json({error:"market_storage_unavailable"},503);
  const select="SELECT id,revision,title,body,consent_label,document_hash,author,created FROM ";
  const where=" WHERE document_key=? AND language=? ORDER BY revision DESC LIMIT 30";
  const rows=(await (finland?sql(select+"legal_document_drafts"+where,key,language):sql(select+"legal_market_drafts WHERE country=? AND document_key=? AND language=? ORDER BY revision DESC LIMIT 30",country,key,language)).all()).results;
  if(post){
   if(!Number.isSafeInteger(b.expected)||b.expected!==(rows[0]?.revision??0)||typeof b.title!=="string"||!b.title.trim()||b.title.trim().length>200||typeof b.body!=="string"||!b.body.trim()||b.body.trim().length>12000||typeof b.consent_label!=="string"||b.consent_label.length>500)return json({error:"invalid_or_stale_draft"},409);
   const title=b.title.trim(),body=b.body.trim(),label=b.consent_label.trim(),revision=b.expected+1;
   const content={key,language,revision,title,body,label};
   const hash=await digest(JSON.stringify(finland?content:{country,...content}));
   try{
    await env.DB.batch([
     finland?sql("INSERT INTO legal_document_drafts(document_key,language,revision,title,body,consent_label,document_hash,author,created) VALUES(?,?,?,?,?,?,?,?,?)",key,language,revision,title,body,label,hash,user.id,now):
      sql("INSERT INTO legal_market_drafts(country,document_key,language,revision,title,body,consent_label,document_hash,author,created) VALUES(?,?,?,?,?,?,?,?,?,?)",country,key,language,revision,title,body,label,hash,user.id,now),
     sql("INSERT INTO events(actor,kind,detail) VALUES(?,'legal_draft_saved',?)",user.id,JSON.stringify({country,key,language,revision,hash}))
    ]);
   }catch{return json({error:"draft_changed"},409);}
   return json({country,key,language,revision,hash,published:false},201);
  }
  if(!finland)return json({country,key,language,drafts:rows,source:null,published:false});
  const r=registrationCopy[language],source=key==="terms"?{title:r.termsTitle,body:r.terms.join("\n\n"),consent_label:r.accept,version:termsVersion}:key==="privacy"?{title:r.privacyTitle,body:r.privacy,consent_label:r.acknowledge,version:privacyVersion}:key==="order"?{title:"Order agreement",body:orderTerms[language].join("\n\n"),consent_label:"",version:CONTRACT_TEMPLATE_VERSION}:key==="insurance"?{title:"Insurance exercise",body:demoInsuranceTerms[language].join("\n\n"),consent_label:"",version:"demo-insurance-2026-12-01.1"}:key.startsWith("order_")?{title:key,body:orderSafety[language][key.slice(6)],consent_label:"",version:CONTRACT_TEMPLATE_VERSION}:null;
  return json({country,key,language,drafts:rows,source,published:false});
 }
 return json({},405);
}
