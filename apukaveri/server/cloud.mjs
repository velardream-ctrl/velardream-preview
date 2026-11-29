export { LiveUpdates } from "./live-updates.mjs";
import { pushWorker } from "./pilot-push.mjs";
import worker from "./worker.mjs";
import { pilotIdentity } from "./access.mjs";

export default {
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
      requireTestPayment: pilot || invitationPilot,
      invitationPilot,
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
    if (invitationPilot && url.pathname === "/pilot-push.js") return new Response(pushWorker,{headers:{"Content-Type":"text/javascript","Cache-Control":"no-cache"}});
    if (url.pathname.startsWith("/api/")) {
      const response=await worker.fetch(request, serverEnv);
      // All subscribers receive only a generic wake-up signal. Each subsequent API read
      // is authenticated and scoped to its own user. Do not forward content or IDs.
      const quiet=new Set(["/api/login","/api/register","/api/push/subscribe","/api/search","/api/pilot-role","/api/logout"]);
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
      if (!check.ok) return check;
      const page = await env.ASSETS.fetch(new Request(new URL("/admin.html", url), request));
      const responseHeaders = new Headers(page.headers);
      responseHeaders.set("Cache-Control", "private, no-store");
      return new Response(page.body, { status: page.status, headers: responseHeaders });
    }

    if (invitationPilot && url.pathname === "/account.html") {
      return Response.redirect(new URL("/", url), 302);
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

const publicPaths = new Set([
  "/release.json", "/", "/index.html", "/account.html", "/account.webmanifest", "/account-worker.js", "/dispatch.html", "/sandbox.html",
  "/location-select.mjs", "/finnish-cities.mjs", "/availability.mjs", "/helper-profile.js", "/sandbox.mjs", "/order-chat-ui.mjs", "/theme.mjs", "/registration-terms.mjs", "/owner.mjs",
  "/service-categories.mjs", "/profile-languages.mjs", "/profile-tools.mjs", "/helsinki.mjs", "/manifest.webmanifest", "/sw.js",
  "/logo.svg", "/icon192.png", "/icon512.png",
]);

const pilotPaths = new Set([
  "/manifest.webmanifest", "/release.json",
  "/", "/sandbox.html", "/sandbox.mjs", "/order-chat-ui.mjs", "/theme.mjs", "/registration-terms.mjs", "/owner.mjs",
  "/availability.mjs", "/location-select.mjs", "/profile-languages.mjs", "/profile-tools.mjs",
  "/helsinki.mjs", "/logo.svg", "/icon192.png", "/icon512.png",
]);
