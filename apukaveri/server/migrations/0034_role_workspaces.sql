-- An invited tester may create an empty second workspace, never claim another person's existing account.
CREATE TABLE pilot_workspace_origins(
 primary_account INTEGER PRIMARY KEY REFERENCES accounts(id),
 workspace INTEGER NOT NULL UNIQUE REFERENCES accounts(id),
 created INTEGER NOT NULL DEFAULT(unixepoch()),
 CHECK(primary_account<>workspace)
);
CREATE TRIGGER pilot_workspace_origin_guard BEFORE INSERT ON pilot_workspace_origins
WHEN NOT EXISTS(SELECT 1 FROM accounts a JOIN accounts w ON w.id=NEW.workspace WHERE a.id=NEW.primary_account AND a.owner=0 AND a.verified=1 AND a.account_state='active' AND a.pilot_role IN ('customer','helper') AND w.owner=0 AND w.verified=1 AND w.account_state='active' AND w.pilot_role IN ('customer','helper') AND a.pilot_role<>w.pilot_role AND w.password LIKE 'disabled-workspace-%' AND w.email LIKE 'demo-w%@example.invalid')
 OR EXISTS(SELECT 1 FROM same_person_accounts WHERE account_id IN (NEW.primary_account,NEW.workspace))
BEGIN SELECT RAISE(ABORT,'workspace_forbidden'); END;
DROP TRIGGER identity_link_guard;
CREATE TRIGGER identity_link_guard BEFORE INSERT ON account_identity_links
WHEN NOT EXISTS(SELECT 1 FROM accounts c JOIN accounts h ON h.id=NEW.helper JOIN accounts a ON a.id=NEW.verified_by WHERE c.id=NEW.customer AND c.pilot_role='customer' AND h.pilot_role='helper' AND c.owner=0 AND h.owner=0 AND c.verified=1 AND h.verified=1 AND c.account_state='active' AND h.account_state='active' AND a.account_state='active' AND (a.owner=1 OR EXISTS(SELECT 1 FROM pilot_workspace_origins p WHERE p.primary_account=a.id AND ((p.primary_account=NEW.customer AND p.workspace=NEW.helper) OR (p.primary_account=NEW.helper AND p.workspace=NEW.customer)))))
 OR EXISTS(SELECT 1 FROM orders o WHERE o.customer=NEW.customer AND NEW.helper IN(o.provider,o.candidate,o.target))
 OR EXISTS(SELECT 1 FROM pre_order_messages m JOIN orders o ON o.id=m.order_id WHERE o.customer=NEW.customer AND m.helper=NEW.helper)
BEGIN SELECT RAISE(ABORT,'identity_link_forbidden'); END;
CREATE TRIGGER pilot_workspace_origin_link AFTER INSERT ON pilot_workspace_origins
BEGIN
 INSERT INTO account_identity_links(customer,helper,verified_by,reason)
 SELECT CASE WHEN a.pilot_role='customer' THEN a.id ELSE w.id END,CASE WHEN a.pilot_role='helper' THEN a.id ELSE w.id END,a.id,'Authenticated pilot user created a new empty workspace' FROM accounts a JOIN accounts w ON w.id=NEW.workspace WHERE a.id=NEW.primary_account;
END;
CREATE TRIGGER pilot_workspace_origin_no_update BEFORE UPDATE ON pilot_workspace_origins BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER pilot_workspace_origin_no_delete BEFORE DELETE ON pilot_workspace_origins BEGIN SELECT RAISE(ABORT,'immutable'); END;
-- Suspending one workspace revokes sessions in both; neither is usable until both are active.
CREATE TRIGGER linked_workspace_revoke AFTER UPDATE OF account_state ON accounts
WHEN NEW.account_state<>OLD.account_state AND NEW.account_state<>'active'
BEGIN
 DELETE FROM pilot_push_devices WHERE session IN(SELECT t.hash FROM tokens t JOIN same_person_accounts s ON s.related_id=t.user WHERE s.account_id=NEW.id);
 DELETE FROM tokens WHERE user IN(SELECT related_id FROM same_person_accounts WHERE account_id=NEW.id);
 UPDATE profiles SET available=0 WHERE user IN(SELECT related_id FROM same_person_accounts WHERE account_id=NEW.id);
END;
