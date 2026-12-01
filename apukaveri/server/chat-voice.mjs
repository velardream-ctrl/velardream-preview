// Voice payloads are never returned in inbox or thread responses.
const prefix="[[ak-voice:";
export const voiceToken=body=>typeof body==="string"&&/^\[\[ak-voice:[a-f0-9-]{36}\]\]$/.test(body);
export const reservedVoiceText=body=>typeof body==="string"&&body.includes(prefix);
const tokenOf=body=>body.slice(prefix.length,-2);
// Application-layer encryption: the DB contains ciphertext, never the original audio.
const bytes64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function to64(bytes){let s="";for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);}
export async function voiceKey(secret){
 if(typeof secret!=="string"||! /^[A-Za-z0-9+/]{43}=$/.test(secret))return null;
 const raw=bytes64(secret);if(raw.length!==32)return null;
 return crypto.subtle.importKey("raw",raw,{name:"AES-GCM"},false,["encrypt","decrypt"]);
}
const aad=(token,id,sender,mime,duration)=>new TextEncoder().encode(JSON.stringify(["apukaveri-voice-v1",token,id,sender,mime,duration]));
export async function seal(key,base64,context){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:context,tagLength:128},key,bytes64(base64)));
 const packed=new Uint8Array(iv.length+encrypted.length);packed.set(iv);packed.set(encrypted,iv.length);
 return "v1."+to64(packed);
}
export async function unseal(key,value,context){
 if(!value.startsWith("v1."))throw Error("Unsupported encryption version");
 const packed=bytes64(value.slice(3));if(packed.length<29)throw Error("Invalid encrypted audio");
 const clear=await crypto.subtle.decrypt({name:"AES-GCM",iv:packed.subarray(0,12),additionalData:context,tagLength:128},key,packed.subarray(12));
 return to64(new Uint8Array(clear));
}
const schema=["CREATE TABLE IF NOT EXISTS chat_voice (\n token TEXT PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,\n sender INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,\n mime TEXT NOT NULL CHECK(mime IN ('audio/webm','audio/mp4','audio/ogg')),\n audio TEXT NOT NULL CHECK(length(audio)<=245760),\n duration INTEGER NOT NULL CHECK(duration BETWEEN 1 AND 30),\n created INTEGER NOT NULL, expires INTEGER NOT NULL\n)","CREATE INDEX IF NOT EXISTS chat_voice_expiry ON chat_voice(expires)","CREATE INDEX IF NOT EXISTS chat_voice_sender ON chat_voice(sender,created)"];
async function exists(sql){return !!await sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='chat_voice'").first();}
export async function purgeVoice(sql,now,limit=100){if(await exists(sql))await sql("DELETE FROM chat_voice WHERE token IN (SELECT token FROM chat_voice WHERE expires<=? LIMIT ?)",now,limit).run();}
function valid(v){
 if(!v||!["audio/webm","audio/mp4","audio/ogg"].includes(v.mime)||!Number.isInteger(v.duration)||v.duration<1||v.duration>30||typeof v.audio!=="string"||v.audio.length<32||v.audio.length>245700||v.audio.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(v.audio))return false;
 try{const b=atob(v.audio);return v.mime==="audio/webm"?b.startsWith("\x1a\x45\xdf\xa3"):v.mime==="audio/mp4"?b.slice(4,8)==="ftyp":b.startsWith("OggS");}catch{return false;}
}
export async function sendVoice({sql,db,json,now,id,user,voice,message,secret}){
 if(!valid(voice))return json({error:"voice_invalid"},400);
 const key=await voiceKey(secret);if(!key)return json({error:"voice_encryption_unavailable"},503);
 if(!await exists(sql))for(const statement of schema)await sql(statement).run();
 await purgeVoice(sql,now);
 const token=crypto.randomUUID(),body=prefix+token+"]]";
 const encrypted=await seal(key,voice.audio,aad(token,id,user.id,voice.mime,voice.duration));
 // Atomic quota checks include base64 overhead; cap at 64 MiB total and 20 messages per sender per UTC day.
 const insert=sql("INSERT INTO chat_voice(token,order_id,sender,mime,audio,duration,created,expires) SELECT ?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM chat_voice WHERE sender=? AND created>=?)<20 AND (SELECT COUNT(*) FROM chat_voice WHERE order_id=?)<100 AND (SELECT COALESCE(SUM(length(audio)),0) FROM chat_voice)+?<=67108864",token,id,user.id,voice.mime,encrypted,voice.duration,now,now+30*86400000,user.id,Math.floor(now/86400000)*86400000,id,encrypted.length);
 const result=await db.batch([insert,message(body,token)]);
 if(!result[0].meta.changes)return json({error:"voice_limit"},429);
 if(!result[1].meta.changes){await sql("DELETE FROM chat_voice WHERE token=?",token).run();return json({error:"order_locked"},409);}
 return json({},201);
}
export async function readVoice({sql,json,now,id,row,secret}){
 if(!row||row.deleted||!voiceToken(row.body)||!await exists(sql))return json({},404);
 await purgeVoice(sql,now);
 const v=await sql("SELECT mime,audio,duration FROM chat_voice WHERE token=? AND order_id=? AND sender=? AND expires>?",tokenOf(row.body),id,row.sender,now).first();
 if(!v)return json({error:"voice_expired"},410);
 const key=await voiceKey(secret);if(!key)return json({error:"voice_encryption_unavailable"},503);
 try{return json({...v,audio:await unseal(key,v.audio,aad(tokenOf(row.body),id,row.sender,v.mime,v.duration))});}catch{return json({error:"voice_encryption_unavailable"},503);}
}

 // Metadata only; keep encrypted audio out of the thread polling response.
export async function voiceMetadata(sql,now,id,messages){
 const rows=messages.filter(m=>!m.deleted&&voiceToken(m.body));
 if(!rows.length)return messages;
 if(!await exists(sql)){for(const m of rows)m.voice_available=false;return messages;}
 for(let i=0;i<rows.length;i+=40){
  const group=rows.slice(i,i+40),tokens=group.map(m=>tokenOf(m.body));
  const result=await sql("SELECT token,sender,duration,expires FROM chat_voice WHERE order_id=? AND token IN ("+tokens.map(()=>"?").join(",")+")",id,...tokens).all();
  const map=new Map(result.results.map(v=>[v.token,v]));
  for(const m of group){const v=map.get(tokenOf(m.body));m.voice_available=!!v&&v.sender===m.sender&&v.expires>now;if(m.voice_available)m.voice_duration=v.duration;}
 }
 return messages;
}
