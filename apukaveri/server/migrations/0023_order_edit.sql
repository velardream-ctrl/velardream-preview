-- User-visible deletion is archival, not destructive: audit and accounting retain the order.
ALTER TABLE orders ADD COLUMN deleted_at INTEGER;
ALTER TABLE orders ADD COLUMN revision INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN repeated_from INTEGER REFERENCES orders(id);
CREATE TRIGGER order_time_edit_guard BEFORE UPDATE OF start,end ON orders
WHEN (OLD.start<>NEW.start OR OLD.end<>NEW.end) AND
 (OLD.provider IS NOT NULL OR OLD.candidate IS NOT NULL OR OLD.cancelled<>0 OR OLD.deleted_at IS NOT NULL)
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER order_time_edited AFTER UPDATE OF start,end ON orders
WHEN OLD.start<>NEW.start OR OLD.end<>NEW.end
BEGIN INSERT INTO events(actor,order_id,kind,detail) VALUES(NEW.customer,NEW.id,'order_rescheduled',json_object('old_start',OLD.start,'old_end',OLD.end,'start',NEW.start,'end',NEW.end)); END;
CREATE TRIGGER order_deleted_guard BEFORE UPDATE OF deleted_at ON orders
WHEN NEW.deleted_at IS NOT NULL AND (OLD.provider IS NOT NULL OR OLD.candidate IS NOT NULL OR NEW.cancelled=0
 OR EXISTS(SELECT 1 FROM confirmations WHERE order_id=OLD.id)
 OR EXISTS(SELECT 1 FROM test_card_payments WHERE order_id=OLD.id)
 OR EXISTS(SELECT 1 FROM test_wallet_entries WHERE order_id=OLD.id)
 OR EXISTS(SELECT 1 FROM ledger WHERE order_id=OLD.id))
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER order_deleted_event AFTER UPDATE OF deleted_at ON orders
WHEN OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL
BEGIN INSERT INTO events(actor,order_id,kind) VALUES(NEW.customer,NEW.id,'order_deleted'); END;
CREATE TRIGGER order_repeated_event AFTER INSERT ON orders
WHEN NEW.repeated_from IS NOT NULL
BEGIN INSERT INTO events(actor,order_id,kind,detail) VALUES(NEW.customer,NEW.id,'order_republished',CAST(NEW.repeated_from AS TEXT)); END;
