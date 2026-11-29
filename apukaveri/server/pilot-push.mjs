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

// Cache only the public application shell, never authenticated API responses.
const SHELL_PREFIX="apukaveri-shell-";
const SHELL_FILES=["sandbox.mjs","order-chat-ui.mjs","theme.mjs","registration-terms.mjs","profile-languages.mjs","location-select.mjs","helsinki.mjs","profile-tools.mjs","availability.mjs","logo.svg","icon192.png","icon512.png","manifest.webmanifest"];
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
      const shell=await fetch("/sandbox.html",{cache:"no-store"});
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
// Cache only the account-neutral application shell, never API responses or user data.
const shellPrefix="apukaveri-shell-";
const shellModules=["sandbox.mjs","order-chat-ui.mjs","theme.mjs","registration-terms.mjs","profile-languages.mjs","location-select.mjs","helsinki.mjs","profile-tools.mjs"];
const shellAssets=["logo.svg","icon192.png","icon512.png","manifest.webmanifest"];
let shellCache=null;
async function prepareShell(){
  const release=await fetch("/release.json",{cache:"no-store"});
  if(!release.ok)throw Error("release");
  const {version}=await release.json();
  if(!/^[a-f0-9]{20}$/.test(version))throw Error("version");
  const name=shellPrefix+version;
  if(await caches.has(name)){const existing=await caches.open(name);if(await existing.match("/sandbox.html")){shellCache=name;return name;}}
  const cache=await caches.open(name);
  try{
    const resources=[...shellModules.map(x=>"/"+x+"?v="+version),...shellAssets.map(x=>"/"+x),"/sandbox.html"];
    for(const path of resources){
      const r=await fetch(path,{cache:"no-store"});
      if(!r.ok||r.redirected)throw Error("shell");
      if(path==="/sandbox.html"&&!(await r.clone().text()).includes('name="apukaveri-release" content="'+version+'"'))throw Error("mixed release");
      await cache.put(path,r);
    }
    shellCache=name;return name;
  }catch(error){await caches.delete(name);throw error;}
}
async function existingShell(){
  if(shellCache&&await caches.has(shellCache))return caches.open(shellCache);
  const names=(await caches.keys()).filter(n=>n.startsWith(shellPrefix));
  for(const name of names.reverse()){const cache=await caches.open(name);if(await cache.match("/sandbox.html")){shellCache=name;return cache;}}
  return null;
}
self.addEventListener("install",event=>event.waitUntil(prepareShell().then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()));
self.addEventListener("message",event=>{
  if(event.data?.type==="apukaveri-cache-shell")event.waitUntil(prepareShell().catch(()=>{}));
});
self.addEventListener("fetch",event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=="GET"||url.origin!==self.location.origin)return;
  const navigation=request.mode==="navigate"&&["/","/sandbox.html"].includes(url.pathname);
  const resource=shellModules.includes(url.pathname.slice(1))||shellAssets.includes(url.pathname.slice(1));
  if(!navigation&&!resource)return;
  event.respondWith((async()=>{
    try{return await fetch(request);}catch(error){
      if(navigation){const cache=await existingShell(),saved=await cache?.match("/sandbox.html");if(saved)return saved;}
      else {
        const version=url.searchParams.get("v");
        const cache=version&&await caches.has(shellPrefix+version)?await caches.open(shellPrefix+version):await existingShell();
        const saved=await cache?.match(request);
        if(saved)return saved;
      }
      throw error;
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
