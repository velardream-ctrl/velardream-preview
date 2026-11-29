-- Formal dispute: a single case per agreed order, immutable history.
CREATE TABLE order_disputes(
 id INTEGER PRIMARY KEY,order_id INTEGER NOT NULL UNIQUE REFERENCES orders(id),
 opened_by INTEGER NOT NULL REFERENCES accounts(id),
 reason TEXT NOT NULL CHECK(reason IN ('not_done','quality','no_show','payment','conditions','conduct','other')),
 description TEXT NOT NULL CHECK(length(trim(description)) BETWEEN 3 AND 1500),
 requested TEXT NOT NULL CHECK(requested IN ('full_refund','partial_refund','payment','other')),
 created INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','resolved')),
 resolved_by INTEGER REFERENCES accounts(id),resolved_at INTEGER,resolution TEXT
);
CREATE TABLE dispute_settlements(
 dispute_id INTEGER PRIMARY KEY REFERENCES order_disputes(id),order_id INTEGER NOT NULL UNIQUE REFERENCES orders(id),
 actor INTEGER NOT NULL REFERENCES accounts(id),method TEXT NOT NULL CHECK(method IN ('wallet','card')),
 total INTEGER NOT NULL CHECK(total>0),refund INTEGER NOT NULL CHECK(refund>=0),
 helper INTEGER NOT NULL CHECK(helper>=0),fee INTEGER NOT NULL CHECK(fee>=0),
 reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 3 AND 1200),created INTEGER NOT NULL,
 CHECK(total=refund+helper+fee)
);
ALTER TABLE order_messages ADD COLUMN dispute_admin INTEGER NOT NULL DEFAULT 0 CHECK(dispute_admin IN (0,1));
DROP TRIGGER chat_message_participant;
CREATE TRIGGER chat_message_participant BEFORE INSERT ON order_messages
WHEN NOT EXISTS(SELECT 1 FROM orders o WHERE o.id=NEW.order_id AND o.provider IS NOT NULL AND o.deleted_at IS NULL AND
 ((NEW.dispute_admin=0 AND NEW.sender IN (o.customer,o.provider)) OR
 (NEW.dispute_admin=1 AND NEW.kind='text' AND EXISTS(SELECT 1 FROM accounts a WHERE a.id=NEW.sender AND a.owner=1) AND EXISTS(SELECT 1 FROM order_disputes d WHERE d.order_id=o.id))))
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER dispute_open_guard BEFORE INSERT ON order_disputes
WHEN NOT EXISTS(SELECT 1 FROM orders o WHERE o.id=NEW.order_id AND o.provider IS NOT NULL AND o.deleted_at IS NULL AND NEW.opened_by IN (o.customer,o.provider))
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER dispute_open_event AFTER INSERT ON order_disputes BEGIN
 INSERT INTO events(actor,order_id,kind,detail) VALUES(NEW.opened_by,NEW.order_id,'dispute_opened',NEW.reason);
 INSERT INTO order_messages(order_id,sender,kind,body,created) VALUES(NEW.order_id,NEW.opened_by,'text',NEW.description,NEW.created);
END;
CREATE TRIGGER dispute_confirm_lock BEFORE INSERT ON confirmations
WHEN EXISTS(SELECT 1 FROM order_disputes d WHERE d.order_id=NEW.order_id AND d.status='open')
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER dispute_payment_lock BEFORE INSERT ON test_wallet_entries
WHEN NEW.kind='payment' AND EXISTS(SELECT 1 FROM order_disputes d WHERE d.order_id=NEW.order_id AND d.status='open')
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER dispute_card_lock BEFORE INSERT ON test_card_payments
WHEN EXISTS(SELECT 1 FROM order_disputes d WHERE d.order_id=NEW.order_id AND d.status='open')
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER dispute_card_update_lock BEFORE UPDATE ON test_card_payments
WHEN EXISTS(SELECT 1 FROM order_disputes d WHERE d.order_id=OLD.order_id AND d.status='open')
AND NOT EXISTS(SELECT 1 FROM dispute_settlements s WHERE s.order_id=OLD.order_id)
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER dispute_order_lock BEFORE UPDATE OF start,end,cancelled ON orders
WHEN (OLD.start<>NEW.start OR OLD.end<>NEW.end OR OLD.cancelled<>NEW.cancelled)
AND EXISTS(SELECT 1 FROM order_disputes d WHERE d.order_id=OLD.id AND d.status='open')
AND NOT EXISTS(SELECT 1 FROM dispute_settlements s WHERE s.order_id=OLD.id)
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER dispute_ledger_lock BEFORE INSERT ON ledger
WHEN EXISTS(SELECT 1 FROM order_disputes d WHERE d.order_id=NEW.order_id AND d.status='open')
AND NOT EXISTS(SELECT 1 FROM dispute_settlements s WHERE s.order_id=NEW.order_id)
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER dispute_resolution_guard BEFORE UPDATE ON order_disputes
WHEN OLD.status<>'open' OR NEW.status<>'resolved' OR NEW.order_id<>OLD.order_id OR NEW.opened_by<>OLD.opened_by OR NEW.reason<>OLD.reason OR NEW.description<>OLD.description OR NEW.requested<>OLD.requested OR NEW.created<>OLD.created OR NEW.resolved_at IS NULL OR NEW.resolution IS NULL OR length(trim(NEW.resolution)) NOT BETWEEN 3 AND 1200 OR NOT EXISTS(SELECT 1 FROM accounts a WHERE a.id=NEW.resolved_by AND a.owner=1)
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER dispute_resolved AFTER UPDATE ON order_disputes BEGIN
 INSERT INTO events(actor,order_id,kind,detail) VALUES(NEW.resolved_by,NEW.order_id,'dispute_resolved',NEW.resolution);
 INSERT INTO order_messages(order_id,sender,kind,body,created,dispute_admin) VALUES(NEW.order_id,NEW.resolved_by,'text',NEW.resolution,NEW.resolved_at,1);
