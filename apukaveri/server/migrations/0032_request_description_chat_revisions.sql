-- Existing requests keep NULL rather than inventing task descriptions.
ALTER TABLE orders ADD COLUMN task_description TEXT CHECK(task_description IS NULL OR length(trim(task_description)) BETWEEN 10 AND 2000);
-- Keep original texts and every revision immutable; ordinary chat reads use the latest version.
CREATE TABLE chat_text_revisions(
 id INTEGER PRIMARY KEY, source TEXT NOT NULL CHECK(source IN ('pre','order')), message_id INTEGER NOT NULL,
 actor INTEGER NOT NULL REFERENCES accounts(id), body TEXT CHECK(body IS NULL OR length(trim(body)) BETWEEN 1 AND 2000), created INTEGER NOT NULL
);
CREATE INDEX chat_text_revision_lookup ON chat_text_revisions(source,message_id,id);
CREATE VIEW chat_text_latest AS SELECT r.* FROM chat_text_revisions r WHERE r.id=(SELECT MAX(x.id) FROM chat_text_revisions x WHERE x.source=r.source AND x.message_id=r.message_id);
CREATE VIEW visible_pre_messages AS SELECT m.id,m.order_id,m.helper,m.sender,CASE WHEN r.id IS NULL THEN m.body ELSE COALESCE(r.body,'') END body,m.created,r.id revision_id,CASE WHEN r.id IS NOT NULL AND r.body IS NULL THEN 1 ELSE 0 END deleted,r.created edited_at FROM pre_order_messages m LEFT JOIN chat_text_latest r ON r.source='pre' AND r.message_id=m.id;
CREATE VIEW visible_order_messages AS SELECT m.id,m.order_id,m.sender,m.kind,CASE WHEN r.id IS NULL THEN m.body ELSE COALESCE(r.body,'') END body,m.proposal_id,m.created,m.pre_message_id,m.dispute_admin,r.id revision_id,CASE WHEN r.id IS NOT NULL AND r.body IS NULL THEN 1 ELSE 0 END deleted,r.created edited_at,
 CASE WHEN m.kind='text' AND m.dispute_admin=0 AND NOT EXISTS(SELECT 1 FROM order_disputes d WHERE d.order_id=m.order_id AND ((d.opened_by=m.sender AND d.created=m.created AND d.description=m.body) OR (d.resolved_by=m.sender AND d.resolved_at=m.created AND d.resolution=m.body))) THEN 1 ELSE 0 END editable
 FROM order_messages m LEFT JOIN chat_text_latest r ON r.source=CASE WHEN m.pre_message_id IS NULL THEN 'order' ELSE 'pre' END AND r.message_id=COALESCE(m.pre_message_id,m.id);
CREATE TRIGGER chat_text_revision_guard BEFORE INSERT ON chat_text_revisions
WHEN NOT EXISTS(SELECT 1 FROM accounts a WHERE a.id=NEW.actor AND a.account_state='active')
 OR EXISTS(SELECT 1 FROM chat_text_latest r WHERE r.source=NEW.source AND r.message_id=NEW.message_id AND r.body IS NULL)
 OR NOT (
 (NEW.source='pre' AND EXISTS(SELECT 1 FROM pre_order_messages m JOIN orders o ON o.id=m.order_id WHERE m.id=NEW.message_id AND m.sender=NEW.actor AND o.customer<>m.helper AND o.deleted_at IS NULL AND NEW.actor IN (o.customer,m.helper)))
 OR (NEW.source='order' AND EXISTS(SELECT 1 FROM visible_order_messages m JOIN orders o ON o.id=m.order_id WHERE m.id=NEW.message_id AND m.sender=NEW.actor AND m.pre_message_id IS NULL AND m.editable=1 AND o.provider IS NOT NULL AND o.customer<>o.provider AND o.deleted_at IS NULL AND NEW.actor IN (o.customer,o.provider)))
 )
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER chat_text_revision_no_update BEFORE UPDATE ON chat_text_revisions BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER chat_text_revision_no_delete BEFORE DELETE ON chat_text_revisions BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER order_no_self_insert BEFORE INSERT ON orders
WHEN NEW.customer IN (NEW.provider,NEW.candidate,NEW.target)
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
CREATE TRIGGER order_no_self_update BEFORE UPDATE OF provider,candidate,target,customer ON orders
WHEN NEW.customer IN (NEW.provider,NEW.candidate,NEW.target)
BEGIN SELECT RAISE(ABORT,'order_locked'); END;
