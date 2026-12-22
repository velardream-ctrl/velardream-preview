-- A response to an open request is a temporary reservation, not an assignment.
ALTER TABLE orders ADD COLUMN candidate INTEGER REFERENCES accounts(id);
ALTER TABLE orders ADD COLUMN candidate_until INTEGER;
ALTER TABLE offers ADD COLUMN declined_at INTEGER;
CREATE INDEX order_candidate_interval ON orders(candidate,start,end) WHERE candidate IS NOT NULL;
CREATE TRIGGER reserve_candidate BEFORE UPDATE OF candidate ON orders
WHEN NEW.candidate IS NOT NULL AND (
  NEW.provider IS NOT NULL OR NEW.cancelled<>0 OR NEW.target IS NOT NULL
  OR NEW.candidate=NEW.customer OR NEW.candidate_until IS NULL
  OR NEW.candidate_until<=unixepoch()*1000
  OR EXISTS(SELECT 1 FROM orders o WHERE o.id<>NEW.id AND o.cancelled=0
      AND (o.provider=NEW.candidate OR (o.candidate=NEW.candidate AND o.candidate_until>unixepoch()*1000))
      AND o.start<NEW.end AND o.end>NEW.start)
)
BEGIN SELECT RAISE(ABORT,'occupied'); END;
CREATE TRIGGER reserve_against_candidate BEFORE UPDATE OF provider ON orders
WHEN NEW.provider IS NOT NULL AND EXISTS(
 SELECT 1 FROM orders o WHERE o.id<>NEW.id AND o.cancelled=0
 AND o.candidate=NEW.provider AND o.candidate_until>unixepoch()*1000
 AND o.start<NEW.end AND o.end>NEW.start
)
BEGIN SELECT RAISE(ABORT,'occupied'); END;
CREATE TRIGGER candidate_reserved_event AFTER UPDATE OF candidate ON orders
WHEN NEW.candidate IS NOT NULL AND OLD.candidate IS NOT NEW.candidate
BEGIN INSERT INTO events(actor,order_id,kind) VALUES(NEW.candidate,NEW.id,'candidate_reserved'); END;
CREATE TRIGGER offer_declined_event AFTER UPDATE OF declined_at ON offers
WHEN OLD.declined_at IS NULL AND NEW.declined_at IS NOT NULL
BEGIN INSERT INTO events(actor,order_id,kind) VALUES(NEW.helper,NEW.order_id,'offer_declined'); END;
CREATE TRIGGER candidate_released_event AFTER UPDATE OF candidate ON orders
WHEN OLD.candidate IS NOT NULL AND NEW.candidate IS NULL AND NEW.provider IS NULL
BEGIN INSERT INTO events(actor,order_id,kind,detail) VALUES(NEW.customer,NEW.id,'candidate_released',CAST(OLD.candidate AS TEXT)); END;
