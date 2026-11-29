-- Private preliminary negotiation: one separate conversation for each order/helper pair.
CREATE TABLE pre_order_messages(
 id INTEGER PRIMARY KEY,order_id INTEGER NOT NULL REFERENCES orders(id),
 helper INTEGER NOT NULL REFERENCES accounts(id),sender INTEGER NOT NULL REFERENCES accounts(id),
 body TEXT NOT NULL CHECK(length(trim(body)) BETWEEN 1 AND 2000),created INTEGER NOT NULL
);
CREATE INDEX pre_order_thread ON pre_order_messages(order_id,helper,id);
CREATE INDEX pre_order_helper ON pre_order_messages(helper,order_id,id);
CREATE TABLE pre_order_reads(order_id INTEGER NOT NULL REFERENCES orders(id),helper INTEGER NOT NULL REFERENCES accounts(id),reader INTEGER NOT NULL REFERENCES accounts(id),last_id INTEGER NOT NULL,PRIMARY KEY(order_id,helper,reader));
ALTER TABLE order_messages ADD COLUMN pre_message_id INTEGER REFERENCES pre_order_messages(id);
CREATE UNIQUE INDEX order_message_pre ON order_messages(pre_message_id) WHERE pre_message_id IS NOT NULL;
CREATE TRIGGER pre_order_message_guard BEFORE INSERT ON pre_order_messages
WHEN NOT EXISTS(SELECT 1 FROM orders o WHERE o.id=NEW.order_id AND o.deleted_at IS NULL AND o.cancelled=0 AND o.provider IS NULL AND o.start>unixepoch()*1000 AND o.customer<>NEW.helper AND NEW.sender IN (o.customer,NEW.helper) AND (o.target IS NULL OR o.target=NEW.helper) AND (o.candidate IS NULL OR o.candidate=NEW.helper OR o.candidate_until<=unixepoch()*1000) AND NOT EXISTS(SELECT 1 FROM offers f WHERE f.order_id=o.id AND f.helper=NEW.helper AND f.declined_at IS NOT NULL))
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER pre_order_message_immutable BEFORE UPDATE ON pre_order_messages BEGIN SELECT RAISE(ABORT,'immutable'); END;
-- Only the selected helper's conversation becomes part of the agreed order.
CREATE TRIGGER pre_order_promote AFTER UPDATE OF provider ON orders
WHEN OLD.provider IS NULL AND NEW.provider IS NOT NULL
BEGIN
 INSERT INTO order_messages(order_id,sender,kind,body,created,pre_message_id)
 SELECT order_id,sender,'text',body,created,id FROM pre_order_messages WHERE order_id=NEW.id AND helper=NEW.provider ORDER BY id;
 INSERT INTO order_chat_reads(order_id,reader,last_id)
 SELECT NEW.id,r.reader,COALESCE((SELECT MAX(m.id) FROM order_messages m WHERE m.order_id=NEW.id AND m.pre_message_id<=r.last_id),0)
 FROM pre_order_reads r WHERE r.order_id=NEW.id AND r.helper=NEW.provider
 ON CONFLICT(order_id,reader) DO UPDATE SET last_id=MAX(last_id,excluded.last_id);
END;
