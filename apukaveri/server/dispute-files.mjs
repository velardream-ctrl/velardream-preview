import {seal,unseal} from "./chat-voice.mjs";
const MiB=1048576, PART=393216;
const types=Object.freeze({
 "application/pdf":{ext:"pdf",max:2*MiB,valid:b=>b.startsWith("%PDF-")},
 "image/jpeg":{ext:"jpg",max:2*MiB,valid:b=>b.startsWith("\xff\xd8\xff")},
 "image/png":{ext:"png",max:2*MiB,valid:b=>b.startsWith("\x89PNG\r\n\x1a\n")},
 "video/mp4":{ext:"mp4",max:5*MiB,valid:b=>b.slice(4,8)==="ftyp"},
 "video/quicktime":{ext:"mov",max:5*MiB,valid:b=>b.slice(4,8)==="ftyp"},
 "video/webm":{ext:"webm",max:5*MiB,valid:b=>b.startsWith("\x1a\x45\xdf\xa3")}
});
const binary=s=>Uint8Array.from(s,c=>c.charCodeAt(0));
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,"0")).join("");
const aad=(token,dispute,sender,part,hash)=>new TextEncoder().encode(JSON.stringify(["apukaveri-evidence-file-v1",token,dispute,sender,part,hash]));
export function validFileMeta(f){
 return !!f&&typeof f==="object"&&Object.hasOwn(types,f.mime)&&Number.isSafeInteger(f.size)&&f.size>0&&f.size<=types[f.mime].max&&typeof f.name==="string"&&f.name.length>0&&f.name.length<=120&&!/[\u0000-\u001f\u007f/\\]/u.test(f.name)&&typeof f.sha256==="string"&&/^[a-f0-9]{64}$/.test(f.sha256);
}
export async function prepareFile(f){
 if(!f||typeof f!=="object"||!Object.hasOwn(types,f.mime)||typeof f.name!=="string"||typeof f.base64!=="string")return null;
 const t=types[f.mime];
 if(f.base64.length<8||f.base64.length>4*Math.ceil(t.max/3)||f.base64.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(f.base64))return null;
 let raw;try{raw=atob(f.base64);}catch{return null;}
 if(raw.length<8||raw.length>t.max||!t.valid(raw))return null;
 const meta={name:f.name.trim(),mime:f.mime,size:raw.length,sha256:hex(await crypto.subtle.digest("SHA-256",binary(raw)))};
 return validFileMeta(meta)?{meta,base64:f.base64}:null;
}
export async function fileStatements({sql,key,token,dispute,sender,file}){
 const count=Math.ceil(file.meta.size/PART),step=PART/3*4;
 const ops=[sql("INSERT INTO dispute_evidence_files(evidence_id,size_bytes,parts) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM dispute_evidence WHERE id=?)",token,file.meta.size,count,token)];
 for(let part=0;part<count;part++){
  const encrypted=await seal(key,file.base64.slice(part*step,(part+1)*step),aad(token,dispute,sender,part,file.meta.sha256));
  ops.push(sql("INSERT INTO dispute_evidence_file_parts(evidence_id,part,ciphertext) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM dispute_evidence_files WHERE evidence_id=?)",token,part,encrypted,token));
 }
 return ops;
}
export async function downloadFile({sql,key,row,meta}){
 if(!validFileMeta(meta))return null;
 const stored=await sql("SELECT size_bytes,parts FROM dispute_evidence_files WHERE evidence_id=?",row.id).first();
 if(!stored||stored.size_bytes!==meta.size||stored.parts!==Math.ceil(meta.size/PART))return null;
 const out=new Uint8Array(meta.size);let offset=0;
 for(let part=0;part<stored.parts;part++){
  const chunk=await sql("SELECT ciphertext FROM dispute_evidence_file_parts WHERE evidence_id=? AND part=?",row.id,part).first();
  if(!chunk)return null;
  const raw=atob(await unseal(key,chunk.ciphertext,aad(row.id,row.dispute_id,row.sender,part,meta.sha256)));
  if(raw.length!==Math.min(PART,meta.size-offset))return null;
  out.set(binary(raw),offset);offset+=raw.length;
 }
 if(offset!==meta.size||hex(await crypto.subtle.digest("SHA-256",out))!==meta.sha256)return null;
 // Always download as an opaque attachment: never render uploaded active content on our origin.
 const safeName="evidence."+types[meta.mime].ext;
 return new Response(out,{headers:{"Content-Type":"application/octet-stream","Content-Disposition":'attachment; filename="'+safeName+'"',"Content-Length":String(out.length),"X-Content-Type-Options":"nosniff","Cache-Control":"private, no-store","Content-Security-Policy":"default-src 'none'; sandbox"}});
}
