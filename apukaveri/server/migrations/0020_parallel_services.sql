-- Parallel services are allowed, but not duplicate service categories or the same selected helper.
DROP TRIGGER IF EXISTS customer_interval_insert;
DROP TRIGGER IF EXISTS customer_interval_edit;
DROP TRIGGER IF EXISTS customer_interval_claim;
CREATE TRIGGER customer_interval_insert BEFORE INSERT ON orders
WHEN NEW.cancelled=0 AND EXISTS(
  SELECT 1 FROM orders o WHERE o.customer=NEW.customer AND o.cancelled=0
    AND o.start<NEW.end AND o.end>NEW.start
    AND (o.category=NEW.category OR (COALESCE(NEW.provider,NEW.target) IS NOT NULL
      AND COALESCE(o.provider,o.target)=COALESCE(NEW.provider,NEW.target)))
)
BEGIN SELECT RAISE(ABORT,'customer_occupied'); END;
CREATE TRIGGER customer_interval_edit BEFORE UPDATE OF customer,category,target,start,end,cancelled ON orders
WHEN NEW.cancelled=0 AND EXISTS(
  SELECT 1 FROM orders o WHERE o.id<>NEW.id AND o.customer=NEW.customer AND o.cancelled=0
    AND o.start<NEW.end AND o.end>NEW.start
    AND (o.category=NEW.category OR (COALESCE(NEW.provider,NEW.target) IS NOT NULL
      AND COALESCE(o.provider,o.target)=COALESCE(NEW.provider,NEW.target)))
)
BEGIN SELECT RAISE(ABORT,'customer_occupied'); END;
CREATE TRIGGER customer_interval_claim BEFORE UPDATE OF provider ON orders
WHEN NEW.provider IS NOT NULL AND NEW.cancelled=0 AND EXISTS(
  SELECT 1 FROM orders o WHERE o.id<>NEW.id AND o.customer=NEW.customer AND o.cancelled=0
    AND o.start<NEW.end AND o.end>NEW.start
    AND ((o.category=NEW.category AND o.provider IS NOT NULL)
      OR COALESCE(o.provider,o.target)=NEW.provider)
)
BEGIN SELECT RAISE(ABORT,'customer_occupied'); END;
