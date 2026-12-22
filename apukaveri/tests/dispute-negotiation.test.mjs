import test from "node:test";
import assert from "node:assert/strict";
import {database} from "../server/local.mjs";

test("exact refund, bilateral consent and third rejection escalation",()=>{
 const db=database(),run=(q,...a)=>db.prepare(q).bind(...a).run(),one=(q,...a)=>db.prepare(q).bind(...a).first();
 const [customer,helper,owner]=[1,2,3].map(i=>run("INSERT INTO accounts(email,password,verified,owner) VALUES(?,?,1,?)","test"+i+"@example.invalid","disabled",i===3?1:0).meta.last_row_id);
 const now=Date.now();
 const create=id=>{
  run("INSERT INTO orders(id,customer,provider,category,city,start,end,kind,labour,fee,percent) VALUES(?,?,?,3,'Kitee',?,?,'planned',5000,750,15)",id,customer,helper,now+id*7200000,now+id*7200000+3600000);
  run("INSERT INTO test_card_payments(order_id,cents,expires) VALUES(?,5750,?)",id,Math.floor(now/1000)+86400);
 };
 const open=(id,amount)=>run("INSERT INTO order_disputes(order_id,opened_by,reason,description,requested,created,requested_refund_cents,escalated) VALUES(?,?,'quality','Partial work','partial_refund',?,?,0)",id,customer,now,amount);
 const last=id=>one("SELECT n.* FROM dispute_negotiation_offers n JOIN order_disputes d ON d.id=n.dispute_id WHERE d.order_id=? ORDER BY n.round DESC LIMIT 1",id);
 const decide=(id,actor,status)=>run("UPDATE dispute_negotiation_offers SET status=?,decided_by=?,decided_at=? WHERE id=?",status,actor,now,last(id).id);
 const counter=(id,actor,amount)=>{const x=last(id);run("INSERT INTO dispute_negotiation_offers(dispute_id,round,proposer,refund_cents,total,note,created) VALUES(?,?,?,?,5750,'Counteroffer',?)",x.dispute_id,x.round+1,actor,amount,now);};
 create(1);assert.throws(()=>open(1,5750));open(1,2017);assert.equal(last(1).refund_cents,2017);
 assert.equal(one("SELECT escalated FROM order_disputes WHERE order_id=1").escalated,0);
 assert.throws(()=>decide(1,customer,"accepted"));assert.throws(()=>decide(1,owner,"accepted"));assert.throws(()=>counter(1,helper,1900));
 decide(1,helper,"accepted");
 const s=one("SELECT * FROM dispute_settlements WHERE order_id=1");
 assert.equal(s.refund,2017);assert.equal(s.total,s.refund+s.helper+s.fee);
 assert.equal(one("SELECT status FROM order_disputes WHERE order_id=1").status,"resolved");
 assert.equal(one("SELECT escalated FROM order_disputes WHERE order_id=1").escalated,0);assert.throws(()=>decide(1,helper,"accepted"));
 create(2);open(2,2000);decide(2,helper,"rejected");assert.throws(()=>counter(2,customer,1500));counter(2,helper,1000);decide(2,customer,"rejected");counter(2,customer,1500);
 assert.equal(one("SELECT escalated FROM order_disputes WHERE order_id=2").escalated,0);
 decide(2,helper,"rejected");assert.equal(one("SELECT escalated FROM order_disputes WHERE order_id=2").escalated,1);
 assert.equal(one("SELECT COUNT(*) n FROM events WHERE order_id=2 AND kind='dispute_escalated'").n,1);
 assert.throws(()=>counter(2,helper,500));assert.equal(one("SELECT COUNT(*) n FROM dispute_settlements WHERE order_id=2").n,0);
});