END;
-- Only unsettled synthetic payments can be distributed. Exact totals are checked again inside SQL.
CREATE TRIGGER dispute_settlement_guard BEFORE INSERT ON dispute_settlements
WHEN NOT EXISTS(SELECT 1 FROM order_disputes d JOIN orders o ON o.id=d.order_id JOIN accounts a ON a.id=NEW.actor
 WHERE d.id=NEW.dispute_id AND d.order_id=NEW.order_id AND d.status='open' AND a.owner=1 AND o.cancelled=0 AND o.model='online'
 AND NOT EXISTS(SELECT 1 FROM events e WHERE e.order_id=o.id AND e.kind='completion_confirmed')
 AND NOT EXISTS(SELECT 1 FROM ledger l WHERE l.order_id=o.id)
 AND NOT EXISTS(SELECT 1 FROM test_wallet_entries w WHERE w.order_id=o.id AND w.kind IN ('earning','refund'))
 AND ((NEW.method='wallet' AND NOT EXISTS(SELECT 1 FROM test_card_payments WHERE order_id=o.id)
 AND NEW.total=(SELECT -cents FROM test_wallet_entries WHERE ref='payment-'||o.id AND account=o.customer AND kind='payment')
 AND NEW.fee=CAST(((NEW.total-NEW.refund)*MIN(o.fee,NEW.total)+NEW.total/2)/NEW.total AS INTEGER))
 OR (NEW.method='card' AND NOT EXISTS(SELECT 1 FROM test_wallet_entries WHERE ref='payment-'||o.id)
 AND EXISTS(SELECT 1 FROM test_card_payments p WHERE p.order_id=o.id AND p.status='reserved' AND p.cents=NEW.total AND (NEW.refund=NEW.total OR p.expires>unixepoch()))
 AND NEW.fee=CAST(((NEW.total-NEW.refund)*MIN(o.fee,NEW.total)+NEW.total/2)/NEW.total AS INTEGER))))
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
DROP TRIGGER test_wallet_return;
CREATE TRIGGER test_wallet_return AFTER UPDATE OF cancelled ON orders
WHEN OLD.cancelled=0 AND NEW.cancelled<>0 AND NOT EXISTS(SELECT 1 FROM dispute_settlements WHERE order_id=NEW.id)
BEGIN
 INSERT OR IGNORE INTO test_wallet_entries(account,order_id,kind,cents,ref)
 SELECT NEW.customer,NEW.id,'refund',-cents,'refund-'||NEW.id FROM test_wallet_entries WHERE ref='payment-'||NEW.id;
END;
DROP TRIGGER test_card_earning;
CREATE TRIGGER test_card_earning AFTER UPDATE OF status ON test_card_payments
WHEN OLD.status='reserved' AND NEW.status='captured'
BEGIN
 INSERT INTO test_wallet_entries(account,order_id,kind,cents,ref)
 SELECT provider,id,'earning',COALESCE((SELECT helper FROM dispute_settlements WHERE order_id=id),labour+reimbursement),'earning-'||id
 FROM orders WHERE id=NEW.order_id AND COALESCE((SELECT helper FROM dispute_settlements WHERE order_id=orders.id),labour+reimbursement)>0;
 INSERT INTO events(actor,order_id,kind) SELECT provider,id,'test_earning_available' FROM orders WHERE id=NEW.order_id;
END;
CREATE TRIGGER dispute_settlement_apply AFTER INSERT ON dispute_settlements BEGIN
 INSERT INTO test_wallet_entries(account,order_id,kind,cents,ref)
 SELECT customer,id,'refund',NEW.refund,'refund-'||id FROM orders WHERE id=NEW.order_id AND NEW.method='wallet' AND NEW.refund>0;
 INSERT INTO test_wallet_entries(account,order_id,kind,cents,ref)
 SELECT provider,id,'earning',NEW.helper,'earning-'||id FROM orders WHERE id=NEW.order_id AND NEW.method='wallet' AND NEW.helper>0;
 UPDATE test_card_payments SET status=CASE WHEN NEW.refund=NEW.total THEN 'released' ELSE 'captured' END,
 cents=CASE WHEN NEW.refund=NEW.total THEN cents ELSE NEW.total-NEW.refund END WHERE order_id=NEW.order_id AND NEW.method='card';
 INSERT INTO ledger(order_id,kind,cents,ref,actor,reason) VALUES(NEW.order_id,'accrual',NEW.fee,'earned-'||NEW.order_id,NEW.actor,'synthetic dispute settlement');
 UPDATE orders SET cancelled=NEW.actor,revision=revision+1 WHERE id=NEW.order_id;
 UPDATE order_disputes SET status='resolved',resolved_by=NEW.actor,resolved_at=NEW.created,resolution=NEW.reason WHERE id=NEW.dispute_id;
 INSERT INTO events(actor,order_id,kind,detail) VALUES(NEW.actor,NEW.order_id,'dispute_settled',json_object('method',NEW.method,'total',NEW.total,'refund',NEW.refund,'helper',NEW.helper,'fee',NEW.fee));
END;
CREATE TRIGGER dispute_settlement_no_update BEFORE UPDATE ON dispute_settlements BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER dispute_settlement_no_delete BEFORE DELETE ON dispute_settlements BEGIN SELECT RAISE(ABORT,'immutable'); END;
