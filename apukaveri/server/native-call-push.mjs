import {voiceKey,seal,unseal} from "./chat-voice.mjs";

const pathPrefix="/api/calls/native/";
const tokenOK=x=>typeof x==="string"&&x.length>=32&&x.length<=512&&x.length%2===0&&/^[a-f0-9]+$/.test(x);
const callID=x=>typeof x==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x);
const label=x=>new TextEncoder().encode("apukaveri-native-push-device-v1:"+x);
const tables="SELECT 1 FROM sqlite_master WHERE type='table' AND name='native_voip_devices'";
const allowed=(env,url)=>env.invitationPilot===true&&env.NATIVE_VOIP_ENABLED==="true"&&typeof env.NATIVE_VOIP_RELAY?.fetch==="function"&&
 env.NATIVE_VOIP_HOST==="apukaveri-calls-qa-1212.velardream.workers.dev"&&url.protocol==="https:"&&url.host===env.NATIVE_VOIP_HOST;

async function digest(token){
 const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("");
}

export async function nativeCallDeviceAPI({path,post,b,user,sql,json,now,env,session,url}){
 if(!path.startsWith(pathPrefix))return;
 if(!allowed(env,url)||!user?.pilot_role||!session)return json({},404);
 if(!post)return json({},405);
 const key=await voiceKey(env.NATIVE_VOIP_DEVICE_KEY);
 if(!key||!await sql(tables).first())return json({},503);
 if(path===pathPrefix+"revoke"){
   await sql("DELETE FROM native_voip_devices WHERE session=? AND user=?",session,user.id).run();
   return json({ok:true});
 }
 if(path!==pathPrefix+"register")return json({},404);
 const token=b.token;
 if(!tokenOK(token))return json({error:"invalid_device"},400);
 const hash=await digest(token),encrypted=await seal(key,btoa(token),label(hash));
 // Session-scoped, bounded; never let a second account replace an active binding.
 const row=await sql(`INSERT INTO native_voip_devices(token_hash,user,session,token_encrypted,updated)
 SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM tokens WHERE hash=? AND user=? AND purpose='session' AND expires>?)
 ON CONFLICT(token_hash) DO UPDATE SET user=excluded.user,session=excluded.session,token_encrypted=excluded.token_encrypted,updated=excluded.updated
 WHERE native_voip_devices.user=excluded.user OR NOT EXISTS(SELECT 1 FROM tokens t WHERE t.hash=native_voip_devices.session AND t.user=native_voip_devices.user AND t.purpose='session' AND t.expires>?)`,
 hash,user.id,session,encrypted,now,session,user.id,now,now).run();
 if(!row.meta.changes)return json({error:"device_unavailable"},409);
 await sql("DELETE FROM native_voip_devices WHERE user=? AND session=? AND token_hash<>?",user.id,session,hash).run();
 return json({ok:true});
}

export async function purgeNativeDevices(sql,now){
 if(!await sql(tables).first())return;
 await sql("DELETE FROM native_voip_devices WHERE NOT EXISTS(SELECT 1 FROM tokens t WHERE t.hash=native_voip_devices.session AND t.user=native_voip_devices.user AND t.purpose='session' AND t.expires>?)",now).run();
}

export async function notifyNativeCall({env,url,sql,callee,id,mode,expires}){
 if(!allowed(env,url)||!callID(id)||!["audio","video"].includes(mode)||!Number.isSafeInteger(expires)||expires<=Date.now())return;
 const key=await voiceKey(env.NATIVE_VOIP_DEVICE_KEY);
 if(!key||!await sql(tables).first())return;
 // Recheck the live call and both participating sessions on the actual dispatch path.
 const {results}=await sql(`SELECT DISTINCT d.token_hash,d.token_encrypted,d.updated
 FROM native_voip_devices d JOIN tokens t ON t.hash=d.session AND t.user=d.user
 JOIN pilot_calls c ON c.id=? AND c.callee=d.user
 JOIN tokens caller ON caller.hash=c.caller_session AND caller.user=c.caller
 WHERE d.user=? AND c.state='ringing' AND c.expires>?
 AND t.purpose='session' AND t.expires>? AND caller.purpose='session' AND caller.expires>?
 ORDER BY d.updated DESC LIMIT 4`,id,callee,Date.now(),Date.now(),Date.now()).all();
 const payload={type:"apukaveri.incoming_call.v1",call_id:id,mode,expires_at_ms:String(expires)};
 await Promise.allSettled(results.map(async d=>{
   if(expires<=Date.now())return;
   const token=atob(await unseal(key,d.token_encrypted,label(d.token_hash)));
   if(!tokenOK(token))return;
   // This service binding is private. The public route cannot choose a host or recipient ID.
   const response=await env.NATIVE_VOIP_RELAY.fetch(new Request("https://voip-relay.internal/send",{
     method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token,payload})
   }));
   // The private relay maps APNs Unregistered/BadDeviceToken to HTTP 410.
   if(response.status===410)await sql("DELETE FROM native_voip_devices WHERE token_hash=? AND updated=?",d.token_hash,d.updated).run();
 }));
}
