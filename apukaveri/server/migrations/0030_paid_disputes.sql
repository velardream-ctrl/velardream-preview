-- Post-completion adjustments are synthetic only. Original entries never change.
CREATE VIEW paid_dispute_basis AS
WITH amounts AS (
 SELECT o.id order_id,o.customer,o.provider,
 COALESCE((SELECT -w.cents FROM test_wallet_entries w WHERE w.ref='payment-'||o.id AND w.account=o.customer AND w.kind='payment'),(SELECT p.cents FROM test_card_payments p WHERE p.order_id=o.id AND p.status='captured')) total,
 COALESCE((SELECT SUM(l.cents) FROM ledger l WHERE l.order_id=o.id AND l.kind='accrual'),0) fee,
 COALESCE((SELECT SUM(w.cents) FROM test_wallet_entries w WHERE w.order_id=o.id AND w.account=o.provider AND w.kind='earning'),0) earning
 FROM orders o WHERE o.provider IS NOT NULL AND o.model='online' AND o.cancelled=0 AND o.deleted_at IS NULL
 AND EXISTS(SELECT 1 FROM events e WHERE e.order_id=o.id AND e.kind='completion_confirmed')
 AND NOT EXISTS(SELECT 1 FROM dispute_settlements s WHERE s.order_id=o.id)
 AND NOT EXISTS(SELECT 1 FROM test_wallet_entries w WHERE w.order_id=o.id AND w.kind='refund')
)
SELECT * FROM amounts WHERE total>0 AND total=fee+earning AND fee>=0 AND earning>=0;
CREATE TABLE paid_dispute_decisions(
 dispute_id INTEGER PRIMARY KEY REFERENCES order_disputes(id),order_id INTEGER NOT NULL UNIQUE REFERENCES orders(id),
 actor INTEGER NOT NULL REFERENCES accounts(id),kind TEXT NOT NULL CHECK(kind IN ('refund','damage','reject')),
 original_total INTEGER NOT NULL CHECK(original_total>0),original_fee INTEGER NOT NULL CHECK(original_fee>=0),
 amount INTEGER NOT NULL CHECK(typeof(amount)='integer' AND amount>=0 AND amount<=10000000),
 fee_credit INTEGER NOT NULL CHECK(fee_credit>=0 AND fee_credit<=amount),helper_due INTEGER NOT NULL CHECK(helper_due>=0),
 reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 3 AND 1200),created INTEGER NOT NULL,
 CHECK(amount=fee_credit+helper_due)
);
CREATE TABLE paid_dispute_collections(
 id INTEGER PRIMARY KEY,dispute_id INTEGER NOT NULL REFERENCES paid_dispute_decisions(dispute_id),
 actor INTEGER NOT NULL REFERENCES accounts(id),helper_cents INTEGER NOT NULL CHECK(typeof(helper_cents)='integer' AND helper_cents>=0),
 fee_cents INTEGER NOT NULL CHECK(typeof(fee_cents)='integer' AND fee_cents>=0),created INTEGER NOT NULL,
 CHECK(helper_cents+fee_cents>0)
);
CREATE VIEW paid_dispute_status AS SELECT d.*,
 COALESCE((SELECT SUM(c.helper_cents+c.fee_cents) FROM paid_dispute_collections c WHERE c.dispute_id=d.dispute_id),0) returned,
 d.helper_due-COALESCE((SELECT SUM(c.helper_cents) FROM paid_dispute_collections c WHERE c.dispute_id=d.dispute_id),0) debt,
 d.fee_credit-COALESCE((SELECT SUM(c.fee_cents) FROM paid_dispute_collections c WHERE c.dispute_id=d.dispute_id),0) fee_pending
 FROM paid_dispute_decisions d;
