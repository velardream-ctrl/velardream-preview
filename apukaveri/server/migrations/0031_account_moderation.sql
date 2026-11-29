-- Staff permissions are independent from pilot customer/helper roles.
ALTER TABLE accounts ADD COLUMN staff_role TEXT NOT NULL DEFAULT 'none' CHECK(staff_role IN ('none','admin','moderator'));
ALTER TABLE accounts ADD COLUMN account_state TEXT NOT NULL DEFAULT 'active' CHECK(account_state IN ('active','blocked','deleted'));
ALTER TABLE accounts ADD COLUMN moderation_actor INTEGER REFERENCES accounts(id);
ALTER TABLE accounts ADD COLUMN moderation_reason TEXT;
ALTER TABLE accounts ADD COLUMN moderation_at INTEGER;
CREATE TRIGGER account_moderation_guard BEFORE UPDATE OF staff_role,account_state ON accounts
WHEN (NEW.staff_role<>OLD.staff_role OR NEW.account_state<>OLD.account_state) AND (
 OLD.owner=1 OR OLD.account_state='deleted' OR NEW.moderation_actor IS NULL OR NEW.moderation_actor=OLD.id
 OR NEW.moderation_at IS NULL OR NEW.moderation_reason IS NULL OR length(trim(NEW.moderation_reason)) NOT BETWEEN 3 AND 500
 OR NOT EXISTS(SELECT 1 FROM accounts a WHERE a.id=NEW.moderation_actor AND a.account_state='active' AND (
 a.owner=1 OR (a.staff_role IN ('admin','moderator') AND OLD.staff_role='none' AND NEW.staff_role='none' AND (NEW.account_state<>'deleted' OR a.staff_role='admin'))))
 OR (NEW.account_state='deleted' AND NEW.staff_role<>'none')
 OR (NEW.staff_role<>'none' AND (NEW.account_state<>'active' OR NEW.verified<>1 OR NEW.pilot_role IS NULL))
)
BEGIN SELECT RAISE(ABORT,'moderation_forbidden'); END;
CREATE TRIGGER account_moderation_apply AFTER UPDATE OF staff_role,account_state ON accounts
WHEN NEW.staff_role<>OLD.staff_role OR NEW.account_state<>OLD.account_state
BEGIN
 INSERT INTO events(actor,kind,detail) VALUES(NEW.moderation_actor,'account_moderation',json_object('account',NEW.id,'old_state',OLD.account_state,'state',NEW.account_state,'old_role',OLD.staff_role,'role',NEW.staff_role,'reason',NEW.moderation_reason));
 DELETE FROM pilot_push_devices WHERE session IN (SELECT hash FROM tokens WHERE user=NEW.id AND (NEW.account_state<>'active' OR purpose='admin_session'));
 DELETE FROM tokens WHERE user=NEW.id AND (NEW.account_state<>'active' OR purpose='admin_session');
 UPDATE profiles SET available=0 WHERE user=NEW.id AND NEW.account_state<>'active';
END;
-- A suspended/deactivated helper cannot be enabled by an old in-flight request.
CREATE TRIGGER account_profile_guard BEFORE UPDATE OF available ON profiles
WHEN NEW.available=1 AND EXISTS(SELECT 1 FROM accounts a WHERE a.id=NEW.user AND a.account_state<>'active')
BEGIN SELECT RAISE(ABORT,'moderation_forbidden'); END;
CREATE TRIGGER account_assignment_guard BEFORE UPDATE OF provider,candidate,target ON orders
WHEN (NEW.provider IS NOT OLD.provider AND EXISTS(SELECT 1 FROM accounts WHERE id=NEW.provider AND account_state<>'active'))
 OR (NEW.candidate IS NOT OLD.candidate AND EXISTS(SELECT 1 FROM accounts WHERE id=NEW.candidate AND account_state<>'active'))
 OR (NEW.target IS NOT OLD.target AND EXISTS(SELECT 1 FROM accounts WHERE id=NEW.target AND account_state<>'active'))
BEGIN SELECT RAISE(ABORT,'moderation_forbidden'); END;
CREATE TRIGGER account_order_insert_guard BEFORE INSERT ON orders
WHEN EXISTS(SELECT 1 FROM accounts WHERE id IN (NEW.customer,NEW.provider,NEW.candidate,NEW.target) AND account_state<>'active')
BEGIN SELECT RAISE(ABORT,'moderation_forbidden'); END;
