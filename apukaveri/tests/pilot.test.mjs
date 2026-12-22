import assert from "node:assert/strict";
import test from "node:test";
import cloud from "../server/cloud.mjs";
import { database } from "../server/local.mjs";
import { termsVersion, privacyVersion } from "../registration-terms.mjs";
import { password } from "../server/worker.mjs";

test("closed pilot protects routes and supports orders in both owner roles", async (t) => {
  const algorithm = { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048,
    publicExponent: Uint8Array.of(1, 0, 1), hash: "SHA-256" };
  const keys = await crypto.subtle.generateKey(algorithm, true, ["sign", "verify"]);
  const jwk = { ...await crypto.subtle.exportKey("jwk", keys.publicKey), kid: "test-key" };
  const issuer = "https://apukaveri-test.cloudflareaccess.com";
  const audience = "a".repeat(64);
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, issuer + "/cdn-cgi/access/certs");
    return Response.json({ keys: [jwk] });
  });
  const env = {
    MODE: "closed-pilot", PILOT_HOST: "pilot.example.invalid",
    ACCESS_ISSUER: issuer, ACCESS_AUDIENCE: audience, DB: database(),
    ASSETS: { fetch: async (request) => new Response(new URL(request.url).pathname) },
  };
  const [ownerEmail, customerEmail, helperEmail] = [
    "demo-owner@example.invalid", "demo-customer@example.invalid", "demo-helper@example.invalid",
  ];
  // The closed-pilot scenario creates its own fixtures, including fixed participant IDs.
  env.DB.prepare("DELETE FROM accounts WHERE email IN (?,?)").bind(customerEmail, helperEmail).run();
  const fixturePassword = "synthetic password for tests";
  for (const [index, email] of [ownerEmail, customerEmail, helperEmail].entries()) {
    await env.DB.prepare("INSERT INTO accounts(email,password,verified,owner) VALUES(?,?,1,?)")
      .bind(email, await password(fixturePassword, crypto.randomUUID()), Number(index === 0)).run();
    await env.DB.prepare("INSERT INTO profiles(user) SELECT id FROM accounts WHERE email=?")
      .bind(email).run();
  }
  async function token(claims = {}) {
    const encode = data => Buffer.from(JSON.stringify(data)).toString("base64url");
    const value = encode({ alg: "RS256", kid: jwk.kid }) + "." + encode({
      aud: [audience], iss: issuer, type: "app", email: "owner@example.invalid",
      exp: Math.floor(Date.now() / 1000) + 60, ...claims,
    });
    const signature = await crypto.subtle.sign(algorithm, keys.privateKey, new TextEncoder().encode(value));
    return value + "." + Buffer.from(signature).toString("base64url");
  }
  const origin = "https://" + env.PILOT_HOST;
  const request = (path, assertion, { cookie = "", body } = {}) => cloud.fetch(
    new Request(origin + path, {
      headers: { ...(assertion ? { "Cf-Access-Jwt-Assertion": assertion } : {}),
        Cookie: cookie, Origin: origin, "Content-Type": "application/json" },
      ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
    }), env,
  );
  assert.equal((await request("/")).status, 403);
  assert.equal((await request("/api/categories")).status, 403);
  assert.equal((await request("/", await token({ aud: ["other"] }))).status, 403);
  assert.equal((await request("/", await token({ exp: 1 }))).status, 403);
  const valid = await token();
  assert.equal((await request("/", valid.slice(0, valid.lastIndexOf(".") + 1) + "AAAA")).status, 403);
  const page = await request("/", valid);
  assert.equal(await page.text(), "/sandbox.html");
  assert.equal(page.headers.get("Cache-Control"), "private, no-store");
  assert.equal((await request("/api/register", valid, { body: {} })).status, 404);
  assert.equal((await request("/admin.html", valid)).status, 404);
  assert.equal((await request("/sw.js", valid)).status, 404);
  assert.equal((await request("/admin", valid)).status, 401);
  async function signIn(email) {
    const login = await request("/api/login", valid, { body: { email, password: fixturePassword } });
    assert.equal(login.status, 200);
    assert.match(login.headers.get("Set-Cookie"), /; Secure/);
    const cookie = login.headers.get("Set-Cookie").split(";")[0];
    return {
      cookie,
      send: (path, body) => request("/api/" + path, valid, { cookie, body }),
    };
  }
  const owner = await signIn(ownerEmail);
  const customer = await signIn(customerEmail);
  const helper = await signIn(helperEmail);
  assert.equal(await (await request("/admin", valid, { cookie: owner.cookie })).text(), "/admin.html");
  assert.equal((await request("/admin", null, { cookie: owner.cookie })).status, 403);
  assert.equal((await request("/admin", valid, { cookie: helper.cookie })).status, 403);
  assert.equal((await customer.send("admin/report")).status, 403);

  const schedule = {
    weekly: Object.fromEntries(Array.from({ length: 7 }, (_, day) =>
      [day, [{ start: "00:00", end: "24:00" }]],
    )),
  };
  for (const [actor, id] of [[owner, 1], [helper, 3]]) {
    const saved = await actor.send("profile", {
      alias: "Demo " + id, city: "Kitee", category: 3, schedule, available: true,
    });
    assert.equal(saved.status, 200);
  }

  const balance = async actor => (await (await actor.send("wallet")).json()).balance;
  for (const actor of [owner, customer]) {
    const topup = { cents: 4000, ref: crypto.randomUUID() };
    assert.equal((await actor.send("wallet/topup", topup)).status, 200);
    assert.equal((await actor.send("wallet/topup", topup)).status, 200);
    assert.equal(await balance(actor), 4000);
  }
  const base = Math.ceil(Date.now() / 60000) * 60000 + 3600000;
  for (const [index, [buyer, provider, target, outsider]] of [
    [owner, helper, 3, customer],
    [customer, owner, 1, helper],
  ].entries()) {
    const start = base + index * 7200000;
    const details = {
      description: "Synthetic test task with clear instructions", kind: "planned", target, city: "Kitee", category: 3, start,
      end: start + 3600000, labour: 4000,
    };
    const booking = await buyer.send("orders", details);
    assert.equal(booking.status, 201);
    const { id, fee } = await booking.json();
    assert.equal(fee, 600);
    const inbox = await (await provider.send("inbox")).json();
    assert.ok(inbox.items.some(item => item.order_id === id && item.seen === null));
    assert.ok(!(await (await outsider.send("inbox")).json()).items.some(item => item.order_id === id));
    assert.equal((await outsider.send("claim", { id })).status, 409);
    assert.equal((await provider.send("claim", { id })).status, 200);
    assert.equal((await buyer.send("orders", details)).status, 409);
    assert.equal((await buyer.send("rating", { id, stars: 5 })).status, 403);
    assert.equal((await buyer.send("confirm", { id, topic: "completion", answer: "yes" })).status, 409);
    assert.equal((await outsider.send("wallet/pay", { id })).status, 409);
    assert.equal((await buyer.send("wallet/pay", { id })).status, 200);
    assert.equal((await buyer.send("wallet/pay", { id })).status, 200);
    assert.equal(await balance(buyer), 0);
    assert.equal(await balance(provider), 0);
    assert.equal((await provider.send("confirm", { id, topic: "completion", answer: "yes" })).status, 403);
    assert.equal(await balance(provider), 0);
    assert.equal((await buyer.send("rating", { id, stars: 5 })).status, 403);
    assert.equal((await buyer.send("confirm", { id, topic: "completion", answer: "yes" })).status, 200);
    assert.equal((await buyer.send("confirm", { id, topic: "completion", answer: "yes" })).status, 200);
    assert.equal((await buyer.send("cancel", { id })).status, 409);
    assert.equal((await provider.send("cancel", { id })).status, 409);
    assert.equal((await buyer.send("rating", { id, stars: 5 })).status, 201);
    const wallet = await (await provider.send("wallet")).json();
    assert.equal(wallet.balance, 3400);
    assert.equal(wallet.entries.filter(entry => entry.kind === "earning" && entry.order_id === id).length, 1);
  }
  const payout = { cents: 1000, ref: crypto.randomUUID() };
  assert.equal((await helper.send("wallet/withdraw", payout)).status, 200);
  assert.equal((await helper.send("wallet/withdraw", payout)).status, 200);
  assert.equal(await balance(helper), 2400);
  assert.equal((await helper.send("wallet/withdraw", { cents: 2500, ref: crypto.randomUUID() })).status, 409);

  const start = base + 14400000;
  const next = await (await helper.send("orders", {
    description: "Synthetic test task with clear instructions", kind: "planned", target: 1, city: "Kitee", category: 3,
    start, end: start + 3600000, labour: 1000,
  })).json();
  assert.equal((await owner.send("claim", { id: next.id })).status, 200);
  assert.equal((await helper.send("wallet/pay", { id: next.id })).status, 200);
  assert.equal(await balance(helper), 1400);
  async function cancelAgreed(id, proposer, recipient) {
    assert.equal((await proposer.send("cancel",{id})).status,409);
    const thread=await (await proposer.send("chat/thread?id="+id)).json();
    assert.equal((await proposer.send("chat/propose",{id,kind:"cancel",reason:"Changed plans",revision:thread.order.revision})).status,201);
    const proposal=(await (await recipient.send("chat/thread?id="+id)).json()).pending_id;
    assert.equal((await recipient.send("chat/decide",{id,proposal,decision:"accepted"})).status,200);
    assert.equal((await recipient.send("chat/decide",{id,proposal,decision:"accepted"})).status,409);
  }
  await cancelAgreed(next.id,owner,helper);
  assert.equal(await balance(helper), 2400);
  const report = await (await owner.send("admin/report")).json();
  assert.equal(report.orders.filter(order => order.completed).length, 2);
  assert.equal(report.totals.accrual, 1200);
  assert.equal(report.totals.payout, undefined);

  async function acceptedOrder(offset) {
    const start = base + offset * 3600000;
    const booking = await helper.send("orders", {
      description: "Synthetic test task with clear instructions", kind: "planned", target: 1, city: "Kitee", category: 3,
      start, end: start + 3600000, labour: 4000,
    });
    assert.equal(booking.status, 201);
    const { id } = await booking.json();
    assert.equal((await owner.send("claim", { id })).status, 200);
    return id;
  }
  const confirm = (actor, id, answer = "yes") =>
    actor.send("confirm", { id, topic: "completion", answer });
  const status = async id => (await (await helper.send("orders")).json())
    .find(order => order.id === id).card_status;
  const direct = await acceptedOrder(6);
  assert.equal((await customer.send("payment/reserve", { id: direct })).status, 409);
  const reserves = await Promise.all([1, 2].map(() => helper.send("payment/reserve", { id: direct })));
  assert.ok(reserves.every(response => response.status === 200));
  const reserved = await env.DB.prepare("SELECT cents FROM test_card_payments WHERE order_id=?")
    .bind(direct).first();
  assert.equal(reserved.cents, 4600);
  assert.equal(await status(direct), "reserved");
  assert.equal(await balance(helper), 2400);
  assert.equal((await helper.send("wallet/pay", { id: direct })).status, 409);
  assert.equal((await confirm(owner, direct)).status, 403);
  assert.equal(await balance(owner), 3400);
  await env.DB.prepare("UPDATE test_card_payments SET expires=0 WHERE order_id=?").bind(direct).run();
  assert.equal(await status(direct), "expired");
  assert.equal((await confirm(helper, direct)).status, 409);
  assert.equal((await helper.send("payment/reserve", { id: direct })).status, 200);
  const completions = await Promise.all([1, 2].map(() => confirm(helper, direct)));
  assert.ok(completions.every(response => response.status === 200));
  assert.equal(await status(direct), "captured");
  assert.equal(await balance(owner), 7400);
  assert.equal((await helper.send("rating", { id: direct, stars: 5 })).status, 201);
  const earnings = (await (await owner.send("inbox")).json()).earnings;
  assert.deepEqual(earnings.filter(entry => entry.order_id === direct), [{ order_id: direct, cents: 4000 }]);

  const cancelled = await acceptedOrder(8);
  assert.equal((await helper.send("payment/reserve", { id: cancelled })).status, 200);
  await cancelAgreed(cancelled,helper,owner);
  assert.equal(await status(cancelled), "released");

  const disputed = await acceptedOrder(10);
  assert.equal((await helper.send("payment/reserve", { id: disputed })).status, 200);
  assert.equal((await confirm(owner, disputed)).status, 403);
  assert.equal((await confirm(helper, disputed, "dispute")).status, 200);
  assert.equal((await confirm(helper, disputed)).status, 409);
  assert.equal((await helper.send("admin/release-test-payment", { id: disputed })).status, 403);
  assert.equal(await status(disputed), "reserved");
  assert.equal((await owner.send("admin/release-test-payment", { id: disputed })).status, 200);
  assert.equal(await status(disputed), "released");
  assert.equal(await balance(owner), 7400);

  const future = await acceptedOrder(24 * 8);
  assert.equal((await helper.send("payment/reserve", { id: future })).status, 409);


  env.PILOT_ROLE_EMAILS = JSON.stringify({ customer: "buyer@example.com", helper: "helper@example.com" });
  assert.equal((await request("/", valid)).status, 403);
  const buyerToken = await token({ email: "BUYER@example.com" });
  const helperToken = await token({ email: "helper@example.com" });
  const buyerRequest = (path, body) => request("/api/" + path, buyerToken, {body, cookie: owner.cookie});
  const helperRequest = (path, body) => request("/api/" + path, helperToken, {body});
  assert.deepEqual(await (await buyerRequest("pilot-role")).json(), {role: "customer"});
  assert.equal((await buyerRequest("me")).status, 401);
  assert.equal((await buyerRequest("register", {})).status, 400);
  const acknowledgement = {termsVersion, privacyVersion, locale: "ru"};
  assert.equal((await buyerRequest("register", {...acknowledgement, role: "helper", email: helperEmail})).status, 201);
  assert.equal((await buyerRequest("register", acknowledgement)).status, 201);
  assert.equal((await helperRequest("register", acknowledgement)).status, 201);
  const buyerAccount = await (await buyerRequest("me")).json();
  const helperAccount = await (await helperRequest("me")).json();
  assert.equal(buyerAccount.pilot_role, "customer");
  assert.equal(buyerAccount.owner, 0);
  assert.equal(helperAccount.pilot_role, "helper");
  assert.notEqual(buyerAccount.id, helperAccount.id);
  assert.equal((await buyerRequest("admin/report")).status, 403);
  assert.equal((await buyerRequest("profile", {})).status, 403);
  // Personal profile is editable by both roles without granting helper permissions.
  const personal={alias:"Test Customer",city:"Kitee",languages:["fi","ru"]};
  assert.equal((await buyerRequest("profile/personal", {...personal,alias:"<script>"})).status,400);
  assert.equal((await buyerRequest("profile/personal", {...personal,languages:["xx"]})).status,400);
  assert.equal((await buyerRequest("profile/personal", {...personal,city:"invalid-city"})).status,400);
  assert.equal((await buyerRequest("profile/personal", {...personal,role:"helper",owner:1,services:[3],available:true,user:helperAccount.id})).status,200);
  const personalSaved=await (await buyerRequest("me")).json();
  assert.equal(personalSaved.alias,personal.alias);
  assert.deepEqual(JSON.parse(personalSaved.languages),personal.languages);
  assert.equal(personalSaved.pilot_role,"customer");
  assert.equal(personalSaved.owner,0);
  assert.deepEqual(personalSaved.services,buyerAccount.services);
  assert.equal(personalSaved.available,buyerAccount.available);
  assert.equal((await (await helperRequest("me")).json()).alias,helperAccount.alias);
  assert.equal((await buyerRequest("claim", {})).status, 403);
  assert.equal((await helperRequest("orders", {})).status, 403);
  env.DB.prepare("UPDATE profiles SET helper_bio=?,helper_experience=? WHERE user=?")
    .bind("Synthetic helper available for dog walking", "Three years of volunteer work", helperAccount.id).run();
  env.DB.prepare("INSERT INTO helper_business(helper,business_id,business_name,status) VALUES(?,?,?,'test_approved')")
    .bind(helperAccount.id, "1234567-1", "Synthetic test business").run();
  assert.equal((await helperRequest("profile", {
    alias: "Demo " + helperAccount.id, city: "Kitee", category: 3, schedule, available: true,
  })).status, 200);
  const pilotStart = base + 12 * 3600000;
  const pilotOrder = await buyerRequest("orders", {
    description: "Synthetic test task with clear instructions", kind: "planned", target: helperAccount.id, city: "Kitee", category: 3,
    start: pilotStart, end: pilotStart + 3600000, labour: 4000,
  });
  assert.equal(pilotOrder.status, 201);
  const created = await pilotOrder.json();
  assert.equal((await helperRequest("claim", { id: created.id })).status, 200);
  assert.equal((await buyerRequest("payment/reserve", { id: created.id })).status, 200);
  const confirmation = { id: created.id, topic: "completion", answer: "yes" };
  assert.equal((await helperRequest("confirm", confirmation)).status, 403);
  assert.equal((await buyerRequest("confirm", confirmation)).status, 200);
  assert.equal((await buyerRequest("rating", { id: created.id, stars: 5 })).status, 201);

});

