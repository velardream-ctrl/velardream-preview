import {purgeVoice} from "./chat-voice.mjs";
import {purgeCalls} from "./call-signaling.mjs";
export { LiveUpdates } from "./live-updates.mjs";
import { pushWorker, adminPushWorker } from "./pilot-push.mjs";
import worker from "./worker.mjs";
import { adminIconResponse } from "./admin-icons.mjs";
import { pilotIdentity } from "./access.mjs";

export default {
  async scheduled(_event,env){if(env.MODE==="invitation-pilot"&&env.DB){const sql=(q,...args)=>env.DB.prepare(q).bind(...args);await purgeVoice(sql,Date.now(),1000);await purgeCalls(sql,Date.now());}},
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    const pilot = env.MODE === "closed-pilot";
    const invitationPilot = env.MODE === "invitation-pilot";
    if (invitationPilot && (url.protocol !== "https:" || url.host !== env.PILOT_HOST))
      return new Response("Access required", { status: 403, headers: { "Cache-Control": "no-store" } });
    const identity = pilot && await pilotIdentity(request, env);
    const accessRequired = pilot && env.PILOT_ROLE_EMAILS !== undefined;
    let role;
    if (accessRequired && identity) {
      try {
        const emails = JSON.parse(env.PILOT_ROLE_EMAILS);
        if (emails.customer === identity && emails.helper !== identity) role = "customer";
        if (emails.helper === identity && emails.customer !== identity) role = "helper";
      } catch {
        // An invalid role mapping leaves the private pilot closed.
      }
    }
    if (pilot ? !identity || (accessRequired && !role) : !invitationPilot && (!local || env.MODE !== "synthetic")) {
      return new Response("Access required", { status: 403, headers: { "Cache-Control": "no-store" } });
    }

    const live=invitationPilot&&env.LIVE_UPDATES?env.LIVE_UPDATES.get(env.LIVE_UPDATES.idFromName("invitation-pilot")):null;
    const serverEnv = {
      openLive:live?()=>live.fetch("https://live.internal/connect",{headers:{Upgrade:"websocket"}}):null,
      MODE: "synthetic",
      DB: env.DB,
      BACKUP_SERVICE:env.BACKUP_SERVICE,
      CHAT_VOICE_KEY: env.CHAT_VOICE_KEY,
      CALLS_PILOT_ENABLED:env.CALLS_PILOT_ENABLED,
      CALLS_SIGNAL_KEY:env.CALLS_SIGNAL_KEY,
      AI: env.AI,
      TRANSLATION_FREE_CONFIRMED: env.TRANSLATION_FREE_CONFIRMED,
      supportMail: invitationPilot&&env.RESEND_API_KEY&&env.SUPPORT_EMAIL_FROM&&env.SUPPORT_EMAIL_TO&&env.SUPPORT_EMAIL_FREE_CONFIRMED==="true"?async(ticket,origin)=>{
        const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:env.SUPPORT_EMAIL_FROM,to:[env.SUPPORT_EMAIL_TO],subject:"Apukaveri · Support #"+ticket,text:"New support activity / Uusi tukiviesti / Новое обращение #"+ticket+". Open the authenticated admin panel: "+origin+"/admin#disputes"})});
        return response.ok;
      }:undefined,
      requireTestPayment: pilot || invitationPilot,
      invitationPilot,
      PILOT_ADMIN_PASSWORD: env.PILOT_ADMIN_PASSWORD,
      queuePush: invitationPilot && ctx ? task => ctx.waitUntil(task) : null,
      pilotAccount: role ? { email: identity, role } : undefined,
      deliver: !pilot && !invitationPilot ? (email, purpose, code) =>
        console.log("TEST MAIL", email, purpose, code) : undefined,
    };
    if (pilot && (["/api/recover", "/api/verify", "/api/reset"].includes(url.pathname) ||
        (!role && url.pathname === "/api/register") || (role && url.pathname === "/api/login"))) {
      return Response.json({ error: "Use a provisioned pilot account" }, {
        status: 404,
        headers: { "Cache-Control": "no-store" },
      });
    }
    if (invitationPilot && ["/api/register", "/api/recover", "/api/verify", "/api/reset"].includes(url.pathname))
      return Response.json({}, { status: 404, headers: { "Cache-Control": "no-store" } });
    if(invitationPilot&&["/admin-icon.svg","/admin-icon192.png"].includes(url.pathname))return adminIconResponse(url.pathname);
    if(invitationPilot&&url.pathname==="/admin-manifest.webmanifest")return Response.json({id:"/admin",name:"Apukaveri Admin",short_name:"Apukaveri Admin",start_url:"/admin",scope:"/admin",display:"standalone",background_color:"#141a16",theme_color:"#205942",icons:[{src:"/admin-icon192.png",sizes:"192x192",type:"image/png"},{src:"/admin-icon.svg",sizes:"any",type:"image/svg+xml"}]},{headers:{"Content-Type":"application/manifest+json","Cache-Control":"no-store"}});
    if(invitationPilot&&url.pathname==="/admin-push.js")return new Response(adminPushWorker,{headers:{"Content-Type":"text/javascript","Cache-Control":"no-cache"}});
    if (invitationPilot && url.pathname === "/pilot-push.js") return new Response(pushWorker,{headers:{"Content-Type":"text/javascript","Cache-Control":"no-cache"}});
    if (url.pathname.startsWith("/api/")) {
      const response=await worker.fetch(request, serverEnv);
      // All subscribers receive only a generic wake-up signal. Each subsequent API read
      // is authenticated and scoped to its own user. Do not forward content or IDs.
      const quiet=new Set(["/api/chat/support-voice","/api/login","/api/register","/api/pilot/register","/api/admin/invitations","/api/translation","/api/admin/translation/text","/api/admin/translation","/api/jessica","/api/admin/jessica","/api/push/subscribe","/api/search","/api/pilot-role","/api/logout","/api/admin/login","/api/admin/staff-login","/api/admin/logout","/api/admin/push/subscribe"]);
      if(live&&ctx&&request.method==="POST"&&response.ok&&!quiet.has(url.pathname)){
        ctx.waitUntil(live.fetch("https://live.internal/signal",{method:"POST"}).catch(error=>console.warn("Live signal failed",String(error))));
      }
      return response;
    }

    if (url.pathname === "/admin") {
      const headers = new Headers(request.headers);
      const check = await worker.fetch(
        new Request(new URL("/api/admin", url), { headers }),
        serverEnv,
      );
      if (!check.ok) {
        if(!invitationPilot||![401,403].includes(check.status))return check;
        return new Response(ownerLoginPage,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","X-Robots-Tag":"noindex","Content-Security-Policy":"default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}});
      }
      const page = await env.ASSETS.fetch(new Request(new URL("/admin.html", url), request));
      const responseHeaders = new Headers(page.headers);
      responseHeaders.set("Cache-Control", "private, no-store");
      return new Response(page.body, { status: page.status, headers: responseHeaders });
    }

    if (invitationPilot && url.pathname === "/account.html") {
      return Response.redirect(new URL("/", url), 302);
    }

    if (url.pathname === "/qa-apukaveri-chime.mp3") {
      if (request.method !== "GET" && request.method !== "HEAD")
        return new Response(null, {status:405, headers:{Allow:"GET, HEAD"}});
      return serveChime(request, env.ASSETS, url.origin, env.CALLS_CHIME_BYTES);
    }

    // Workers Assets can resolve encoded paths and extensionless HTML aliases.
    // Allow only known public URLs before forwarding to the binding.
    if ((pilot || invitationPilot) && !pilotPaths.has(url.pathname)) return new Response(null, { status: 404 });
    if (!publicPaths.has(url.pathname)) return new Response(null, { status: 404 });
    const asset = url.pathname === "/"
      ? new Request(new URL(pilot || invitationPilot ? "/sandbox.html" : "/index.html", url), request)
      : request;
    const response = await env.ASSETS.fetch(asset);
    if (!pilot && !invitationPilot) return response;
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "private, no-store");
    return new Response(response.body, { status: response.status, headers });

  },
};

