// Synthetic credits only. This module does not contact payment providers.
export async function testWallet(path, post, body, user, sql, json, requireRating=false) {
  if (path === "/api/wallet" && !post) {
    const balance = await sql(
      "SELECT COALESCE(sum(cents),0) cents FROM test_wallet_entries WHERE account=?",
      user.id,
    ).first();
    const entries = await sql(
      "SELECT id,order_id,kind,cents,created FROM test_wallet_entries WHERE account=? ORDER BY id DESC LIMIT 20",
      user.id,
    ).all();
    return json({ balance: balance.cents, entries: entries.results });
  }
  if(path==="/api/wallet/topup/checkout"){
    if(!requireRating||user.pilot_role!=="customer"||user.owner)return json({},403);
    if(!post)return json({},405);
    if(!Number.isSafeInteger(body.cents)||body.cents<1||body.cents>100000||typeof body.ref!=="string"||!(/^[a-f0-9-]{36}$/).test(body.ref)||!["approved","declined","cancelled"].includes(body.outcome)||Object.keys(body).some(k=>!["cents","ref","outcome"].includes(k)))return json({error:"invalid_checkout"},400);
    if(!await sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='pilot_topup_attempts'").first())return json({error:"checkout_migration_required"},503);
    await sql("INSERT INTO pilot_topup_attempts(account,ref,cents,outcome,created) VALUES(?,?,?,?,?) ON CONFLICT(account,ref) DO NOTHING",user.id,body.ref,body.cents,body.outcome,Date.now()).run();
    const saved=await sql("SELECT cents,outcome,created FROM pilot_topup_attempts WHERE account=? AND ref=?",user.id,body.ref).first();
    if(!saved||saved.cents!==body.cents||saved.outcome!==body.outcome)return json({error:"checkout_conflict"},409);
    return json({simulation:true,outcome:saved.outcome,credited_cents:saved.outcome==="approved"?saved.cents:0,real_charge_cents:0});
  }
  if (path === "/api/payment/reserve" && post) {
    if (!Number.isSafeInteger(body.id)) return json({}, 400);
    const result = await sql(
      `INSERT INTO test_card_payments(order_id,cents,expires)
       SELECT id,labour+reimbursement+fee,unixepoch()+604800 FROM orders
       WHERE id=? AND customer=? AND provider IS NOT NULL AND cancelled=0 AND model='online'
         AND labour+reimbursement>0 AND end<= (unixepoch()+518400)*1000
         AND NOT EXISTS(SELECT 1 FROM test_wallet_entries WHERE ref='payment-'||orders.id)
         AND NOT EXISTS(SELECT 1 FROM confirmations WHERE order_id=orders.id AND (answer='dispute' OR actor=orders.customer))
       ON CONFLICT(order_id) DO UPDATE SET expires=excluded.expires
       WHERE status='reserved' AND expires<=unixepoch()`,
      body.id, user.id,
    ).run();
    const current = await sql(
      "SELECT status,expires FROM test_card_payments p JOIN orders o ON o.id=p.order_id WHERE o.id=? AND o.customer=?",
      body.id, user.id,
    ).first();
    return json({}, result.meta.changes || (current?.status === "reserved" &&
      current.expires > Date.now() / 1000) ? 200 : 409);
  }
  if (!post || !["/api/wallet/topup", "/api/wallet/withdraw", "/api/wallet/pay"].includes(path)) return;
  if (path.endsWith("/pay")) {
    if (!Number.isSafeInteger(body.id)) return json({}, 400);
    const ref = "payment-" + body.id;
    const previous = await sql(
      "SELECT account FROM test_wallet_entries WHERE ref=?", ref,
    ).first();
    if (previous) return json({}, previous.account === user.id ? 200 : 403);
    if(requireRating&&!(await sql("SELECT 1 FROM orders o WHERE o.id=? AND o.customer=? AND o.end<=? AND EXISTS(SELECT 1 FROM events e WHERE e.order_id=o.id AND e.actor=o.customer AND e.kind='rating_prepared') AND NOT EXISTS(SELECT 1 FROM order_disputes d WHERE d.order_id=o.id AND d.status='open')",body.id,user.id,Date.now()).first()))return json({error:"rating_required"},409);
    const result = await sql(
      "INSERT INTO test_wallet_entries(account,order_id,kind,cents,ref) SELECT customer,id,'payment',-(labour+reimbursement),? FROM orders WHERE id=? AND customer=? AND provider IS NOT NULL AND cancelled=0 AND model='online' AND labour+reimbursement>0 AND NOT EXISTS(SELECT 1 FROM confirmations WHERE order_id=orders.id) AND NOT EXISTS(SELECT 1 FROM test_card_payments WHERE order_id=orders.id) AND NOT EXISTS(SELECT 1 FROM order_disputes d WHERE d.order_id=orders.id AND d.status='open') ON CONFLICT(ref) DO NOTHING",
      ref, body.id, user.id,
    ).run();
    if (result.meta.changes) return json({}, 200);
    const existing = await sql("SELECT account FROM test_wallet_entries WHERE ref=?", ref).first();
    return json({}, existing?.account === user.id ? 200 : 409);
  }
  if (!Number.isSafeInteger(body.cents) || body.cents < 1 || body.cents > 100000 ||
      typeof body.ref !== "string" || !/^[a-f0-9-]{36}$/.test(body.ref)) {
    return json({}, 400);
  }
  if(requireRating&&path.endsWith("/topup")&&user.pilot_role!=="customer")return json({},403);
  const kind = path.endsWith("/topup") ? "topup" : "withdrawal";
  const cents = kind === "topup" ? body.cents : -body.cents;
  const ref = user.id + "-" + body.ref;
  const previous = await sql("SELECT kind,cents FROM test_wallet_entries WHERE ref=?", ref).first();
  if (previous) return json({}, previous.kind === kind && previous.cents === cents ? 200 : 409);
  await sql(
    "INSERT INTO test_wallet_entries(account,kind,cents,ref) VALUES(?,?,?,?) ON CONFLICT(ref) DO NOTHING",
    user.id, kind, cents, ref,
  ).run();
  const stored = await sql("SELECT kind,cents FROM test_wallet_entries WHERE ref=?", ref).first();
  return json({}, stored?.kind === kind && stored.cents === cents ? 200 : 409);
}