test("invitation pilot uses separate accounts and enforces roles without Access", async () => {
  const host = "pilot.example.invalid";
  const env = {
    MODE: "invitation-pilot", PILOT_HOST: host, DB: database(),
    ASSETS: { fetch: async request => new Response(new URL(request.url).pathname) },
  };
  const invitePassword = "test credential only";
  for (const role of ["customer", "helper"]) {
    const email = "demo-" + role + "@example.invalid";
    const updated = await env.DB.prepare("UPDATE accounts SET password=? WHERE email=? AND pilot_role=?")
      .bind(await password(invitePassword, crypto.randomUUID()), email, role).run();
    assert.equal(updated.meta.changes, 1);
  }
  const send = (path, body, cookie) => cloud.fetch(new Request("https://" + host + path, {
    headers: { Origin: "https://" + host, "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
  }), env);
  assert.equal(await (await send("/")).text(), "/sandbox.html");
  assert.equal((await cloud.fetch(new Request("https://other.example.invalid/"), env)).status, 403);
  assert.equal((await send("/api/me")).status, 401);
  assert.equal((await send("/api/register", {})).status, 404);
  for (const role of ["customer", "helper"]) {
    const login = await send("/api/login", { email: "demo-" + role + "@example.invalid", password: invitePassword });
    assert.equal(login.status, 200);
    assert.match(login.headers.get("Set-Cookie"), /HttpOnly; SameSite=Strict; Path=\/; Secure/);
    const cookie = login.headers.get("Set-Cookie").split(";")[0];
    assert.equal((await (await send("/api/me", null, cookie)).json()).pilot_role, role);
    assert.equal((await send(role === "customer" ? "/api/claim" : "/api/orders", {}, cookie)).status, 403);
    assert.match(await (await send("/admin",null,cookie)).text(),/<form id="login">/);
    assert.equal((await send("/api/admin/report",null,cookie)).status,401);
    assert.equal((await send("/api/logout", {}, cookie)).status, 200);
    assert.equal((await send("/api/me", null, cookie)).status, 401);
  }
  assert.equal((await send("/api/admin/login",{password:"x".repeat(32)})).status,503);
  env.PILOT_ADMIN_PASSWORD="test-only-owner-secret-".repeat(3);
  assert.equal((await send("/api/admin/login",{password:"x".repeat(32)})).status,401);
  const ownerLogin=await send("/api/admin/login",{password:env.PILOT_ADMIN_PASSWORD});
  assert.equal(ownerLogin.status,200);
  const ownerCookie=ownerLogin.headers.get("Set-Cookie").split(";")[0];
  assert.match(ownerCookie,/^ak_admin_session=/);
  assert.equal(await (await send("/admin",null,ownerCookie)).text(),"/admin.html");
  assert.equal((await send("/api/admin",null,ownerCookie)).status,200);
  assert.equal((await send("/api/chat/support-list",null,ownerCookie)).status,200);
  assert.equal((await send("/api/me",null,ownerCookie)).status,401);
  assert.equal((await send("/api/admin/logout",{},ownerCookie)).status,200);
  assert.equal((await send("/api/admin",null,ownerCookie)).status,401);

});