// Workers Assets may ignore Range. Read the fixed small asset without client headers.
async function serveChime(request, assets, origin, bytes) {
  const size = 92492;
  const headers = new Headers({
    "Accept-Ranges":"bytes", "Content-Type":"audio/mpeg", "Cache-Control":"private, no-store"
  });
  let data = bytes;
  // Production supplies a Data module. Only unwrapped local builds need Assets.
  if (bytes === undefined) try {
    const asset = await assets.fetch(new Request(new URL("/qa-apukaveri-chime.mp3", origin), {
      method:"GET", redirect:"error"
    }));
    if (asset.status === 200) data = await asset.arrayBuffer();
  } catch {
    // Do not return an upstream error page as audio.
  }
  if (ArrayBuffer.isView(data)) data = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
  if (!(data instanceof ArrayBuffer) || data.byteLength !== size) {
    headers.set("Content-Length","0");
    return new Response(null,{status:502,headers});
  }
  const range = request.headers.get("Range");
  let start = 0, end = size - 1;
  if (range !== null) {
    const match = /^bytes=(\d*)-(\d*)$/i.exec(range.trim());
    if (match && match[1]) {
      start = Number(match[1]);
      if (match[2]) end = Math.min(end,Number(match[2]));
    } else if (match && match[2]) {
      start = Math.max(0,size - Number(match[2]));
    } else {
      start = size;
    }
    if (start > end) {
      headers.set("Content-Range","bytes */" + size);
      headers.set("Content-Length","0");
      return new Response(null,{status:416,headers});
    }
    headers.set("Content-Range",`bytes ${start}-${end}/${size}`);
  }
  headers.set("Content-Length",String(end - start + 1));
  const body = request.method === "HEAD" ? null : new Uint8Array(data,start,end - start + 1);
  return new Response(body,{status:range === null ? 200 : 206,headers});
}

