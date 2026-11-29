-- Record the claimant's exact refund request, independently of the administrator's decision.
ALTER TABLE order_disputes ADD COLUMN requested_refund_cents INTEGER CHECK(requested_refund_cents IS NULL OR (typeof(requested_refund_cents)='integer' AND requested_refund_cents>0));
CREATE VIEW dispute_refund_basis AS
SELECT o.id order_id,MAX(0,COALESCE(
 (SELECT -w.cents FROM test_wallet_entries w WHERE w.ref='payment-'||o.id AND w.account=o.customer AND w.kind='payment') -
 COALESCE((SELECT SUM(w.cents) FROM test_wallet_entries w WHERE w.order_id=o.id AND w.account=o.customer AND w.kind='refund'),0),
 (SELECT p.cents FROM test_card_payments p WHERE p.order_id=o.id AND p.status IN ('reserved','captured')),0)) refundable_cents
FROM orders o;
CREATE TRIGGER dispute_requested_amount_guard BEFORE INSERT ON order_disputes
WHEN (NEW.requested IN ('partial_refund','full_refund') AND
 (NEW.requested_refund_cents IS NULL OR NOT EXISTS(SELECT 1 FROM dispute_refund_basis b WHERE b.order_id=NEW.order_id AND b.refundable_cents>0 AND
 ((NEW.requested='partial_refund' AND NEW.requested_refund_cents<b.refundable_cents) OR
 (NEW.requested='full_refund' AND NEW.requested_refund_cents=b.refundable_cents)))))
 OR (NEW.requested NOT IN ('partial_refund','full_refund') AND NEW.requested_refund_cents IS NOT NULL)
BEGIN SELECT RAISE(ABORT,'invalid_refund_amount'); END;
CREATE TRIGGER dispute_requested_amount_immutable BEFORE UPDATE OF requested_refund_cents ON order_disputes
WHEN NEW.requested_refund_cents IS NOT OLD.requested_refund_cents
BEGIN SELECT RAISE(ABORT,'immutable'); END;
