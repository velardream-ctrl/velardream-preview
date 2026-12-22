import {voiceKey,seal,unseal} from "./chat-voice.mjs";
import {prepareFile,fileStatements,downloadFile} from "./dispute-files.mjs";
const schema=["CREATE TABLE IF NOT EXISTS dispute_evidence (\n id TEXT PRIMARY KEY, dispute_id INTEGER NOT NULL REFERENCES order_disputes(id),\n sender INTEGER NOT NULL REFERENCES accounts(id), kind TEXT NOT NULL CHECK(kind IN ('statement','photo')),\n payload TEXT NOT NULL CHECK(length(payload)<=380000), created INTEGER NOT NULL\n)","CREATE INDEX IF NOT EXISTS dispute_evidence_case ON dispute_evidence(dispute_id,created)","CREATE TABLE IF NOT EXISTS dispute_evidence_access (\n id INTEGER PRIMARY KEY, evidence_id TEXT NOT NULL REFERENCES dispute_evidence(id),\n actor INTEGER NOT NULL REFERENCES accounts(id), created INTEGER NOT NULL\n)"];
const exists=async sql=>!!await sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='dispute_evidence'").first();
const context=(id,dispute,sender,kind)=>new TextEncoder().encode(JSON.stringify(["apukaveri-evidence-v1",id,dispute,sender,kind]));
const encode=s=>{const bytes=new TextEncoder().encode(s);let raw="";for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(raw);};
const decode=s=>new TextDecoder().decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)));
// Store links only; never fetch or embed third-party material on the server.
export function validEvidenceLink(value){
 if(typeof value!=="string"||value.length<12||value.length>2048||/[\s\u0000-\u001f\u007f\\]/u.test(value))return false;
 try{
  const u=new URL(value);if(u.protocol!=="https:"||u.username||u.password||u.port)return false;
  const p=u.pathname,h=u.hostname;
  if(h==="drive.google.com")return /^\/file\/d\/[A-Za-z0-9_-]+(?:\/|$)/.test(p)||/^\/drive\/(?:u\/\d+\/)?folders\/[A-Za-z0-9_-]+(?:\/|$)/.test(p)||(p==="/open"&&/^[A-Za-z0-9_-]+$/.test(u.searchParams.get("id")||""));
  if(h==="docs.google.com")return /^\/(?:document|spreadsheets|presentation)\/d\/[A-Za-z0-9_-]+(?:\/|$)/.test(p);
  if(h==="www.dropbox.com"||h==="dropbox.com")return /^\/(?:s|sh|scl\/fi|scl\/fo)\/[A-Za-z0-9_-]+(?:\/|$)/.test(p);
  if(h==="1drv.ms")return /^\/[A-Za-z0-9]+\/[A-Za-z0-9!_-]+(?:\/|$)/.test(p);
  if(h==="onedrive.live.com")return p==="/"&&(u.searchParams.has("id")||u.searchParams.has("cid"))||p==="/view.aspx"&&u.searchParams.has("resid");
  if(h==="www.icloud.com"||h==="icloud.com")return /^\/(?:iclouddrive|photos)\/[A-Za-z0-9_-]+(?:\/|$)/.test(p);
  return false;
 }catch{return false;}
}
export async function evidenceApi({path,post,b,user,sql,json,now,env,url,validPhoto}){
 const participant="/api/chat/dispute/evidence",adminPath="/api/admin/disputes/evidence";
 if(![participant,adminPath].includes(path))return;
 const admin=path===adminPath;if(admin&&!user.owner)return json({},403);
 const id=post?b.id:Number(url.searchParams.get("id"));if(!Number.isSafeInteger(id)||id<=0)return json({},400);
 const d=await sql("SELECT d.id,d.status,d.escalated,o.customer,o.provider FROM order_disputes d JOIN orders o ON o.id=d.order_id WHERE o.id=? AND o.deleted_at IS NULL AND (?=1 OR o.customer=? OR o.provider=?)",id,admin?1:0,user.id,user.id).first();
 if(!d||admin&&d.escalated!==1)return json({},404);
 if(post){
  if(admin||d.status!=="open")return json({error:"order_locked"},409);
  const note=typeof b.note==="string"?b.note.trim():"",kind=b.jpeg===undefined?"statement":"photo";
  if(note.length<3||note.length>1000||kind==="photo"&&!validPhoto(b.jpeg))return json({error:"invalid_evidence"},400);
  if(b.link!==undefined&&!validEvidenceLink(b.link))return json({error:"invalid_evidence_link"},400);
  if(b.file!==undefined&&b.jpeg!==undefined)return json({error:"invalid_evidence_file"},400);
  const key=await voiceKey(env.CHAT_VOICE_KEY);if(!key)return json({error:"evidence_encryption_unavailable"},503);
  const file=b.file===undefined?null:await prepareFile(b.file);
  if(b.file!==undefined&&!file)return json({error:"invalid_evidence_file"},400);
  if(file&&!await sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='dispute_evidence_files'").first())return json({error:"evidence_storage_unavailable"},503);
  if(!await exists(sql))for(const statement of schema)await sql(statement).run();
  const token=crypto.randomUUID(),payload=await seal(key,encode(JSON.stringify({note,...(kind==="photo"?{jpeg:b.jpeg}:{}),...(b.link!==undefined?{link:b.link}:{}),...(file?{file:file.meta}:{})})),context(token,d.id,user.id,kind));
  if(payload.length>380000)return json({error:"invalid_evidence"},400);
  const quota=file?" AND (SELECT COALESCE(SUM(size_bytes),0) FROM dispute_evidence_files)+?<=33554432 AND (SELECT COALESCE(SUM(f.size_bytes),0) FROM dispute_evidence_files f JOIN dispute_evidence e ON e.id=f.evidence_id WHERE e.dispute_id=?)+?<=15728640":"";
  const insert=sql("INSERT INTO dispute_evidence(id,dispute_id,sender,kind,payload,created) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM order_disputes WHERE id=? AND status='open') AND (SELECT COUNT(*) FROM dispute_evidence WHERE dispute_id=? AND sender=?)<10 AND (SELECT COALESCE(SUM(length(payload)),0) FROM dispute_evidence)+?<=33554432"+quota,token,d.id,user.id,kind,payload,now,d.id,d.id,user.id,payload.length,...(file?[file.meta.size,d.id,file.meta.size]:[]));
  const result=file?(await env.DB.batch([insert,...await fileStatements({sql,key,token,dispute:d.id,sender:user.id,file})]))[0]:await insert.run();
  return result.meta.changes?json({id:token},201):json({error:"evidence_limit"},409);
 }
 if(!await exists(sql))return json(url.searchParams.has("evidence")?{}:[],url.searchParams.has("evidence")?404:200);
 if(!url.searchParams.has("evidence"))return json((await sql("SELECT id,sender,kind,created FROM dispute_evidence WHERE dispute_id=? ORDER BY created,id",d.id).all()).results);
 const row=await sql("SELECT * FROM dispute_evidence WHERE id=? AND dispute_id=?",url.searchParams.get("evidence"),d.id).first();if(!row)return json({},404);
 const key=await voiceKey(env.CHAT_VOICE_KEY);if(!key)return json({error:"evidence_encryption_unavailable"},503);
 try{const data=JSON.parse(decode(await unseal(key,row.payload,context(row.id,d.id,row.sender,row.kind))));if(admin)await sql("INSERT INTO dispute_evidence_access(evidence_id,actor,created) VALUES(?,?,?)",row.id,user.id,now).run();if(url.searchParams.get("download")==="1"){if(!data.file)return json({},404);const response=await downloadFile({sql,key,row,meta:data.file});return response||json({error:"evidence_file_unavailable"},503);}return json(data);}catch{return json({error:"evidence_encryption_unavailable"},503);}
}