const publicPaths = new Set([
  "/qa-apukaveri-chime.mp3",
  "/release.json", "/", "/index.html", "/account.html", "/account.webmanifest", "/account-worker.js", "/dispatch.html", "/sandbox.html",
  "/location-select.mjs", "/finnish-cities.mjs", "/legal-countries.mjs", "/business-review-reasons.mjs", "/availability-calendar.mjs", "/availability.mjs", "/helper-profile.js", "/sandbox.mjs", "/order-chat-ui.mjs", "/translation-policy.mjs", "/theme.mjs", "/registration-terms.mjs", "/owner.mjs",
  "/service-categories.mjs", "/profile-languages.mjs", "/profile-tools.mjs", "/helsinki.mjs", "/manifest.webmanifest", "/sw.js",
  "/logo.svg", "/icon192.png", "/icon512.png",
]);

const pilotPaths = new Set([
  "/qa-apukaveri-chime.mp3",
  "/manifest.webmanifest", "/release.json",
  "/", "/sandbox.html", "/sandbox.mjs", "/order-chat-ui.mjs", "/translation-policy.mjs", "/theme.mjs", "/registration-terms.mjs", "/owner.mjs",
  "/legal-countries.mjs", "/business-review-reasons.mjs", "/availability-calendar.mjs", "/availability.mjs", "/location-select.mjs", "/profile-languages.mjs", "/profile-tools.mjs", "/service-categories.mjs",
  "/helsinki.mjs", "/logo.svg", "/icon192.png", "/icon512.png",
]);

