const RESERVE = "INSERT INTO login_throttle_events (id, source_key, pair_key, expires_at) " +
"SELECT ?, ?, ?, ? WHERE " +
"(SELECT COUNT(*) FROM login_throttle_events WHERE source_key=? AND expires_at>?) < ? AND " +
"(SELECT COUNT(*) FROM login_throttle_events WHERE pair_key=? AND expires_at>?) < ? RETURNING id";
const PURGE = "DELETE FROM login_throttle_events WHERE id IN " +
"(SELECT id FROM login_throttle_events WHERE expires_at<=? ORDER BY expires_at LIMIT ?)";
const encoder = new TextEncoder();
const validText = (v, max) => typeof v === "string" && v.length > 0 && v.length <= max && !/[\u0000-\u001f\u007f]/.test(v);
async function hmac(secret, value) {
  const key = await crypto.subtle.importKey("raw", secret, {name:"HMAC",hash:"SHA-256"}, false, ["sign"]);
  const out = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return Array.from(new Uint8Array(out), x => x.toString(16).padStart(2,"0")).join("");
}
export function createD1LoginThrottle({db,secret,windowMs=60000,sourceLimit=30,pairLimit=5,clock=Date.now,id=()=>crypto.randomUUID()}) {
  if (!db || typeof db.prepare !== "function") throw new TypeError("D1 database binding required");
  if (!(secret instanceof Uint8Array) || secret.byteLength < 32) throw new TypeError("HMAC secret must contain at least 256 bits");
  for (const n of [windowMs,sourceLimit,pairLimit]) if (!Number.isSafeInteger(n) || n < 1) throw new RangeError("Invalid throttle limits");
  return async ({source,account}) => {
    if (!validText(source,128) || !(typeof account==="string" || Number.isSafeInteger(account)) || !validText(String(account),320)) return {allowed:false};
    const now=clock(); if (!Number.isSafeInteger(now) || now<0) return {allowed:false};
    const bucket=Math.floor(now/windowMs), expires=(bucket+1)*windowMs;
    try {
      const sourceKey=await hmac(secret,JSON.stringify(["source",bucket,source]));
      const pairKey=await hmac(secret,JSON.stringify(["pair",bucket,source,String(account).trim().toLowerCase()]));
      const row=await db.prepare(RESERVE).bind(id(),sourceKey,pairKey,expires,sourceKey,now,sourceLimit,pairKey,now,pairLimit).first();
      return {allowed:!!row};
    } catch { return {allowed:false}; }
  };
}
export async function purgeExpiredLoginThrottle(db,now=Date.now(),limit=100) {
  if (!db || typeof db.prepare!=="function" || !Number.isSafeInteger(now) || now<0 || !Number.isSafeInteger(limit) || limit<1 || limit>100) return 0;
  try { const r=await db.prepare(PURGE).bind(now,limit).run(); return Number.isSafeInteger(r?.meta?.changes)?r.meta.changes:0; }
  catch { return 0; }
}
export const LOGIN_THROTTLE_QA_SCHEMA =
"CREATE TABLE IF NOT EXISTS login_throttle_events (id TEXT PRIMARY KEY NOT NULL, source_key TEXT NOT NULL, pair_key TEXT NOT NULL, expires_at INTEGER NOT NULL);" +
"CREATE INDEX IF NOT EXISTS login_throttle_source_expiry ON login_throttle_events(source_key,expires_at);" +
"CREATE INDEX IF NOT EXISTS login_throttle_pair_expiry ON login_throttle_events(pair_key,expires_at);"