CREATE TRIGGER paid_dispute_decision_guard BEFORE INSERT ON paid_dispute_decisions
WHEN NOT EXISTS(SELECT 1 FROM order_disputes d JOIN accounts a ON a.id=NEW.actor JOIN paid_dispute_basis b ON b.order_id=d.order_id
 WHERE d.id=NEW.dispute_id AND d.order_id=NEW.order_id AND d.status='open' AND d.escalated=1 AND a.owner=1
 AND NEW.original_total=b.total AND NEW.original_fee=b.fee AND (
 (NEW.kind='refund' AND NEW.amount>0 AND NEW.amount<=b.total AND NEW.fee_credit=CAST((NEW.amount*b.fee+b.total/2)/b.total AS INTEGER))
 OR (NEW.kind='damage' AND NEW.amount>0 AND NEW.fee_credit=0)
 OR (NEW.kind='reject' AND NEW.amount=0 AND NEW.fee_credit=0)))
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER paid_dispute_collection_guard BEFORE INSERT ON paid_dispute_collections
WHEN NOT EXISTS(SELECT 1 FROM paid_dispute_status d JOIN orders o ON o.id=d.order_id JOIN accounts a ON a.id=NEW.actor
 WHERE d.dispute_id=NEW.dispute_id AND a.owner=1 AND NEW.helper_cents<=d.debt AND NEW.fee_cents<=d.fee_pending
 AND NEW.helper_cents<=MAX(0,COALESCE((SELECT SUM(w.cents) FROM test_wallet_entries w WHERE w.account=o.provider),0)))
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER paid_dispute_collection_apply AFTER INSERT ON paid_dispute_collections BEGIN
 INSERT INTO test_wallet_entries(account,order_id,kind,cents,ref)
 SELECT o.provider,o.id,'refund',-NEW.helper_cents,'paid-dispute-debit-'||NEW.id FROM paid_dispute_decisions d JOIN orders o ON o.id=d.order_id
 WHERE d.dispute_id=NEW.dispute_id AND NEW.helper_cents>0;
 INSERT INTO test_wallet_entries(account,order_id,kind,cents,ref)
 SELECT o.customer,o.id,'refund',NEW.helper_cents+NEW.fee_cents,'paid-dispute-credit-'||NEW.id FROM paid_dispute_decisions d JOIN orders o ON o.id=d.order_id
 WHERE d.dispute_id=NEW.dispute_id;
 INSERT INTO events(actor,order_id,kind,detail) SELECT NEW.actor,order_id,'paid_dispute_refund',json_object('collection',NEW.id,'helper_cents',NEW.helper_cents,'fee_cents',NEW.fee_cents) FROM paid_dispute_decisions WHERE dispute_id=NEW.dispute_id;
END;
CREATE TRIGGER paid_dispute_decision_apply AFTER INSERT ON paid_dispute_decisions BEGIN
 UPDATE order_disputes SET status='resolved',resolved_by=NEW.actor,resolved_at=NEW.created,resolution=NEW.reason WHERE id=NEW.dispute_id;
 INSERT INTO events(actor,order_id,kind,detail) VALUES(NEW.actor,NEW.order_id,'paid_dispute_decision',json_object('kind',NEW.kind,'amount',NEW.amount,'fee_credit',NEW.fee_credit,'helper_due',NEW.helper_due));
 INSERT INTO paid_dispute_collections(dispute_id,actor,helper_cents,fee_cents,created)
 SELECT NEW.dispute_id,NEW.actor,MIN(NEW.helper_due,MAX(0,COALESCE((SELECT SUM(w.cents) FROM test_wallet_entries w WHERE w.account=o.provider),0))),NEW.fee_credit,NEW.created
 FROM orders o WHERE o.id=NEW.order_id AND NEW.fee_credit+MIN(NEW.helper_due,MAX(0,COALESCE((SELECT SUM(w.cents) FROM test_wallet_entries w WHERE w.account=o.provider),0)))>0;
END;
CREATE TRIGGER paid_dispute_decision_no_update BEFORE UPDATE ON paid_dispute_decisions BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER paid_dispute_decision_no_delete BEFORE DELETE ON paid_dispute_decisions BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER paid_dispute_collection_no_update BEFORE UPDATE ON paid_dispute_collections BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER paid_dispute_collection_no_delete BEFORE DELETE ON paid_dispute_collections BEGIN SELECT RAISE(ABORT,'immutable'); END;