const ownerLoginPage=`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Apukaveri · Admin</title><link rel="manifest" href="/admin-manifest.webmanifest"><link rel="apple-touch-icon" href="/admin-icon192.png"><link rel="icon" href="/admin-icon.svg"><style>*{box-sizing:border-box}body{font:16px system-ui;background:#141a16;color:#eef4ef;margin:0;padding:24px}main{max-width:420px;margin:8vh auto;padding:24px;background:#1e2822;border:1px solid #405248;border-radius:18px}input,button{width:100%;min-height:48px;font:inherit;padding:12px;border-radius:10px;margin:8px 0}input{background:#151e18;color:white;border:1px solid #67806c}button{background:#205942;color:white;border:1px solid #92c5a4;font-weight:700}a{color:#a1e4b3}small{color:#b6c7b9}output{display:block;color:#f5bc95}</style><main><img src="/admin-icon.svg" width="56" alt=""><h1>Apukaveri · Admin</h1><p>Панель управления / Hallintapaneeli / Administration</p><form id="login"><label for="staffEmail">Логин / Username</label><input id="staffEmail" type="text" maxlength="254" autocomplete="username" placeholder="Логин / Username"><label for="pass">Пароль / Salasana / Password</label><input id="pass" type="password" required minlength="12" maxlength="128" autocomplete="current-password"><label style="display:flex;gap:8px;align-items:center"><input id="rememberAdmin" type="checkbox" checked style="width:20px;min-height:20px">Запомнить на 30 дней / Remember for 30 days</label><button>Войти / Sign in</button><output id="status" role="status"></output></form><details id="recovery"><summary>Восстановление доступа / Account recovery</summary><form id="recover"><label>Логин / Username<input id="recoverLogin" required autocomplete="username"></label><label>Прежний пароль / Previous password<input id="recoverOld" type="password" required maxlength="128"></label><label>Резервный код / Recovery code<input id="recoverCode" type="password" required maxlength="64" autocomplete="off"></label><label>Новый пароль / New password<input id="recoverPass" type="password" required minlength="16" maxlength="128" autocomplete="new-password"></label><label>Новый резервный код / New recovery code<input id="recoverNext" readonly></label><label style="display:flex;gap:8px;align-items:center"><input id="recoverSaved" type="checkbox" required style="width:20px;min-height:20px">Новый код сохранён / Code saved</label><button>Восстановить / Recover</button><output id="recoverStatus" role="status"></output></form></details><p><a href="/">← Apukaveri</a></p></main><script>for(const input of document.querySelectorAll('input[type="password"]')){const wrapper=document.createElement("div"),button=document.createElement("button"),label=input.closest("label");wrapper.style.cssText="display:flex;align-items:center;gap:6px;min-width:0";input.style.cssText="flex:1 1 0;min-width:0;width:100%";button.type="button";button.className="password-visibility";button.style.cssText="flex:0 0 48px;width:48px;height:48px;padding:0;display:grid;place-items:center";button.setAttribute("aria-controls",input.id);if(label){label.htmlFor=input.id;label.after(wrapper);}else input.before(wrapper);wrapper.append(input,button);const render=()=>{const shown=input.type==="text";button.setAttribute("aria-pressed",String(shown));const title=shown?"Скрыть / Piilota / Hide":"Показать / Näytä / Show";button.title=title;button.setAttribute("aria-label",title);button.innerHTML=shown?"<svg width=\\"22\\" height=\\"22\\" viewBox=\\"0 0 24 24\\" fill=\\"none\\" stroke=\\"currentColor\\" stroke-width=\\"1.8\\" stroke-linecap=\\"round\\" stroke-linejoin=\\"round\\" aria-hidden=\\"true\\"><path d=\\"m3 3 18 18M10.6 5.1A12 12 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.8M6.4 6.4C3.6 8.5 2 12 2 12s3.5 7 10 7a11 11 0 0 0 4.1-.8\\"/><path d=\\"M10 10a3 3 0 0 0 4 4\\"/></svg>":"<svg width=\\"22\\" height=\\"22\\" viewBox=\\"0 0 24 24\\" fill=\\"none\\" stroke=\\"currentColor\\" stroke-width=\\"1.8\\" stroke-linecap=\\"round\\" stroke-linejoin=\\"round\\" aria-hidden=\\"true\\"><path d=\\"M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z\\"/><circle cx=\\"12\\" cy=\\"12\\" r=\\"3\\"/></svg>";};button.addEventListener("click",()=>{input.type=input.type==="password"?"text":"password";render();});render();}const recovery=document.getElementById("recovery");const makeCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,"0")).join("");document.getElementById("recoverNext").value=makeCode();document.getElementById("recover").addEventListener("submit",async e=>{e.preventDefault();const button=e.target.querySelector("button"),status=document.getElementById("recoverStatus");button.disabled=true;try{const r=await fetch("/api/admin/team-recover",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({login:document.getElementById("recoverLogin").value.trim().toLowerCase(),bootstrap:document.getElementById("recoverOld").value,code:document.getElementById("recoverCode").value.trim(),password:document.getElementById("recoverPass").value,new_code:document.getElementById("recoverNext").value})});if(r.ok){e.target.reset();status.textContent="Доступ восстановлен. Войдите с новым паролем. / Sign in with your new password.";document.getElementById("recoverNext").value=makeCode();return;}status.textContent="Восстановление не выполнено. / Recovery failed.";}catch{status.textContent="Нет соединения. / Connection failed.";}finally{button.disabled=false;}});if(/^#team-invite=[a-f0-9]{64}$/.test(location.hash)){recovery.hidden=true;document.querySelector("main h1").textContent="Apukaveri · Активация аккаунта";document.querySelector('label[for="staffEmail"]').hidden=true;document.getElementById("staffEmail").hidden=true;document.getElementById("pass").autocomplete="new-password";document.getElementById("pass").minLength=16;document.querySelector('label[for="pass"]').textContent="Создайте свой пароль (от 16 символов)";document.querySelector("#login button").textContent="Активировать аккаунт";}document.getElementById("login").addEventListener("submit",async e=>{e.preventDefault();const button=e.target.querySelector("button"),status=document.getElementById("status");button.disabled=true;status.textContent="";try{const email=document.getElementById("staffEmail").value.trim().toLowerCase(),invite=location.hash.match(/^#team-invite=([a-f0-9]{64})$/)?.[1];const r=await fetch(invite?"/api/admin/team-activate":!email?"/api/admin/login":email.includes("@")?"/api/admin/staff-login":"/api/admin/team-login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,login:email,token:invite,password:document.getElementById("pass").value,remember:document.getElementById("rememberAdmin").checked})});if(r.ok){location.replace("/admin");return;}status.textContent=r.status===503?"Вход владельца ещё не настроен в Cloudflare.":"Вход не выполнен. Проверьте пароль.";}catch{status.textContent="Нет соединения.";}finally{button.disabled=false;}});</script></html>`;
