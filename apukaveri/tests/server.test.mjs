import { termsVersion, privacyVersion } from "../registration-terms.mjs";
import { resolveHelsinki } from "../helsinki.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import worker, { covers } from "../server/worker.mjs";
import { database } from "../server/local.mjs";
test("Helsinki spring gap, repeated autumn hour, overrides and breaks", () => {
  assert.equal(resolveHelsinki("2026-03-29", "03:30"), null);
  assert.equal(
    resolveHelsinki("2026-10-25", "03:30", true) -
      resolveHelsinki("2026-10-25", "03:30"),
    3600000,
  );
  const sun = { weekly: { 0: [{ start: "03:00", end: "04:00" }] } };
  const check = (a, b) => covers(sun, Date.parse(a), Date.parse(b));
  assert(check("2026-10-25T00:00Z", "2026-10-25T02:00Z"));
  assert(!check("2026-03-29T00:00Z", "2026-03-29T02:00Z"));
  sun.overrides = { "2026-10-25": [] };
  assert(!check("2026-10-25T00:00Z", "2026-10-25T01:00Z"));
});
test("synthetic account, permissions, persistence, concurrent claims and reset", async () => {
  let mail;
  const env = {
    DB: database(),
    MODE: "synthetic",
    deliver: (e, p, c) => (mail = c),
  };
  // This scenario creates its own accounts and uses their deterministic IDs.
  env.DB.prepare("DELETE FROM accounts WHERE email IN (?,?)").bind("demo-customer@example.invalid","demo-helper@example.invalid").run();
  const api = (path, data, cookie = "") =>
    worker.fetch(
      new Request("http://localhost/api/" + path, {
        method: data ? "POST" : "GET",
        headers: {
          Origin: "http://localhost",
          "Content-Type": "application/json",
          Cookie: cookie,
        },
        ...(data ? { body: JSON.stringify(data) } : {}),
      }),
      env,
    );
  const password = "synthetic password only";
  async function signup(n) {
    const body = { email: "demo-" + n + "@example.invalid", password };
    assert.equal((await api("register", body)).status, 400);
    assert.equal((await api("register", { ...body, termsVersion, privacyVersion: "old", locale: "fi" })).status, 400);
    assert.equal((await api("register", { ...body, termsVersion, privacyVersion, locale: "fi" })).status, 201);
    const acceptance = await env.DB.prepare(
      "SELECT terms_version,privacy_version,language,accepted_at FROM registration_terms JOIN accounts ON account_id=id WHERE email=?",
    ).bind(body.email).first();
    assert.equal(acceptance.terms_version, termsVersion);
    assert.equal(acceptance.privacy_version, privacyVersion);
    assert.equal(acceptance.language, "fi");
    assert.ok(acceptance.accepted_at > 0);
    assert.equal((await api("login", body)).status, 401);
    assert.equal((await api("verify", { code: mail })).status, 200);
    assert.equal((await api("verify", { code: mail })).status, 400);
    return (await api("login", body)).headers.get("Set-Cookie").split(";")[0];
  }
  const [customer, p, q, otherCustomer] = [await signup(1), await signup(2), await signup(3), await signup(4)];
  assert.equal((await api("admin", null, p)).status, 403);
  assert.equal((await api("me")).status, 401);
  env.DB.prepare("UPDATE accounts SET owner=1 WHERE id=1").bind().run();
  assert.equal((await api("admin", null, customer)).status, 200);
  const feeInput = { labour: 4000, reimbursement: 500, processing: 200 };
  assert.equal((await api("admin/customer-fee-preview", feeInput, p)).status, 403);
  const estimate = await api("admin/customer-fee-preview", feeInput, customer);
  assert.deepEqual(await estimate.json(), {
    currency: "EUR", labour: 4000, reimbursement: 500, serviceFee: 600,
    customerTotal: 5100, helperTotal: 4500, estimatedPlatformMargin: 400,
  });
  assert.equal((await api("admin/customer-fee-preview", {
    ...feeInput, labour: -1,
  }, customer)).status, 400);
  const free = await api("admin/customer-fee-preview", { ...feeInput, labour: 0 }, customer);
  assert.equal((await free.json()).serviceFee, 0);
  const schedule = {
    weekly: Object.fromEntries(
      Array.from({ length: 7 }, (_, i) => [
        i,
        [{ start: "00:00", end: "24:00" }],
      ]),
    ),
  };
  for (const actor of [p, q])
    assert.equal(
      (
        await api(
          "profile",
          {
            alias: "Demo 1",
            city: "Kitee",
            category: 3,
            available: true,
            languages: ["fi", "ru"],
            schedule,
          },
          actor,
        )
      ).status,
      200,
    );
  const start = Math.ceil(Date.now() / 60000) * 60000 + 3600000,
    order = {
      description: "Synthetic test task with clear instructions",
      kind: "urgent",
      city: "Kitee",
      category: 3,
      start,
      end: start + 3600000,
    };
  assert.equal(
    (await api("orders", { ...order, category: 1 }, customer)).status,
    403,
  );
  const locations = await (await api("locations")).json();
  assert.equal(locations.length, 108);
  assert.equal(new Set(locations.map(({ id }) => id)).size, 108);
  for (const id of ["FI-091", "FI-167", "FI-260", "FI-638"])
    assert.ok(locations.some((location) => location.id === id));
  assert.ok(locations.every(({ country, timezone }) =>
    country === "FI" && timezone === "Europe/Helsinki"));
  for (const city of ["Ilomantsi", "Unknown"]) {
    assert.equal((await api("profile", {
      alias: "Demo 1", city, category: 3, available: true, schedule,
    }, p)).status, 400);
    assert.equal((await api("search", { ...order, city }, customer)).status, 400);
    assert.equal((await api("orders", { ...order, city }, customer)).status, 400);
  }
  assert.equal((await (await api("me", null, p)).json()).city, "Kitee");
  const languageProfile = { alias: "Demo 1", city: "Kitee", category: 3, available: true, schedule };
  assert.equal((await api("profile", { ...languageProfile, languages: ["uk"] }, p)).status, 400);
  assert.equal((await api("profile", { ...languageProfile, languages: ["fi", "fi"] }, p)).status, 400);
  assert.equal((await api("profile", languageProfile, p)).status, 200);
  assert.deepEqual(JSON.parse((await (await api("me", null, p)).json()).languages), ["fi", "ru"]);

  async function mutualCancel(id, proposer, recipient) {
    const o=(await (await api("orders",null,proposer)).json()).find(o=>o.id===id);
    assert.equal((await api("cancel",{id},proposer)).status,409);
    assert.equal((await api("chat/propose",{id,kind:"cancel",reason:"Changed plans",revision:o.revision},proposer)).status,201);
    const thread=(await (await api("chat/thread?id="+id,null,recipient)).json());
    assert.equal((await api("chat/decide",{id,proposal:thread.pending_id,decision:"accepted"},recipient)).status,200);
  }
  // Multi-service subscriptions must persist and participate in every order path.
  const multiple={...languageProfile,services:[3,10,5]};
  for(const services of [[],[3,3],[3,1],[3,999],["3"]])
    assert.equal((await api("profile",{...multiple,services},p)).status,400);
  assert.equal((await api("profile",multiple,p)).status,200);
  assert.deepEqual((await (await api("me",null,p)).json()).services,[3,10,5]);
  const multiSlot={...order,start:start+864000000,end:order.end+864000000};
  const find=async category=>(await (await api("search",{...multiSlot,category},customer)).json());
  assert.ok((await find(3)).some(h=>h.user===2));
  assert.deepEqual((await find(10)).map(h=>h.user),[2]);
  assert.deepEqual((await find(5)).map(h=>h.user),[2]);
  assert.ok(!(await find(4)).some(h=>h.user===2));
  const multiOrder=await api("orders",{...multiSlot,category:10},customer);
  assert.equal(multiOrder.status,201);
  const multiId=(await multiOrder.json()).id;
  assert.ok((await (await api("inbox",null,p)).json()).items.some(o=>o.order_id===multiId));
  assert.ok(!(await (await api("inbox",null,q)).json()).items.some(o=>o.order_id===multiId));
  assert.equal((await api("claim",{id:multiId},q)).status,409);
  assert.equal((await api("claim",{id:multiId},p)).status,200);
  assert.ok(!(await find(3)).some(h=>h.user===2));
  assert.equal((await api("offers/decision",{id:multiId,candidate:2,decision:"approve"},customer)).status,200);
  assert.ok(!(await find(5)).some(h=>h.user===2));
  assert.equal((await api("profile",{...multiple,services:[3,5]},p)).status,200);
  assert.ok((await (await api("orders",null,p)).json()).some(o=>o.id===multiId&&o.provider===2));
  await mutualCancel(multiId,customer,p);
  assert.ok(!(await find(10)).some(h=>h.user===2));
  const multiDirect=await api("orders",{...multiSlot,category:5,kind:"planned",target:2},customer);
  assert.equal(multiDirect.status,201);
  const multiDirectId=(await multiDirect.json()).id;
  assert.equal((await api("claim",{id:multiDirectId},p)).status,200);
  await mutualCancel(multiDirectId,p,customer);
  assert.equal((await api("profile",languageProfile,p)).status,200);
  assert.deepEqual((await (await api("me",null,p)).json()).services,[3]);

  // Editing a public request must invalidate stale acceptance and preserve its ID and price.
  const editSlot={...order,start:start+1036800000,end:order.end+1036800000};
  const editCreated=await api("orders",editSlot,customer);
  assert.equal(editCreated.status,201);
  const editId=(await editCreated.json()).id;
  const editTime={id:editId,revision:0,start:editSlot.start+7200000,end:editSlot.end+7200000};
  assert.equal((await api("orders/reschedule",editTime,q)).status,409);
  assert.equal((await api("orders/reschedule",editTime,customer)).status,200);
  const edited=(await (await api("orders",null,customer)).json()).find(o=>o.id===editId);
  assert.equal(edited.start,editTime.start);
  assert.equal(edited.revision,1);
  assert.equal(edited.labour,editSlot.labour??0);
  // Available work is visible in chat before any claim; pair identity is private.
  const preList=(await (await api("chat/list",null,p)).json());
  assert.ok(preList.some(x=>x.id===editId&&x.helper===2&&x.preliminary&&x.can_write));
  assert.equal((await api("chat/pre/thread?id="+editId+"&helper=2",null,otherCustomer)).status,404);
  assert.equal((await api("chat/pre/send",{id:editId,helper:2,text:"Can I bring my own supplies?"},p)).status,201);
  const preThread=await (await api("chat/pre/thread?id="+editId+"&helper=2",null,customer)).json();
  assert.equal(preThread.messages.at(-1).body,"Can I bring my own supplies?");
  assert.equal(preThread.can_propose,false);
  assert.equal((await api("chat/pre/thread?id="+editId+"&helper=2",null,q)).status,404);
  assert.equal((await api("chat/pre/read",{id:editId,helper:2,last:preThread.messages.at(-1).id},customer)).status,200);
  assert.equal((await api("chat/pre/send",{id:editId,helper:2,text:"Yes, thank you."},customer)).status,201);
  const stillOpen=(await (await api("orders",null,customer)).json()).find(o=>o.id===editId);
  assert.equal(stillOpen.provider,null);
  assert.equal(stillOpen.candidate,null);
  assert.equal((await api("claim",{id:editId,revision:0},p)).status,409);
  assert.equal((await api("claim",{id:editId,revision:1},p)).status,200);
  assert.equal((await api("orders/delete",{id:editId,revision:1},customer)).status,409);
  assert.equal((await api("orders/reschedule",{...editTime,revision:1},customer)).status,409);
  assert.equal((await api("offers/decision",{id:editId,candidate:2,decision:"approve"},customer)).status,200);
  assert.equal((await api("orders/delete",{id:editId,revision:1},customer)).status,409);
  assert.equal((await (await api("chat/pre/thread?id="+editId+"&helper=2",null,p)).json()).promoted,true);
  const promoted=(await (await api("chat/thread?id="+editId,null,p)).json());
  assert.deepEqual(promoted.messages.map(m=>m.body),["Can I bring my own supplies?","Yes, thank you."]);
  assert.ok(!(await (await api("chat/list",null,p)).json()).some(x=>x.id===editId&&x.preliminary));
  assert.equal((await api("chat/pre/send",{id:editId,helper:2,text:"duplicate"},p)).status,409);
  // Chat belongs only to actual participants.
  assert.equal((await api("chat/thread?id="+editId,null,q)).status,404);
  assert.equal((await api("chat/send",{id:editId,text:"outsider"},q)).status,404);
  assert.equal((await api("chat/support-read",{id:editId},customer)).status,403);
  assert.equal((await api("chat/send",{id:editId,text:"Can we move?"},p)).status,201);
  const inboxChat=(await (await api("chat/list",null,customer)).json()).find(x=>x.id===editId);
  assert.equal(inboxChat.unread,1);
  const received=(await (await api("chat/thread?id="+editId,null,customer)).json());
  assert.equal(received.messages.at(-1).body,"Can we move?");
  assert.equal((await api("chat/read",{id:editId,last:received.messages.at(-1).id},customer)).status,200);
  assert.equal((await (await api("chat/thread?id="+editId,null,p)).json()).other_read,received.messages.at(-1).id);
  const move={id:editId,kind:"move",reason:"Changed plans",revision:1,start:editTime.start+3600000,end:editTime.end+3600000};
  assert.equal((await api("chat/propose",move,p)).status,201);
  let pendingMove=(await (await api("chat/thread?id="+editId,null,customer)).json()).pending_id;
  assert.equal((await api("chat/decide",{id:editId,proposal:pendingMove,decision:"accepted"},p)).status,409);
  assert.equal((await api("chat/decide",{id:editId,proposal:pendingMove,decision:"rejected"},customer)).status,200);
  assert.equal((await (await api("chat/thread?id="+editId,null,p)).json()).order.start,editTime.start);
  assert.equal((await api("chat/propose",move,p)).status,201);
  pendingMove=(await (await api("chat/thread?id="+editId,null,customer)).json()).pending_id;
  assert.equal((await api("chat/decide",{id:editId,proposal:pendingMove,decision:"accepted"},customer)).status,200);
  assert.equal((await (await api("chat/thread?id="+editId,null,p)).json()).order.start,move.start);
  assert.equal((await api("chat/decide",{id:editId,proposal:pendingMove,decision:"accepted"},customer)).status,409);
  assert.equal((await api("chat/support",{id:editId},p)).status,200);
  assert.equal((await api("chat/support-read",{id:editId},customer)).status,200);
  await mutualCancel(editId,customer,p);
  assert.equal((await api("chat/send",{id:editId,text:"closed"},p)).status,409);
  const repeat=await api("orders/reschedule",{...editTime,revision:3,start:editTime.start+86400000,end:editTime.end+86400000},customer);
  assert.equal(repeat.status,201);
  const newId=(await repeat.json()).id;
  assert.notEqual(newId,editId);
  const history=(await (await api("orders",null,customer)).json());
  assert.ok(history.find(o=>o.id===editId).cancelled);
  assert.equal(history.find(o=>o.id===newId).repeated_from,editId);
  assert.equal((await api("orders/delete",{id:newId,revision:0},q)).status,409);
  assert.equal((await api("orders/delete",{id:newId,revision:0},customer)).status,200);
  assert.ok(!(await (await api("orders",null,customer)).json()).some(o=>o.id===newId));
  assert.ok(!(await (await api("inbox",null,p)).json()).items.some(o=>o.order_id===newId));
  assert.equal((await api("claim",{id:newId},p)).status,409);

  const make = async () =>
    (await (await api("orders", order, customer)).json()).id;
  const id = await make();
  const inbox = async (actor) => (await api("inbox", null, actor)).json();
  assert.deepEqual(await inbox(p), { unread: 1, items: [{ order_id: id, seen: null }] });
  assert.deepEqual(await inbox(customer), { unread: 0, items: [] });
  assert.equal((await api("offers/view", { id }, customer)).status, 404);
  assert.equal((await api("offers/view", { id }, p)).status, 200);
  assert.equal((await inbox(p)).unread, 0);
  assert.equal((await inbox(q)).unread, 1);
  const race = await Promise.all([p, q].map((c) => api("claim", { id }, c)));
  assert.deepEqual(race.map((x) => x.status).sort(), [200, 409]);
  const winner = race[0].status === 200 ? p : q;
  const pending = (await (await api("orders",null,customer)).json()).find(o=>o.id===id);
  assert.equal(pending.provider,null);
  assert.ok(pending.candidate);
  assert.equal((await api("offers/decision",{id,candidate:pending.candidate,decision:"approve"},winner)).status,409);
  assert.equal((await api("offers/decision",{id,candidate:pending.candidate,decision:"approve"},customer)).status,200);
  const duplicate = await api("orders", order, customer);
  assert.equal(duplicate.status, 409);
  assert.equal((await duplicate.json()).error, "customer_occupied");
  const partial = await api("orders", { ...order, start: start + 1800000, end: start + 5400000 }, customer);
  assert.equal(partial.status, 409);
  const adjacent = await api("orders", { ...order, start: order.end, end: order.end + 3600000 }, customer);
  assert.equal(adjacent.status, 201);
  assert.equal((await api("cancel", { id: (await adjacent.json()).id }, customer)).status, 200);
  const loser = winner === p ? q : p;
  assert.ok(!(await inbox(loser)).items.some((item) => item.order_id === id));
  // An open listing is a real offer, not an inert notice.
  const listing = await (await api("orders", { ...order, kind: "listing" }, otherCustomer)).json();
  const listFor = async actor => (await (await api("orders", null, actor)).json())
    .find(item => item.id === listing.id);
  assert.equal(await listFor(winner), undefined);
  assert.equal((await listFor(loser)).can_claim, true);
  assert.ok((await inbox(loser)).items.some(item => item.order_id === listing.id));
  assert.equal((await api("claim", { id: listing.id }, otherCustomer)).status, 409);
  assert.equal((await api("claim", { id: listing.id }, winner)).status, 409);
  assert.equal((await api("claim", { id: listing.id }, loser)).status, 200);
  const reserved = await listFor(otherCustomer);
  assert.equal(reserved.provider,null);
  assert.ok(reserved.candidate);
  assert.equal(await listFor(winner),undefined);
  assert.equal((await api("claim", { id: listing.id }, winner)).status, 409);
  assert.equal((await api("cancel", { id: listing.id }, otherCustomer)).status, 200);
  // Same customer and time, different service and different helper is allowed.
  assert.equal((await api("profile", { ...languageProfile, category: 4 }, loser)).status, 200);
  const parallel = await api("orders", { ...order, category: 4 }, customer);
  assert.equal(parallel.status, 201);
  const parallelId = (await parallel.json()).id;
  assert.equal((await api("claim", { id: parallelId }, winner)).status, 409);
  assert.equal((await api("claim", { id: parallelId }, loser)).status, 200);
  const par = (await (await api("orders",null,customer)).json()).find(o=>o.id===parallelId);
  assert.equal((await api("offers/decision",{id:parallelId,candidate:par.candidate,decision:"approve"},customer)).status,200);
  await mutualCancel(parallelId,customer,loser);
  assert.equal((await api("profile", languageProfile, loser)).status, 200);
  const later = {
    ...order,
    start: start + 7200000,
    end: start + 10800000,
    labour: 4000,
    reimbursement: 1255,
    audience: "favourites",
  };
  assert.equal(
    (await api("favourites", { helper: 2, enabled: true }, customer)).status,
    200,
  );
  const shifted = await (await api("orders", { ...later, start: later.start + 7200000,
    end: later.end + 7200000, audience: "all", kind: "planned", target: 2 }, customer)).json();
  assert.ok((await inbox(p)).items.some(item => item.order_id === shifted.id));
  assert.ok(!(await inbox(q)).items.some(item => item.order_id === shifted.id));
  assert.equal((await api("profile", { ...languageProfile, available: false }, p)).status, 200);
  assert.ok(!(await inbox(p)).items.some(item => item.order_id === shifted.id));
  assert.equal((await api("profile", languageProfile, p)).status, 200);
  assert.equal((await api("cancel", { id: shifted.id }, customer)).status, 200);
  assert.ok(!(await inbox(p)).items.some(item => item.order_id === shifted.id));
  const invoice = await (await api("orders", later, customer)).json();
  assert.deepEqual(
    [invoice.percent, invoice.fee, invoice.reimbursement],
    [15, 600, 1255],
  );
  assert.equal((await api("claim", { id: invoice.id }, q)).status, 409);
  assert.equal((await api("claim", { id: invoice.id }, p)).status, 200);
  const proposed = (await (await api("orders",null,customer)).json()).find(o=>o.id===invoice.id);
  assert.equal(proposed.provider,null);
  assert.equal((await api("confirm",{id:invoice.id,topic:"completion",answer:"yes"},customer)).status,403);
  assert.equal((await api("offers/decision",{id:invoice.id,candidate:proposed.candidate,decision:"approve"},customer)).status,200);
  const cat = { id: 3, fi: "Testi", ru: "Тест", en: "Test", commission: 8 };
  assert.equal((await api("admin/category", cat, p)).status, 403);
  assert.equal((await api("admin/category", cat, customer)).status, 200);
  const updated = (await (await api("categories")).json()).find(
    (c) => c.id === 3,
  );
  assert.deepEqual(
    [updated.fi, updated.ru, updated.en, updated.commission],
    ["Testi", "Тест", "Test", 8],
  );
  const quote = await (
    await api("orders", { ...later, audience: "all", start: later.start + 86400000, end: later.end + 86400000 }, customer)
  ).json();
  assert.equal(quote.fee, 320);
  assert.equal(
    (await api("orders", { ...later, category: 13 }, customer)).status,
    400,
  );
  const matches = await (await api("search", later, customer)).json();
  assert.deepEqual(
    matches.map((x) => x.user),
    [3],
  );
  assert.deepEqual(Object.keys(matches[0]).sort(), [
    "alias",
    "category",
    "city",
    "helper_bio",
    "helper_experience",
    "helper_qualifications",
    "helper_references",
    "languages",
    "rating",
    "rating_count",
    "user",
  ]);
  const confirm = (topic, actor, id = invoice.id, answer = "yes") =>
    api("confirm", { id, topic, answer }, actor);
  const rate = (stars, actor = customer) => api("rating", { id: invoice.id, stars }, actor);
  assert.equal((await rate(5)).status, 403);
  assert.equal((await confirm("completion", q)).status, 403);
  assert.equal((await confirm("completion", p)).status, 403);
  let report = async () => (await api("admin/report", null, customer)).json();
  assert.equal((await report()).entries.length, 0);
  assert.equal((await confirm("completion", customer)).status, 200);
  assert.equal((await confirm("completion", customer)).status, 200);
  assert.equal((await rate(5, p)).status, 403);
  assert.equal((await rate(6)).status, 400);
  assert.equal((await rate(5)).status, 201);
  assert.equal((await rate(5)).status, 200);
  assert.equal((await rate(4)).status, 409);
  const ranked = await (await api("search", {
    ...order, start: order.start + 86400000, end: order.end + 86400000,
  }, customer)).json();
  assert.equal(ranked[0].user, 2);
  assert.equal(ranked[0].rating, 5);
  assert.equal(ranked[0].rating_count, 1);
  assert.equal(ranked[1].rating_count, 0);
  assert.equal((await report()).totals.accrual, 600);
  const entry = {
    id: invoice.id,
    kind: "fee_received",
    cents: 600,
    ref: "demo-receipt-1",
    reason: "=Test",
  };
  assert.equal((await api("admin/entry", entry, p)).status, 403);
  for (let i = 0; i < 2; i++)
    assert.equal((await api("admin/entry", entry, customer)).status, 200);
  assert.equal((await report()).totals.fee_received, 600);
  assert.equal(
    (await api("admin/entry", { ...entry, cents: 601 }, customer)).status,
    409,
  );
  assert.equal(
    (
      await api(
        "admin/entry",
        { ...entry, ref: "refund-001", kind: "refund", cents: 100 },
        customer,
      )
    ).status,
    200,
  );
  assert.match(
    await (await api("admin/export", null, customer)).text(),
    /"'=Test"/,
  );
  assert.equal(
    (await api("admin/policy", { rate: 10, split: true, cash: true }, customer))
      .status,
    200,
  );
  assert.equal(
    (
      await api(
        "admin/rate",
        { scope: "helper", subject: 3, rate: 5 },
        customer,
      )
    ).status,
    200,
  );
  const cash = await (
    await api(
      "orders",
      { ...later, audience: "all", target: 3, model: "cash", start: later.start + 172800000, end: later.end + 172800000 },
      customer,
    )
  ).json();
  assert.equal(cash.fee, 200);
  assert.equal((await api("claim", { id: cash.id }, q)).status, 200);
  for (const topic of ["cash", "completion"])
    for (const who of [customer, q])
      assert.equal((await confirm(topic, who, cash.id)).status, topic === "completion" && who === q ? 403 : 200);
  assert.equal((await report()).totals.cash_due, 200);
  assert.equal((await report()).invoices[0].outstanding, 200);
  const fresh = {...order,start:start+345600000,end:order.end+345600000};
  const retry = (await (await api("orders",fresh,otherCustomer)).json()).id;
  assert.equal((await api("claim",{id:retry},p)).status,200);
  assert.ok(!(await (await api("orders",null,q)).json()).some(o=>o.id===retry));
  assert.equal((await api("offers/decision",{id:retry,candidate:2,decision:"reject"},otherCustomer)).status,200);
  assert.ok((await inbox(q)).items.some(i=>i.order_id===retry));
  assert.ok(!(await (await api("orders",null,p)).json()).some(o=>o.id===retry));
  assert.equal((await api("claim",{id:retry},p)).status,409);
  assert.equal((await api("claim",{id:retry},q)).status,200);
  assert.equal((await api("offers/decision",{id:retry,candidate:3,decision:"approve"},otherCustomer)).status,200);
  const direct=(await (await api("orders",{...fresh,start:fresh.start+7200000,end:fresh.end+7200000,kind:"planned",target:2},otherCustomer)).json()).id;
  assert.equal((await api("offers/decline",{id:direct},p)).status,200);
  assert.equal((await api("claim",{id:direct},p)).status,409);
  assert.equal((await api("offers/reopen",{id:direct,target:3},otherCustomer)).status,200);
  assert.equal((await api("claim",{id:direct},q)).status,200);
  const cancelled = (await (await api("orders", { ...order, start: start + 259200000, end: order.end + 259200000 }, customer)).json()).id;
  assert.equal((await api("cancel", { id: cancelled }, customer)).status, 200);
  assert.equal((await api("claim", { id: cancelled }, q)).status, 409);
  await api("recover", { email: "demo-2@example.invalid" });
  assert.equal(
    (await api("reset", { code: mail, password: "replacement demo password" }))
      .status,
    200,
  );
  assert.equal((await api("me", null, p)).status, 401);
});
