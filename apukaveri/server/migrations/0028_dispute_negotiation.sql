ALTER TABLE order_disputes ADD COLUMN escalated INTEGER NOT NULL DEFAULT 1 CHECK(escalated IN (0,1));
CREATE TABLE dispute_negotiation_offers(
 id INTEGER PRIMARY KEY,dispute_id INTEGER NOT NULL REFERENCES order_disputes(id),round INTEGER NOT NULL CHECK(round BETWEEN 1 AND 3),proposer INTEGER NOT NULL REFERENCES accounts(id),
 refund_cents INTEGER CHECK(refund_cents IS NULL OR (typeof(refund_cents)='integer' AND refund_cents>=0 AND refund_cents<=total)),total INTEGER NOT NULL CHECK(total>=0),note TEXT NOT NULL CHECK(length(trim(note)) BETWEEN 3 AND 1500),created INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','rejected')),decided_by INTEGER REFERENCES accounts(id),decided_at INTEGER,UNIQUE(dispute_id,round)
);
CREATE VIEW dispute_unsettled_basis AS SELECT o.id order_id, o.fee, CASE WHEN o.cancelled=0 AND o.model='online' AND NOT EXISTS(SELECT 1 FROM ledger l WHERE l.order_id=o.id) AND NOT EXISTS(SELECT 1 FROM test_wallet_entries w WHERE w.order_id=o.id AND w.kind IN ('earning','refund')) AND NOT EXISTS(SELECT 1 FROM events z WHERE z.order_id=o.id AND z.kind='completion_confirmed') THEN COALESCE((SELECT -cents FROM test_wallet_entries WHERE ref='payment-'||o.id),(SELECT cents FROM test_card_payments WHERE order_id=o.id AND status='reserved')) ELSE NULL END total,CASE WHEN EXISTS(SELECT 1 FROM test_card_payments WHERE order_id=o.id AND status='reserved' AND expires<=unixepoch()) THEN 1 ELSE 0 END expired_hold,CASE WHEN EXISTS(SELECT 1 FROM test_wallet_entries WHERE ref='payment-'||o.id) THEN 'wallet' ELSE 'card' END method FROM orders o;
CREATE TRIGGER negotiation_offer_guard BEFORE INSERT ON dispute_negotiation_offers
WHEN NOT EXISTS(SELECT 1 FROM order_disputes d JOIN orders o ON o.id=d.order_id WHERE d.id=NEW.dispute_id AND d.status='open' AND d.escalated=0 AND NEW.proposer IN (o.customer,o.provider) AND NEW.status='pending' AND NEW.decided_by IS NULL AND NEW.decided_at IS NULL AND NEW.round=1+COALESCE((SELECT MAX(round) FROM dispute_negotiation_offers WHERE dispute_id=d.id),0) AND ((NEW.round=1 AND NEW.proposer=d.opened_by) OR EXISTS(SELECT 1 FROM dispute_negotiation_offers n WHERE n.dispute_id=d.id AND n.round=NEW.round-1 AND n.status='rejected' AND n.decided_by=NEW.proposer)) AND (NEW.refund_cents IS NULL OR (NEW.total>0 AND NEW.total=(SELECT refundable_cents FROM dispute_refund_basis WHERE order_id=o.id))))
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER negotiation_initial AFTER INSERT ON order_disputes WHEN NEW.escalated=0 BEGIN
 INSERT INTO dispute_negotiation_offers(dispute_id,round,proposer,refund_cents,total,note,created)
 SELECT NEW.id,1,NEW.opened_by,CASE WHEN NEW.requested IN ('full_refund','partial_refund') THEN NEW.requested_refund_cents WHEN NEW.requested='payment' AND b.total>0 THEN 0 ELSE NULL END,COALESCE((SELECT refundable_cents FROM dispute_refund_basis WHERE order_id=NEW.order_id),0),NEW.description,NEW.created FROM dispute_unsettled_basis b WHERE b.order_id=NEW.order_id;
END;
CREATE TRIGGER negotiation_offer_event AFTER INSERT ON dispute_negotiation_offers BEGIN
 INSERT INTO events(actor,order_id,kind,detail) SELECT NEW.proposer,order_id,'dispute_offer',json_object('round',NEW.round,'refund_cents',NEW.refund_cents,'note',NEW.note) FROM order_disputes WHERE id=NEW.dispute_id;
