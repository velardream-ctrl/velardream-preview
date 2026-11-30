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
  const devices = (await sql("SELECT DISTINCT d.endpoint,f.helper user FROM pilot_push_devices d JOIN tokens t ON t.hash=d.session JOIN offers f ON (f.helper=t.user OR EXISTS(SELECT 1 FROM same_person_accounts l WHERE l.account_id=t.user AND l.related_id=f.helper)) JOIN orders o ON o.id=f.order_id JOIN profiles p ON p.user=f.helper WHERE f.helper<>o.customer AND NOT EXISTS(SELECT 1 FROM same_person_accounts s WHERE s.account_id=o.customer AND s.related_id=f.helper) AND EXISTS(SELECT 1 FROM helper_order_access x WHERE x.order_id=o.id AND x.helper=f.helper) AND p.available=1 AND p.city=o.city AND EXISTS(SELECT 1 FROM json_each(COALESCE(p.service_categories,json_array(p.category))) s JOIN categories allowed ON allowed.id=s.value AND allowed.restricted=0 WHERE s.value=o.category) AND (o.specialty IS NULL OR EXISTS(SELECT 1 FROM json_each(p.specialties) j WHERE j.value=o.specialty)) AND o.id=? AND o.cancelled=0 AND o.provider IS NULL AND o.candidate IS NULL AND f.declined_at IS NULL AND f.seen IS NULL AND (o.target IS NULL OR o.target=f.helper) AND t.expires>? AND t.purpose='session'",order,Date.now()).all()).results;
  return deliverPush(sql,eligible===null?devices:devices.filter(d=>eligible.includes(d.user)),origin);
}
export async function notifyUser(sql,user,origin) {
  const devices=(await sql("SELECT DISTINCT d.endpoint FROM pilot_push_devices d JOIN tokens t ON t.hash=d.session WHERE (t.user=? OR (t.purpose='session' AND EXISTS(SELECT 1 FROM same_person_accounts l WHERE l.account_id=t.user AND l.related_id=?))) AND t.expires>? AND t.purpose IN ('session','admin_session')",user,user,Date.now()).all()).results;
  return deliverPush(sql,devices,origin);
}
export async function notifyBusinessAdmins(sql,origin) {
  const devices=(await sql("SELECT DISTINCT d.endpoint FROM pilot_push_devices d JOIN tokens t ON t.hash=d.session JOIN accounts a ON a.id=t.user WHERE t.purpose='admin_session' AND t.expires>? AND a.owner=1 AND a.account_state='active'",Date.now()).all()).results;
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

// Cache only the public application shell, never authenticated API responses.
const SHELL_PREFIX="apukaveri-shell-";
const SHELL_FILES=["sandbox.mjs","order-chat-ui.mjs","translation-policy.mjs","theme.mjs","registration-terms.mjs","profile-languages.mjs","location-select.mjs","helsinki.mjs","profile-tools.mjs","service-categories.mjs","business-review-reasons.mjs","availability-calendar.mjs","availability.mjs","logo.svg","icon192.png","icon512.png","manifest.webmanifest"];
let warming=null;
async function warmShell(expected){
  if(warming)return warming;
  warming=(async()=>{
    const release=await fetch("/release.json",{cache:"no-store"});
    if(!release.ok)throw Error("release unavailable");
    const version=(await release.json()).version;
    if(!/^[a-f0-9]{20}$/.test(version)||expected&&expected!==version)return;
    const name=SHELL_PREFIX+version;
    const cache=await caches.open(name);
    if(await cache.match("/__offline-ready"))return;
    try{
      const shell=await fetch("/",{cache:"no-store"});
      if(!shell.ok||!(await shell.clone().text()).includes('name="apukaveri-release" content="'+version+'"'))throw Error("shell mismatch");
      const urls=SHELL_FILES.map(file=>"/"+file+(file.endsWith(".mjs")?"?v="+version:""));
      const assets=await Promise.all(urls.map(async url=>{const response=await fetch(url,{cache:"no-store"});if(!response.ok)throw Error(url);return [url,response];}));
      await Promise.all(assets.map(([url,response])=>cache.put(url,response)));
      await cache.put("/sandbox.html",shell);
      await cache.put("/__offline-ready",new Response(version));
      const names=(await caches.keys()).filter(n=>n.startsWith(SHELL_PREFIX)&&n!==name);
      for(const old of names.slice(0,Math.max(0,names.length-1)))await caches.delete(old);
    }catch(error){await caches.delete(name);throw error;}
  })().finally(()=>{warming=null;});
  return warming;
}
async function offlineShell(){
  for(const name of (await caches.keys()).filter(n=>n.startsWith(SHELL_PREFIX)).reverse()){
    const cache=await caches.open(name);
    if(await cache.match("/__offline-ready")){const response=await cache.match("/sandbox.html");if(response)return response;}
  }
  return new Response("Apukaveri: offline. Open once with internet access.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});
}
self.addEventListener("install",event=>{event.waitUntil(warmShell().catch(()=>{}).then(()=>self.skipWaiting()));});
self.addEventListener("activate",event=>{event.waitUntil(self.clients.claim());});
self.addEventListener("message",event=>{
  if(event.data?.type==="apukaveri-warm-shell")event.waitUntil(warmShell(event.data.version).catch(()=>{}));
  if(event.data?.type==="apukaveri-push-destination"&&["/admin","/#home"].includes(event.data.path))event.waitUntil(caches.open("apukaveri-notification-settings").then(cache=>cache.put("/__push-destination",new Response(event.data.path))));
});
self.addEventListener("fetch",event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=="GET"||url.origin!==self.location.origin||url.pathname.startsWith("/api/"))return;
  if(request.mode==="navigate"&&["/","/sandbox.html"].includes(url.pathname)){
    event.respondWith(fetch(request).then(response=>response.status>=500?offlineShell():response).catch(offlineShell));return;
  }
  if(!SHELL_FILES.includes(url.pathname.slice(1)))return;
  event.respondWith((async()=>{
    const version=url.searchParams.get("v");
    if(version&&/^[a-f0-9]{20}$/.test(version)){
      const cache=await caches.open(SHELL_PREFIX+version);
      const exact=await cache.match(request);if(exact)return exact;
      return fetch(request);
    }
    try{return await fetch(request);}catch{
      for(const name of (await caches.keys()).filter(n=>n.startsWith(SHELL_PREFIX)).reverse()){
        const cache=await caches.open(name);
        if(!await cache.match("/__offline-ready"))continue;
        const response=await cache.match(url.pathname);if(response)return response;
      }
      return new Response(null,{status:503});
    }
  })());
});
self.addEventListener("push", event => {
  const lang = (self.navigator.language || "").slice(0,2);
  const body = {fi:"Apukaverissa on uusi päivitys.",ru:"В Apukaveri новое обновление."}[lang] || "There is a new update in Apukaveri.";
  event.waitUntil((async()=>{
    const windows=await clients.matchAll({type:"window",includeUncontrolled:true});
    for(const client of windows)client.postMessage({type:"apukaveri-changed"});
    // Visible notification is required for background Web Push.
    const settings=await caches.open("apukaveri-notification-settings");const saved=await settings.match("/__push-destination");const destination=(await saved?.text())==="/admin"?"/admin":"/#home";
    await self.registration.showNotification("Apukaveri",{body,icon:"/icon192.png",tag:"apukaveri-updates",data:destination});
  })());
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil((async()=>{
    const windows=await clients.matchAll({type:"window",includeUncontrolled:true});
    const destination=event.notification.data==="/admin"?"/admin":"/#home";
    const client=windows.find(w=>new URL(w.url).origin===self.location.origin&&(destination==="/admin"?new URL(w.url).pathname==="/admin":new URL(w.url).pathname!=="/admin"));
    if(client){client.postMessage({type:"apukaveri-changed"});await client.focus();}
    else await clients.openWindow(destination);
  })());
});`;

export const adminPushWorker="self.addEventListener(\"install\",event=>event.waitUntil(self.skipWaiting()));\nself.addEventListener(\"activate\",event=>event.waitUntil(self.clients.claim()));\nself.addEventListener(\"push\",event=>event.waitUntil((async()=>{\n const lang=(self.navigator.language||\"\").slice(0,2),body={ru:\"Есть новое событие, требующее внимания администрации.\",fi:\"Ylläpidolle on uusi tapahtuma.\"}[lang]||\"A new event needs your attention.\";\n for(const client of await clients.matchAll({type:\"window\",includeUncontrolled:true}))if(new URL(client.url).pathname===\"/admin\")client.postMessage({type:\"apukaveri-changed\"});\n await self.registration.showNotification(\"Apukaveri Admin\",{body,icon:\"/admin-icon192.png\",tag:\"apukaveri-admin-updates\",data:\"/admin#disputes\"});\n})()));\nself.addEventListener(\"notificationclick\",event=>{event.notification.close();event.waitUntil((async()=>{\n const client=(await clients.matchAll({type:\"window\",includeUncontrolled:true})).find(c=>new URL(c.url).pathname===\"/admin\");\n if(client){client.postMessage({type:\"apukaveri-admin-open\"});await client.focus();}else await clients.openWindow(\"/admin#disputes\");\n})());});";
