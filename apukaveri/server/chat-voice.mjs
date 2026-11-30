// Voice payloads are never returned in inbox or thread responses.
const prefix="[[ak-voice:";
export const voiceToken=body=>typeof body==="string"&&/^\[\[ak-voice:[a-f0-9-]{36}\]\]$/.test(body);
export const reservedVoiceText=body=>typeof body==="string"&&body.includes(prefix);
const tokenOf=body=>body.slice(prefix.length,-2);
const schema=["CREATE TABLE IF NOT EXISTS chat_voice (\n token TEXT PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,\n sender INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,\n mime TEXT NOT NULL CHECK(mime IN ('audio/webm','audio/mp4','audio/ogg')),\n audio TEXT NOT NULL CHECK(length(audio)<=245760),\n duration INTEGER NOT NULL CHECK(duration BETWEEN 1 AND 30),\n created INTEGER NOT NULL, expires INTEGER NOT NULL\n)","CREATE INDEX IF NOT EXISTS chat_voice_expiry ON chat_voice(expires)","CREATE INDEX IF NOT EXISTS chat_voice_sender ON chat_voice(sender,created)"];
async function exists(sql){return !!await sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='chat_voice'").first();}
export async function purgeVoice(sql,now,limit=100){if(await exists(sql))await sql("DELETE FROM chat_voice WHERE token IN (SELECT token FROM chat_voice WHERE expires<=? LIMIT ?)",now,limit).run();}
function valid(v){
 if(!v||!["audio/webm","audio/mp4","audio/ogg"].includes(v.mime)||!Number.isInteger(v.duration)||v.duration<1||v.duration>30||typeof v.audio!=="string"||v.audio.length<32||v.audio.length>245760||v.audio.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(v.audio))return false;
 try{const b=atob(v.audio);return v.mime==="audio/webm"?b.startsWith("\x1a\x45\xdf\xa3"):v.mime==="audio/mp4"?b.slice(4,8)==="ftyp":b.startsWith("OggS");}catch{return false;}
}
export async function sendVoice({sql,db,json,now,id,user,voice,message}){
 if(!valid(voice))return json({error:"voice_invalid"},400);
 if(!await exists(sql))for(const statement of schema)await sql(statement).run();
 await purgeVoice(sql,now);
 const token=crypto.randomUUID(),body=prefix+token+"]]";
 // Atomic quota checks include base64 overhead; cap at 64 MiB total and 20 messages per sender per UTC day.
 const insert=sql("INSERT INTO chat_voice(token,order_id,sender,mime,audio,duration,created,expires) SELECT ?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM chat_voice WHERE sender=? AND created>=?)<20 AND (SELECT COUNT(*) FROM chat_voice WHERE order_id=?)<100 AND (SELECT COALESCE(SUM(length(audio)),0) FROM chat_voice)+?<=67108864",token,id,user.id,voice.mime,voice.audio,voice.duration,now,now+30*86400000,user.id,Math.floor(now/86400000)*86400000,id,voice.audio.length);
 const result=await db.batch([insert,message(body,token)]);
 if(!result[0].meta.changes)return json({error:"voice_limit"},429);
 if(!result[1].meta.changes){await sql("DELETE FROM chat_voice WHERE token=?",token).run();return json({error:"order_locked"},409);}
 return json({},201);
}
export async function readVoice({sql,json,now,id,row}){
 if(!row||row.deleted||!voiceToken(row.body)||!await exists(sql))return json({},404);
 await purgeVoice(sql,now);
 const v=await sql("SELECT mime,audio,duration FROM chat_voice WHERE token=? AND order_id=? AND sender=? AND expires>?",tokenOf(row.body),id,row.sender,now).first();
 return v?json(v):json({error:"voice_expired"},410);
}
