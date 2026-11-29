const algorithm = {name:"ECDSA", namedCurve:"P-256"};
const encode = data => btoa(String.fromCharCode(...new Uint8Array(data))).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
const part = value => encode(new TextEncoder().encode(JSON.stringify(value)));

export async function signingKey(sql) {
  const read = () => sql("SELECT jwk,public_key FROM pilot_push_key WHERE id=1").first();
  const saved = await read();
  if (saved) return saved;
  const pair = await crypto.subtle.generateKey(algorithm,true,["sign","verify"]);
  const jwk = await crypto.subtle.exportKey("jwk",pair.privateKey);
  const raw = await crypto.subtle.exportKey("raw",pair.publicKey);
  await sql("INSERT OR IGNORE INTO pilot_push_key VALUES(1,?,?)",JSON.stringify(jwk),encode(raw)).run();
  return read();
}

export function validEndpoint(value) {
  if (typeof value !== "string" || value.length > 4096) return false;
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.port && !u.username && !u.password &&
      (u.hostname === "web.push.apple.com" || u.hostname.endsWith(".push.apple.com") ||
       u.hostname === "fcm.googleapis.com" || u.hostname === "updates.push.services.mozilla.com");
  } catch { return false; }
}

export async function notifyOffers(sql,order,origin,eligible=null) {
  const devices = (await sql("SELECT DISTINCT d.endpoint,t.user FROM pilot_push_devices d JOIN tokens t ON t.hash=d.session JOIN offers f ON f.helper=t.user JOIN orders o ON o.id=f.order_id JOIN profiles p ON p.user=f.helper WHERE p.available=1 AND p.city=o.city AND EXISTS(SELECT 1 FROM json_each(COALESCE(p.service_categories,json_array(p.category))) s JOIN categories allowed ON allowed.id=s.value AND allowed.restricted=0 WHERE s.value=o.category) AND o.id=? AND o.cancelled=0 AND o.provider IS NULL AND o.candidate IS NULL AND f.declined_at IS NULL AND f.seen IS NULL AND (o.target IS NULL OR o.target=f.helper) AND t.expires>? AND t.purpose='session'",order,Date.now()).all()).results;
  return deliverPush(sql,eligible===null?devices:devices.filter(d=>eligible.includes(d.user)),origin);
}
export async function notifyUser(sql,user,origin) {
  const devices=(await sql("SELECT DISTINCT d.endpoint FROM pilot_push_devices d JOIN tokens t ON t.hash=d.session WHERE t.user=? AND t.expires>? AND t.purpose='session'",user,Date.now()).all()).results;
  return deliverPush(sql,devices,origin);
}
async function deliverPush(sql,devices,origin) {
  if (!devices.length) return;
  const saved = await signingKey(sql);
  const key = await crypto.subtle.importKey("jwk",JSON.parse(saved.jwk),algorithm,false,["sign"]);
  await Promise.all(devices.map(async ({endpoint}) => {
    if (!validEndpoint(endpoint)) return;
    const input = part({typ:"JWT",alg:"ES256"})+"."+part({aud:new URL(endpoint).origin,exp:Math.floor(Date.now()/1000)+3600,sub:origin});
    const signature = await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},key,new TextEncoder().encode(input));
    const response = await fetch(endpoint,{method:"POST",redirect:"error",headers:{TTL:"300",Urgency:"high",Authorization:"vapid t="+input+"."+encode(signature)+", k="+saved.public_key}});
    if ([404,410].includes(response.status)) await sql("DELETE FROM pilot_push_devices WHERE endpoint=?",endpoint).run();
    else if (!response.ok) console.warn("Pilot push delivery status",response.status);
  }));
}

export const pushWorker = `
self.addEventListener("push", event => {
  const lang = (self.navigator.language || "").slice(0,2);
  const body = {fi:"Apukaverissa on uusi päivitys.",ru:"В Apukaveri новое обновление."}[lang] || "There is a new update in Apukaveri.";
  event.waitUntil((async()=>{
    const windows=await clients.matchAll({type:"window",includeUncontrolled:true});
    for(const client of windows)client.postMessage({type:"apukaveri-changed"});
    // Visible notification is required for background Web Push.
    await self.registration.showNotification("Apukaveri",{body,icon:"/icon192.png",tag:"apukaveri-updates",data:"/#home"});
  })());
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil((async()=>{
    const windows=await clients.matchAll({type:"window",includeUncontrolled:true});
    const client=windows.find(w=>new URL(w.url).origin===self.location.origin);
    if(client){client.postMessage({type:"apukaveri-changed"});await client.focus();}
    else await clients.openWindow("/#home");
  })());
});`;
