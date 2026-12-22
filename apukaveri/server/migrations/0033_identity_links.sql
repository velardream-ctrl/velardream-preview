-- Explicit, verified pairing of two separate pilot accounts; no inference from names or email.
CREATE TABLE account_identity_links(
 customer INTEGER PRIMARY KEY REFERENCES accounts(id),
 helper INTEGER NOT NULL UNIQUE REFERENCES accounts(id),
 verified_by INTEGER NOT NULL REFERENCES accounts(id),
 reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 3 AND 500),
 created INTEGER NOT NULL DEFAULT (unixepoch()),
 CHECK(customer<>helper)
);
CREATE VIEW same_person_accounts AS SELECT customer account_id,helper related_id FROM account_identity_links UNION ALL SELECT helper,customer FROM account_identity_links;
CREATE TRIGGER identity_link_guard BEFORE INSERT ON account_identity_links
WHEN NOT EXISTS(SELECT 1 FROM accounts c JOIN accounts h ON h.id=NEW.helper JOIN accounts a ON a.id=NEW.verified_by WHERE c.id=NEW.customer AND c.pilot_role='customer' AND h.pilot_role='helper' AND c.owner=0 AND h.owner=0 AND c.verified=1 AND h.verified=1 AND c.account_state='active' AND h.account_state='active' AND a.owner=1 AND a.account_state='active')
 OR EXISTS(SELECT 1 FROM orders o WHERE o.customer=NEW.customer AND NEW.helper IN(o.provider,o.candidate,o.target))
 OR EXISTS(SELECT 1 FROM pre_order_messages m JOIN orders o ON o.id=m.order_id WHERE o.customer=NEW.customer AND m.helper=NEW.helper)
BEGIN SELECT RAISE(ABORT,'identity_link_forbidden'); END;
CREATE TRIGGER identity_link_no_update BEFORE UPDATE ON account_identity_links BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER identity_link_no_delete BEFORE DELETE ON account_identity_links BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER identity_order_insert BEFORE INSERT ON orders
WHEN EXISTS(SELECT 1 FROM same_person_accounts s WHERE s.account_id=NEW.customer AND s.related_id IN(NEW.provider,NEW.candidate,NEW.target))
BEGIN SELECT RAISE(ABORT,'self_order'); END;
CREATE TRIGGER identity_order_update BEFORE UPDATE OF customer,provider,candidate,target ON orders
WHEN EXISTS(SELECT 1 FROM same_person_accounts s WHERE s.account_id=NEW.customer AND s.related_id IN(NEW.provider,NEW.candidate,NEW.target))
BEGIN SELECT RAISE(ABORT,'self_order'); END;
CREATE TRIGGER identity_offer_insert BEFORE INSERT ON offers
WHEN EXISTS(SELECT 1 FROM orders o JOIN same_person_accounts s ON s.account_id=o.customer WHERE o.id=NEW.order_id AND s.related_id=NEW.helper)
BEGIN SELECT RAISE(ABORT,'self_order'); END;
CREATE TRIGGER identity_recipient_insert BEFORE INSERT ON recipients
WHEN EXISTS(SELECT 1 FROM orders o JOIN same_person_accounts s ON s.account_id=o.customer WHERE o.id=NEW.order_id AND s.related_id=NEW.helper)
BEGIN SELECT RAISE(ABORT,'self_order'); END;
CREATE TRIGGER identity_pre_message_insert BEFORE INSERT ON pre_order_messages
WHEN EXISTS(SELECT 1 FROM orders o JOIN same_person_accounts s ON s.account_id=o.customer WHERE o.id=NEW.order_id AND s.related_id=NEW.helper)
BEGIN SELECT RAISE(ABORT,'self_order'); END;
