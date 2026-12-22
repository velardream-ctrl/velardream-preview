// Owner-only reporting, synthetic adjustments and independent party attestations.
export async function finance(path, post, b, user, sql, db, json, url, requireTestPayment, requireRating=false) {
  if(path==="/api/rating/prepare"&&post){
    if(!Number.isSafeInteger(b.id)||!Number.isInteger(b.stars)||b.stars<1||b.stars>5)return json({},400);
    const r=await sql("INSERT INTO events(order_id,actor,kind,detail) SELECT o.id,o.customer,'rating_prepared',? FROM orders o WHERE o.id=? AND o.customer=? AND o.provider IS NOT NULL AND o.cancelled=0 AND o.deleted_at IS NULL AND o.end<=? AND NOT EXISTS(SELECT 1 FROM confirmations c WHERE c.order_id=o.id AND c.topic='completion') AND NOT EXISTS(SELECT 1 FROM events e WHERE e.order_id=o.id AND e.kind='completion_confirmed') AND NOT EXISTS(SELECT 1 FROM order_disputes d WHERE d.order_id=o.id AND d.status='open')",String(b.stars),b.id,user.id,Date.now()).run();
    return json(r.meta.changes?{stars:b.stars}:{error:"rating_unavailable"},r.meta.changes?200:409);
  }
  if (path === "/api/confirm" && post) {
    if (
      !["completion", "cash"].includes(b.topic) ||
      !["yes", "dispute"].includes(b.answer)
    )
      return json({}, 400);
    const order = await sql(
      "SELECT * FROM orders WHERE cancelled=0 AND id=? AND provider IS NOT NULL AND (customer=? OR provider=?)",
      b.id,
      user.id,
      user.id,
    ).first();
    if (!order) return json({}, 403);
    if (b.topic === "completion" && b.answer === "yes" && user.id !== order.customer) return json({},403);
    const ratingFlow=b.topic==="completion"&&b.answer==="yes"&&requireRating;
    const prepared=ratingFlow||requireRating&&b.topic==="cash"&&b.answer==="yes"&&user.id===order.customer?await sql("SELECT CAST(detail AS INTEGER) stars FROM events WHERE order_id=? AND actor=? AND kind='rating_prepared' ORDER BY seq DESC LIMIT 1",order.id,order.customer).first():null;
    const finalRating=ratingFlow?await sql("SELECT stars FROM ratings WHERE order_id=?",order.id).first():null;
    if(ratingFlow&&finalRating){const existing=await sql("SELECT answer FROM confirmations WHERE order_id=? AND actor=? AND topic='completion'",order.id,user.id).first();if(existing?.answer==="yes")return json({},200);}
    if((ratingFlow||requireRating&&b.topic==="cash"&&b.answer==="yes"&&user.id===order.customer)&&(!Number.isInteger(prepared?.stars)||prepared.stars<1||prepared.stars>5))return json({error:"rating_required"},409);
    if(ratingFlow&&order.end>Date.now())return json({error:"work_not_finished"},409);
    const card = await sql("SELECT status FROM test_card_payments WHERE order_id=?", order.id).first();
    if (b.topic === "completion" && b.answer === "yes" &&
        order.model === "online" && order.labour + order.reimbursement > 0 &&
        requireTestPayment &&
        !card && !(await sql("SELECT 1 AS paid FROM test_wallet_entries WHERE ref=?", "payment-" + order.id).first())) {
      return json({ error: "test_payment_required" }, 409);
    }
    if (b.topic === "cash" && !["cash", "split"].includes(order.model))
      return json({}, 400);
    const confirmation=sql(
      `INSERT OR IGNORE INTO confirmations SELECT id,?,?,? FROM orders o WHERE id=? AND cancelled=0
       AND NOT EXISTS(SELECT 1 FROM events WHERE order_id=o.id AND kind='completion_confirmed' AND ?='completion')
       AND NOT EXISTS(SELECT 1 FROM confirmations WHERE order_id=o.id AND answer='dispute' AND ?='yes')
       AND NOT EXISTS(SELECT 1 FROM order_disputes d WHERE d.order_id=o.id AND d.status='open' AND ?='yes')
       AND (?=0 OR (SELECT CAST(detail AS INTEGER) FROM events WHERE order_id=o.id AND actor=o.customer AND kind='rating_prepared' ORDER BY seq DESC LIMIT 1)=?)
       AND NOT EXISTS(SELECT 1 FROM test_card_payments p WHERE p.order_id=o.id AND
         (p.status<>'reserved' OR (?='yes' AND p.expires<=unixepoch())))`,
      user.id, b.topic, b.answer, order.id, b.topic, b.answer, b.answer, Number(ratingFlow||!!prepared), prepared?.stars??0, b.answer,
    );
    if(ratingFlow){
      // A single atomic batch: the chosen rating and existing completion/payment triggers commit together.
      // No new rating is published if the completion confirmation is rejected.
      await db.batch([confirmation,sql("INSERT INTO ratings(order_id,stars) SELECT o.id,? FROM orders o WHERE o.id=? AND o.customer=? AND o.cancelled=0 AND EXISTS(SELECT 1 FROM confirmations c WHERE c.order_id=o.id AND c.actor=o.customer AND c.topic='completion' AND c.answer='yes') AND NOT EXISTS(SELECT 1 FROM confirmations c WHERE c.order_id=o.id AND c.answer='dispute') AND NOT EXISTS(SELECT 1 FROM order_disputes d WHERE d.order_id=o.id AND d.status='open') ON CONFLICT(order_id) DO NOTHING",prepared.stars,order.id,user.id)]);
      const rating=await sql("SELECT stars FROM ratings WHERE order_id=?",order.id).first();
      if(rating?.stars!==prepared.stars)return json({error:"rating_not_saved"},409);
    }else await confirmation.run();
    const row = await sql(
      "SELECT answer FROM confirmations WHERE order_id=? AND actor=? AND topic=?",
      order.id,
      user.id,
      b.topic,
    ).first();
    return json({}, row?.answer === b.answer ? 200 : 409);
  }
  if (!path.startsWith("/api/admin/")) return;
  if (!user.owner) return json({}, 403);
  const audit = (kind, detail) =>
    sql(
      "INSERT INTO events(actor,kind,detail) VALUES(?,?,?)",
      user.id,
      kind,
      detail,
    );
  if(path==="/api/admin/users"&&!post)return json((await sql("SELECT a.id,a.pilot_role,a.verified,p.alias,p.city,p.available,(SELECT COUNT(*) FROM orders o WHERE o.deleted_at IS NULL AND (o.customer=a.id OR o.provider=a.id)) orders_count FROM accounts a LEFT JOIN profiles p ON p.user=a.id WHERE a.owner=0 ORDER BY a.id DESC LIMIT 500").all()).results);
  if (path === "/api/admin/release-test-payment" && post) {
    const result = await sql(
      `UPDATE orders SET cancelled=? WHERE id=? AND cancelled=0
       AND EXISTS(SELECT 1 FROM test_card_payments WHERE order_id=orders.id AND status='reserved')
       AND (end < (unixepoch()-86400)*1000 OR EXISTS(
         SELECT 1 FROM confirmations WHERE order_id=orders.id AND answer='dispute'))`,
      user.id, b.id,
    ).run();
    return json({}, result.meta.changes ? 200 : 409);
  }
  if (path === "/api/admin/customer-fee-preview" && post) {
    const { labour, reimbursement, processing } = b;
    if (![labour, reimbursement, processing].every(
      (value) => Number.isSafeInteger(value) && value >= 0 && value <= 10000000,
    )) return json({}, 400);
    const { rate } = await sql("SELECT rate FROM policy WHERE id=1").first();
    const serviceFee = Math.round(labour * rate / 100);
    return json({
      currency: "EUR",
      labour,
      reimbursement,
      serviceFee,
      customerTotal: labour + reimbursement + serviceFee,
      helperTotal: labour + reimbursement,
      estimatedPlatformMargin: serviceFee - processing,
    });
  }
  if (path === "/api/admin/policy" && post) {
    if (
      !Number.isInteger(b.rate) ||
      b.rate < 0 ||
      b.rate > 100 ||
      typeof b.cash !== "boolean" ||
      typeof b.split !== "boolean"
    )
      return json({}, 400);
    await db.batch([
      sql(
        "UPDATE policy SET rate=?,allow_cash=?,allow_split=? WHERE id=1",
        b.rate,
        +b.cash,
        +b.split,
      ),
      audit("policy_changed", JSON.stringify([b.rate, b.cash, b.split])),
    ]);
    return json({ ok: true });
  }
  if (path === "/api/admin/rate" && post) {
    if (
      !["helper", "category"].includes(b.scope) ||
      !Number.isSafeInteger(b.subject) ||
      (b.rate !== null &&
        (!Number.isInteger(b.rate) || b.rate < 0 || b.rate > 100))
    )
      return json({}, 400);
    if (
      !(await sql(
        b.scope === "helper"
          ? "SELECT user FROM profiles WHERE user=?"
          : "SELECT id FROM categories WHERE id=?",
        b.subject,
      ).first())
    )
      return json({}, 404);
    const op =
      b.rate === null
        ? sql(
            "DELETE FROM rates WHERE scope=? AND subject=?",
            b.scope,
            b.subject,
          )
        : sql(
            "INSERT OR REPLACE INTO rates VALUES(?,?,?)",
            b.scope,
            b.subject,
            b.rate,
          );
    await db.batch([
      op,
      audit("rate_changed", JSON.stringify([b.scope, b.subject, b.rate])),
    ]);
    return json({ ok: true });
  }
  if (path === "/api/admin/entry" && post) {
    if (
      !["fee_received", "refund", "payout"].includes(b.kind) ||
      !Number.isSafeInteger(b.id) || b.id <= 0 ||
      !Number.isSafeInteger(b.cents) ||
      b.cents <= 0 ||
      !/^[-\w]{8,64}$/.test(b.ref) ||
      typeof b.reason !== "string" ||
      !b.reason.trim() ||
      b.reason.length > 120
    )
      return json({}, 400);
    const limits = {
      fee_received:
        "o.fee-COALESCE((SELECT sum(cents) FROM ledger WHERE order_id=o.id AND kind='fee_received'),0)",
      refund:
        "COALESCE((SELECT sum(CASE kind WHEN 'fee_received' THEN cents WHEN 'refund' THEN -cents ELSE 0 END) FROM ledger WHERE order_id=o.id),0)",
      payout:
        "CASE WHEN EXISTS(SELECT 1 FROM test_card_payments WHERE order_id=o.id) THEN 0 ELSE o.labour+o.reimbursement-o.fee-COALESCE((SELECT sum(cents) FROM ledger WHERE order_id=o.id AND kind='payout'),0) END",
    };
    await sql(
      "INSERT OR IGNORE INTO ledger(order_id,kind,cents,ref,actor,reason) SELECT id,?,?,?,?,? FROM orders o WHERE id=? AND EXISTS(SELECT 1 FROM ledger WHERE order_id=o.id AND kind='accrual') AND NOT EXISTS(SELECT 1 FROM events WHERE order_id=o.id AND kind='disputed') AND (?<>'payout' OR model='online') AND ?<=(" +
        limits[b.kind] +
        ")",
      b.kind,
      b.cents,
      b.ref,
      user.id,
      b.reason,
      b.id,
      b.kind,
      b.cents,
    ).run();
    const row = await sql("SELECT * FROM ledger WHERE ref=?", b.ref).first();
    return json(
      {},
      row?.order_id === b.id &&
        row.kind === b.kind &&
        row.cents === b.cents &&
        row.reason === b.reason
        ? 200
        : 409,
    );
  }
  if (["/api/admin/report", "/api/admin/export"].includes(path) && !post) {
    const args = [],
      parts = [];
    for (const [key, field] of [
      ["city", "o.city"],
      ["category", "o.category"],
      ["helper", "o.provider"],
      ["from", "o.start"],
      ["to", "o.start"],
    ]) {
      const v = url.searchParams.get(key);
      if (!v) continue;
      if (key !== "city" && !/^\d{1,15}$/.test(v)) return json({}, 400);
      if(key==="city"){
        const city=v.trim();if(!city||city.length>100)return json({error:"invalid_city_filter"},400);
        parts.push("substr(lower(o.city),1,length(?))=lower(?)");args.push(city,city);
      }else{
        const value=Number(v);if(!Number.isSafeInteger(value)||value<0||(["category","helper"].includes(key)&&value===0))return json({error:"invalid_filter"},400);
        parts.push(field+(key==="from"?">=":key==="to"?"<":"=")+"?");args.push(value);
      }
    }
    if(url.searchParams.has("from")&&url.searchParams.has("to")&&Number(url.searchParams.get("from"))>=Number(url.searchParams.get("to")))return json({error:"invalid_date_range"},400);
    const where = parts.length ? " WHERE " + parts.join(" AND ") : "";
    const rows = (
      await sql(
        "SELECT o.*,(SELECT CASE WHEN status='reserved' AND expires<=unixepoch() THEN 'expired' ELSE status END FROM test_card_payments WHERE order_id=o.id) card_status,(o.end < (unixepoch()-86400)*1000) review_overdue,EXISTS(SELECT 1 FROM events WHERE order_id=o.id AND kind='completion_confirmed') completed,CASE WHEN EXISTS(SELECT 1 FROM order_disputes d WHERE d.order_id=o.id) THEN EXISTS(SELECT 1 FROM order_disputes d WHERE d.order_id=o.id AND d.status='open' AND d.escalated=1) ELSE EXISTS(SELECT 1 FROM events WHERE order_id=o.id AND kind='disputed') END disputed,(SELECT status FROM order_disputes d WHERE d.order_id=o.id AND d.escalated=1) dispute_status FROM orders o" +
          where +
          " ORDER BY o.id DESC",
        ...args,
      ).all()
    ).results;
    const entries = (
      await sql(
        "SELECT l.* FROM ledger l JOIN orders o ON o.id=l.order_id" +
          where +
          " ORDER BY l.id DESC",
        ...args,
      ).all()
    ).results;
    // Immutable correction journal, included in finance report and CSV.
    const corrections=(await sql("SELECT -c.id*2 id,CAST(c.created/1000 AS INTEGER) stamp,d.order_id,'paid_dispute_refund' kind,c.helper_cents+c.fee_cents cents,'paid-dispute-credit-'||c.id ref,c.actor,d.reason FROM paid_dispute_collections c JOIN paid_dispute_decisions d ON d.dispute_id=c.dispute_id JOIN orders o ON o.id=d.order_id"+where,...args).all()).results;
    const feeCredits=(await sql("SELECT -c.id*2-1 id,CAST(c.created/1000 AS INTEGER) stamp,d.order_id,'dispute_fee_credit' kind,c.fee_cents cents,'paid-dispute-fee-'||c.id ref,c.actor,d.reason FROM paid_dispute_collections c JOIN paid_dispute_decisions d ON d.dispute_id=c.dispute_id JOIN orders o ON o.id=d.order_id"+where+(where?" AND ":" WHERE ")+"c.fee_cents>0",...args).all()).results;
    entries.push(...corrections,...feeCredits);entries.sort((a,b)=>b.stamp-a.stamp||b.id-a.id);
    if (path.endsWith("/export")) {
      const escape = (v) => {
        let s = String(v ?? "");
        if (/^\s*[=+@-]|^[\t\r\n]/.test(s)) s = "'" + s;
        return '"' + s.replaceAll('"', '""') + '"';
      };
      const fields = [
        "id",
        "stamp",
        "order_id",
        "kind",
        "cents",
        "ref",
        "actor",
        "reason",
      ];
      return new Response(
        [fields, ...entries.map((row) => fields.map((f) => escape(row[f])))]
          .map((r) => r.join(","))
          .join("\r\n"),
        {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition":
              'attachment; filename="apukaveri-ledger.csv"',
            "Cache-Control": "no-store",
          },
        },
      );
    }
    const events = (
      await sql("SELECT * FROM events ORDER BY seq DESC LIMIT 100").all()
    ).results;
    const totals = {};
    for (const l of entries) totals[l.kind] = (totals[l.kind] || 0) + l.cents;
    totals.net_accrual=(totals.accrual||0)-(totals.dispute_fee_credit||0);
    const helpers = (
      await sql(
        "SELECT o.provider helper,count(*) assigned,sum(EXISTS(SELECT 1 FROM events e WHERE e.order_id=o.id AND e.kind='completion_confirmed')) completed FROM orders o" +
          where +
          (where ? " AND " : " WHERE ") +
          "o.provider IS NOT NULL GROUP BY o.provider",
        ...args,
      ).all()
    ).results;
    const notifications = await sql(
      "SELECT count(*) offered,count(f.seen) viewed FROM offers f JOIN orders o ON o.id=f.order_id" +
        where,
      ...args,
    ).first();
    const invoices = (
      await sql(
        "SELECT i.order_id,i.issued,i.cents,MAX(0,i.cents-COALESCE((SELECT sum(CASE kind WHEN 'fee_received' THEN cents WHEN 'refund' THEN -cents ELSE 0 END) FROM ledger WHERE order_id=i.order_id),0)) outstanding FROM invoices i JOIN orders o ON o.id=i.order_id" +
          where,
        ...args,
      ).all()
    ).results;
    return json({
      orders: rows,
      entries,
      events,
      totals,
      helpers,
      notifications,
      invoices,
      policy: await sql("SELECT * FROM policy").first(),
      users: await sql(
        "SELECT count(*) registered,(SELECT count(*) FROM activity WHERE last_seen>unixepoch()*1000-86400000) active,(SELECT count(*) FROM profiles WHERE available=1) available FROM accounts",
      ).first(),
    });
  }
}
