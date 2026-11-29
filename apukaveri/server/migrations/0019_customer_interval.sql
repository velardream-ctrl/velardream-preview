-- All non-cancelled requests reserve the customer's time, including unassigned offers.
-- Existing overlaps are retained for review; only one of the overlapping offers may be assigned.
CREATE INDEX IF NOT EXISTS orders_customer_interval ON orders(customer,start,end) WHERE cancelled=0;
CREATE TRIGGER customer_interval_insert BEFORE INSERT ON orders
WHEN NEW.cancelled=0 AND EXISTS(
  SELECT 1 FROM orders o WHERE o.customer=NEW.customer AND o.cancelled=0
    AND o.start<NEW.end AND o.end>NEW.start
)
BEGIN
  SELECT RAISE(ABORT,'customer_occupied');
END;
CREATE TRIGGER customer_interval_edit BEFORE UPDATE OF customer,start,end,cancelled ON orders
WHEN NEW.cancelled=0 AND EXISTS(
  SELECT 1 FROM orders o WHERE o.id<>NEW.id AND o.customer=NEW.customer AND o.cancelled=0
    AND o.start<NEW.end AND o.end>NEW.start
)
BEGIN
  SELECT RAISE(ABORT,'customer_occupied');
END;
CREATE TRIGGER customer_interval_claim BEFORE UPDATE OF provider ON orders
WHEN NEW.provider IS NOT NULL AND NEW.cancelled=0 AND EXISTS(
  SELECT 1 FROM orders o WHERE o.id<>NEW.id AND o.customer=NEW.customer AND o.cancelled=0
    AND o.provider IS NOT NULL AND o.start<NEW.end AND o.end>NEW.start
)
BEGIN
  SELECT RAISE(ABORT,'customer_occupied');
END;