END;
CREATE TRIGGER negotiation_decision_guard BEFORE UPDATE ON dispute_negotiation_offers
WHEN OLD.status<>'pending' OR NEW.status NOT IN ('accepted','rejected') OR NEW.id<>OLD.id OR NEW.dispute_id<>OLD.dispute_id OR NEW.round<>OLD.round OR NEW.proposer<>OLD.proposer OR NEW.refund_cents IS NOT OLD.refund_cents OR NEW.total<>OLD.total OR NEW.note<>OLD.note OR NEW.created<>OLD.created OR NEW.decided_at IS NULL OR NOT EXISTS(SELECT 1 FROM order_disputes d JOIN orders o ON o.id=d.order_id WHERE d.id=OLD.dispute_id AND d.status='open' AND d.escalated=0 AND NEW.decided_by IN (o.customer,o.provider) AND NEW.decided_by<>OLD.proposer AND (NEW.status='rejected' OR OLD.refund_cents IS NULL OR EXISTS(SELECT 1 FROM dispute_unsettled_basis b WHERE b.order_id=o.id AND b.total=OLD.total AND (b.expired_hold=0 OR OLD.refund_cents=OLD.total))))
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER negotiation_escalation_guard BEFORE UPDATE OF escalated ON order_disputes WHEN NEW.escalated<>OLD.escalated AND NOT(OLD.escalated=0 AND NEW.escalated=1 AND NEW.status='open' AND EXISTS(SELECT 1 FROM dispute_negotiation_offers WHERE dispute_id=OLD.id AND round=3 AND status='rejected')) BEGIN SELECT RAISE(ABORT,'order_locked'); END;
DROP TRIGGER dispute_resolution_guard;
CREATE TRIGGER dispute_resolution_guard BEFORE UPDATE ON order_disputes
WHEN NOT (OLD.escalated=0 AND NEW.escalated=1 AND NEW.status=OLD.status AND NEW.resolved_by IS OLD.resolved_by AND NEW.resolved_at IS OLD.resolved_at AND NEW.resolution IS OLD.resolution AND NEW.id=OLD.id AND NEW.order_id=OLD.order_id AND NEW.opened_by=OLD.opened_by AND NEW.reason=OLD.reason AND NEW.description=OLD.description AND NEW.requested=OLD.requested AND NEW.created=OLD.created) AND (OLD.status<>'open' OR NEW.status<>'resolved' OR NEW.order_id<>OLD.order_id OR NEW.opened_by<>OLD.opened_by OR NEW.reason<>OLD.reason OR NEW.description<>OLD.description OR NEW.requested<>OLD.requested OR NEW.created<>OLD.created OR NEW.resolved_at IS NULL OR NEW.resolution IS NULL OR length(trim(NEW.resolution)) NOT BETWEEN 3 AND 1200 OR NOT ((OLD.escalated=1 AND EXISTS(SELECT 1 FROM accounts a WHERE a.id=NEW.resolved_by AND a.owner=1)) OR (OLD.escalated=0 AND EXISTS(SELECT 1 FROM dispute_negotiation_offers n WHERE n.dispute_id=OLD.id AND n.status='accepted' AND n.decided_by=NEW.resolved_by))) OR NEW.escalated<>OLD.escalated
)
BEGIN SELECT RAISE(ABORT,'order_locked'); END;

DROP TRIGGER dispute_resolved;
CREATE TRIGGER dispute_resolved AFTER UPDATE OF status ON order_disputes WHEN NEW.status='resolved' AND OLD.status='open' BEGIN
 INSERT INTO events(actor,order_id,kind,detail) VALUES(NEW.resolved_by,NEW.order_id,'dispute_resolved',NEW.resolution);
 INSERT INTO order_messages(order_id,sender,kind,body,created,dispute_admin) VALUES(NEW.order_id,NEW.resolved_by,'text',NEW.resolution,NEW.resolved_at,CASE WHEN NEW.escalated=1 THEN 1 ELSE 0 END);
END;

DROP TRIGGER dispute_settlement_guard;
CREATE TRIGGER dispute_settlement_guard BEFORE INSERT ON dispute_settlements
WHEN NOT EXISTS(SELECT 1 FROM order_disputes d JOIN orders o ON o.id=d.order_id JOIN accounts a ON a.id=NEW.actor
 WHERE d.id=NEW.dispute_id AND d.order_id=NEW.order_id AND d.status='open' AND ((d.escalated=1 AND a.owner=1) OR (d.escalated=0 AND EXISTS(SELECT 1 FROM dispute_negotiation_offers n WHERE n.dispute_id=d.id AND n.status='accepted' AND n.decided_by=NEW.actor AND n.refund_cents=NEW.refund AND n.total=NEW.total))) AND o.cancelled=0 AND o.model='online'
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

CREATE TRIGGER negotiation_decision_apply AFTER UPDATE OF status ON dispute_negotiation_offers BEGIN
 INSERT INTO events(actor,order_id,kind,detail) SELECT NEW.decided_by,order_id,'dispute_offer_'||NEW.status,json_object('round',NEW.round,'refund_cents',NEW.refund_cents) FROM order_disputes WHERE id=NEW.dispute_id;
 UPDATE order_disputes SET escalated=1 WHERE id=NEW.dispute_id AND NEW.status='rejected' AND NEW.round=3;
 INSERT INTO events(actor,order_id,kind) SELECT NEW.decided_by,order_id,'dispute_escalated' FROM order_disputes WHERE id=NEW.dispute_id AND NEW.status='rejected' AND NEW.round=3;
 INSERT INTO dispute_settlements(dispute_id,order_id,actor,method,total,refund,helper,fee,reason,created)
 SELECT d.id,d.order_id,NEW.decided_by,b.method,NEW.total,NEW.refund_cents,NEW.total-NEW.refund_cents-CAST(((NEW.total-NEW.refund_cents)*MIN(b.fee,NEW.total)+NEW.total/2)/NEW.total AS INTEGER),CAST(((NEW.total-NEW.refund_cents)*MIN(b.fee,NEW.total)+NEW.total/2)/NEW.total AS INTEGER),NEW.note,NEW.decided_at
 FROM order_disputes d JOIN dispute_unsettled_basis b ON b.order_id=d.order_id WHERE d.id=NEW.dispute_id AND NEW.status='accepted' AND NEW.refund_cents IS NOT NULL;
 UPDATE order_disputes SET status='resolved',resolved_by=NEW.decided_by,resolved_at=NEW.decided_at,resolution=NEW.note WHERE id=NEW.dispute_id AND NEW.status='accepted' AND NEW.refund_cents IS NULL;
END;
CREATE TRIGGER negotiation_no_delete BEFORE DELETE ON dispute_negotiation_offers BEGIN SELECT RAISE(ABORT,'immutable'); END;
