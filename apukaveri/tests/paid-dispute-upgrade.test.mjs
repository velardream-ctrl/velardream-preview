import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readdirSync, readFileSync } from "node:fs";

const root=new URL("../server/migrations/",import.meta.url);
const names=readdirSync(root).filter(n=>n.endsWith(".sql")&&n.localeCompare("0030_paid_disputes.sql")<=0).sort();
const apply=(db,name)=>db.exec(readFileSync(new URL(name,root),"utf8"));
test("upgrade 29 to 30 preserves existing order and applies post-payment decision",()=>{
 const db=new DatabaseSync(":memory:");
 db.exec("PRAGMA foreign_keys=ON");
 assert.equal(names.length,30);
 for(const n of names.slice(0,-1))apply(db,n);
 const run=(q,...a)=>db.prepare(q).run(...a),one=(q,...a)=>db.prepare(q).get(...a);
 for(let i=101;i<=103;i++)run("INSERT INTO accounts(id,email,password,verified,owner) VALUES(?,?,?,1,?)",i,"migration"+i+"@example.invalid","disabled",i===103?1:0);
 const now=Date.now();
 run("INSERT INTO orders(id,customer,provider,category,city,start,end,kind,labour,fee,percent) VALUES(104,101,102,3,'Kitee',?,?,'planned',10000,1500,15)",now-7200000,now-3600000);
 run("INSERT INTO test_card_payments(order_id,cents,expires) VALUES(104,11500,?)",Math.floor(now/1000)+86400);
 run("INSERT INTO confirmations(order_id,actor,topic,answer) VALUES(104,101,'completion','yes')");
 assert.equal(one("SELECT status FROM test_card_payments WHERE order_id=104").status,"captured");
 run("INSERT INTO order_disputes(order_id,opened_by,reason,description,requested,created,requested_refund_cents,escalated) VALUES(104,101,'quality','Old dispute','partial_refund',?,5000,1)",now);
 run("INSERT INTO test_wallet_entries(account,kind,cents,ref) VALUES(102,'withdrawal',-8000,'old-withdrawal')");
 const snapshot=()=>["orders","order_disputes","test_wallet_entries","ledger","events","test_card_payments"].map(t=>JSON.stringify(db.prepare("SELECT * FROM "+t).all()));
 const before=snapshot();
 apply(db,names.at(-1));
 assert.deepEqual(snapshot(),before);
 assert.equal(one("SELECT total FROM paid_dispute_basis WHERE order_id=104").total,11500);
 const id=one("SELECT id FROM order_disputes WHERE order_id=104").id;
 // Adversarial regression: wrong actor, forged payment basis, inflated refund and duplicate decision.
 const beforeAttempts=snapshot();
 const decision=(actor,total,amount,credit,helper)=>run("INSERT INTO paid_dispute_decisions VALUES(?,104,?,'refund',?,1500,?,?,?,'Test decision',?)",id,actor,total,amount,credit,helper,now);
 assert.throws(()=>decision(101,11500,5000,652,4348));
 assert.throws(()=>decision(102,11500,5000,652,4348));
 assert.throws(()=>decision(103,12000,5000,625,4375));
 assert.throws(()=>decision(103,11500,12000,1565,10435));
 assert.throws(()=>decision(103,11500,5000,5000,0));
 assert.deepEqual(snapshot(),beforeAttempts);
 assert.equal(one("SELECT count(*) n FROM paid_dispute_decisions").n,0);
 run("INSERT INTO paid_dispute_decisions VALUES(?,104,103,'refund',11500,1500,5000,652,4348,'Test decision',?)",id,now);
 const afterDecision=snapshot();
 assert.throws(()=>decision(103,11500,5000,652,4348));
 assert.throws(()=>run("UPDATE paid_dispute_decisions SET amount=1 WHERE dispute_id=?",id));
 assert.throws(()=>run("DELETE FROM paid_dispute_decisions WHERE dispute_id=?",id));
 assert.deepEqual(snapshot(),afterDecision);
 let s=one("SELECT * FROM paid_dispute_status WHERE dispute_id=?",id);
 assert.equal(s.returned,2652);assert.equal(s.debt,2348);
 assert.equal(one("SELECT status FROM order_disputes WHERE id=?",id).status,"resolved");
 assert.equal(one("SELECT sum(cents) balance FROM test_wallet_entries WHERE account=102").balance,0);
 assert.throws(()=>run("INSERT INTO paid_dispute_collections(dispute_id,actor,helper_cents,fee_cents,created) VALUES(?,103,1,0,?)",id,now));
 run("INSERT INTO test_wallet_entries(account,kind,cents,ref) VALUES(102,'topup',2348,'later-topup')");
 run("INSERT INTO paid_dispute_collections(dispute_id,actor,helper_cents,fee_cents,created) VALUES(?,103,2348,0,?)",id,now);
 s=one("SELECT * FROM paid_dispute_status WHERE dispute_id=?",id);assert.equal(s.returned,5000);assert.equal(s.debt,0);
 assert.throws(()=>run("INSERT INTO paid_dispute_collections(dispute_id,actor,helper_cents,fee_cents,created) VALUES(?,103,1,0,?)",id,now));
 assert.equal(one("SELECT cents FROM ledger WHERE ref='earned-104'").cents,1500);
 assert.equal(one("PRAGMA integrity_check").integrity_check,"ok");
 assert.equal(db.prepare("PRAGMA foreign_key_check").all().length,0);
 db.close();
});


test("dispute amount summary preserves zero and distinguishes absent refunds",async()=>{
 const {disputeAmountLines}=await import("../order-chat-ui.mjs");
 for(const locale of ["ru","fi","en"]){const lines=disputeAmountLines(locale,5200,2700,0);const fmt=v=>new Intl.NumberFormat(locale,{style:"currency",currency:"EUR"}).format(v/100);assert.equal(lines.length,3);assert.ok(lines[0].includes(fmt(5200)));assert.ok(lines[1].includes(fmt(2700)));assert.ok(lines[2].includes(fmt(0)));assert.equal(disputeAmountLines(locale,null,null,null).length,2);assert.ok(!disputeAmountLines(locale,null,null,null).join(" ").includes(fmt(0)));}
});
