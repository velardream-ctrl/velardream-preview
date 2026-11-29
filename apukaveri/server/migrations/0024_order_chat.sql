-- Private per-order conversation and bilateral amendments.
CREATE TABLE order_proposals(
 id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id),
 proposer INTEGER NOT NULL REFERENCES accounts(id), kind TEXT NOT NULL CHECK(kind IN ('move','cancel')),
 reason TEXT NOT NULL DEFAULT '' CHECK(length(reason)<=1000),
 new_start INTEGER,new_end INTEGER,base_revision INTEGER NOT NULL,
 created INTEGER NOT NULL,expires INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','rejected','withdrawn','expired')),
 decided_by INTEGER REFERENCES accounts(id),decided_at INTEGER,
 CHECK((kind='cancel' AND new_start IS NULL AND new_end IS NULL) OR
 (kind='move' AND new_start IS NOT NULL AND new_end>new_start AND new_end-new_start<=86400000))
);
CREATE UNIQUE INDEX one_pending_proposal ON order_proposals(order_id) WHERE status='pending';
CREATE TABLE order_messages(
 id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id),
 sender INTEGER NOT NULL REFERENCES accounts(id), kind TEXT NOT NULL CHECK(kind IN ('text','proposal','decision')),
 body TEXT NOT NULL DEFAULT '' CHECK(length(body)<=2000), proposal_id INTEGER REFERENCES order_proposals(id),
 created INTEGER NOT NULL,
 CHECK((kind='text' AND proposal_id IS NULL AND length(trim(body))>0) OR (kind<>'text' AND proposal_id IS NOT NULL))
);
CREATE INDEX order_messages_thread ON order_messages(order_id,id);
CREATE TABLE order_chat_reads(order_id INTEGER NOT NULL REFERENCES orders(id),reader INTEGER NOT NULL REFERENCES accounts(id),last_id INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(order_id,reader));
CREATE TRIGGER chat_message_participant BEFORE INSERT ON order_messages
WHEN NOT EXISTS(SELECT 1 FROM orders o WHERE o.id=NEW.order_id AND o.provider IS NOT NULL AND o.deleted_at IS NULL AND NEW.sender IN (o.customer,o.provider))
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER chat_message_immutable BEFORE UPDATE ON order_messages BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER proposal_created AFTER INSERT ON order_proposals BEGIN
 INSERT INTO order_messages(order_id,sender,kind,proposal_id,created) VALUES(NEW.order_id,NEW.proposer,'proposal',NEW.id,NEW.created);
 INSERT INTO events(actor,order_id,kind,detail) VALUES(NEW.proposer,NEW.order_id,'change_proposed',CAST(NEW.id AS TEXT));
END;
CREATE TRIGGER proposal_decision_guard BEFORE UPDATE OF status ON order_proposals
WHEN OLD.status<>'pending' OR NEW.status='pending' OR
 (NEW.status IN ('accepted','rejected') AND (NEW.decided_by IS NULL OR NEW.decided_by=OLD.proposer OR NOT EXISTS(SELECT 1 FROM orders o WHERE o.id=OLD.order_id AND NEW.decided_by IN (o.customer,o.provider))))
 OR (NEW.status='withdrawn' AND NEW.decided_by IS NOT OLD.proposer)
 OR (NEW.status='accepted' AND (OLD.expires<=unixepoch()*1000 OR NOT EXISTS(
 SELECT 1 FROM orders o WHERE o.id=OLD.order_id AND o.cancelled=0 AND o.deleted_at IS NULL AND o.provider IS NOT NULL
 AND o.revision=OLD.base_revision AND o.start>unixepoch()*1000
 AND NOT EXISTS(SELECT 1 FROM confirmations c WHERE c.order_id=o.id)
 AND NOT EXISTS(SELECT 1 FROM ledger l WHERE l.order_id=o.id)
 AND NOT EXISTS(SELECT 1 FROM test_card_payments p WHERE p.order_id=o.id AND p.status='captured')
 AND NOT EXISTS(SELECT 1 FROM test_wallet_entries w WHERE w.order_id=o.id AND w.kind IN ('earning','refund'))
 AND (OLD.kind='cancel' OR (OLD.new_start>unixepoch()*1000 AND NOT EXISTS(
 SELECT 1 FROM orders x WHERE x.id<>o.id AND x.cancelled=0 AND x.start<OLD.new_end AND x.end>OLD.new_start
 AND (x.provider=o.provider OR (x.candidate=o.provider AND x.candidate_until>unixepoch()*1000)
 OR (x.customer=o.customer AND (x.category=o.category OR COALESCE(x.provider,x.target)=o.provider))))
 AND NOT EXISTS(SELECT 1 FROM test_card_payments p WHERE p.order_id=o.id AND p.status='reserved' AND p.expires>unixepoch() AND p.expires*1000<=OLD.new_end)))
 )))
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
DROP TRIGGER order_time_edit_guard;
CREATE TRIGGER order_time_edit_guard BEFORE UPDATE OF start,end ON orders
WHEN (OLD.start<>NEW.start OR OLD.end<>NEW.end) AND
 (OLD.candidate IS NOT NULL OR OLD.cancelled<>0 OR OLD.deleted_at IS NOT NULL OR
 (OLD.provider IS NOT NULL AND NOT EXISTS(SELECT 1 FROM order_proposals p WHERE p.order_id=OLD.id AND p.kind='move' AND p.status='accepted' AND p.base_revision=OLD.revision AND p.new_start=NEW.start AND p.new_end=NEW.end AND NEW.revision=OLD.revision+1)))
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER proposal_decided AFTER UPDATE OF status ON order_proposals
WHEN OLD.status='pending' AND NEW.status<>'pending'
BEGIN
 UPDATE orders SET start=NEW.new_start,end=NEW.new_end,revision=revision+1 WHERE id=NEW.order_id AND NEW.status='accepted' AND NEW.kind='move';
 UPDATE orders SET cancelled=NEW.decided_by,revision=revision+1 WHERE id=NEW.order_id AND NEW.status='accepted' AND NEW.kind='cancel';
 INSERT INTO order_messages(order_id,sender,kind,proposal_id,body,created) VALUES(NEW.order_id,COALESCE(NEW.decided_by,NEW.proposer),'decision',NEW.id,NEW.status,COALESCE(NEW.decided_at,unixepoch()*1000));
 INSERT INTO events(actor,order_id,kind,detail) VALUES(NEW.decided_by,NEW.order_id,'change_'||NEW.status,CAST(NEW.id AS TEXT));
END;
