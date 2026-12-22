-- Conservative access defaults; only verified businesses may receive paid pilot offers.
CREATE TABLE service_access_rules(
 category INTEGER PRIMARY KEY REFERENCES categories(id),
 free_allowed INTEGER NOT NULL DEFAULT 0 CHECK(free_allowed IN(0,1)),
 business_paid INTEGER NOT NULL DEFAULT 0 CHECK(business_paid IN(0,1))
);
INSERT INTO service_access_rules SELECT id,CASE WHEN restricted=0 AND id IN(3,5,10,11,12,13,16,17) THEN 1 ELSE 0 END,CASE WHEN restricted=0 AND id NOT IN(13,21) THEN 1 ELSE 0 END FROM categories;
CREATE TABLE helper_business(
 helper INTEGER PRIMARY KEY REFERENCES accounts(id),
 business_id TEXT NOT NULL CHECK(length(business_id)=9),
 business_name TEXT NOT NULL CHECK(length(trim(business_name)) BETWEEN 2 AND 160),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','approved','rejected','test_approved')),
 reviewed_by INTEGER REFERENCES accounts(id),
 reviewed_at INTEGER,
 review_reason TEXT
);
CREATE TABLE private_work_policy(
 id INTEGER PRIMARY KEY CHECK(id=1),
 proposed_monthly_cents INTEGER NOT NULL DEFAULT 20000 CHECK(proposed_monthly_cents BETWEEN 0 AND 1000000)
);
INSERT INTO private_work_policy(id) VALUES(1);
-- The proposed private earnings limit is a draft policy only. Paid private work is not enabled.
CREATE VIEW helper_category_access AS
SELECT a.id helper,c.id category,
 CASE WHEN a.pilot_role IS NULL THEN 1 WHEN a.pilot_role='helper' AND a.account_state='active' THEN COALESCE(r.free_allowed,0) ELSE 0 END free_allowed,
 CASE WHEN a.pilot_role IS NULL THEN 1 WHEN a.pilot_role='helper' AND a.account_state='active' AND b.status IN('approved','test_approved') THEN COALESCE(r.business_paid,0) ELSE 0 END paid_allowed
FROM accounts a CROSS JOIN categories c LEFT JOIN service_access_rules r ON r.category=c.id LEFT JOIN helper_business b ON b.helper=a.id WHERE c.restricted=0;
CREATE VIEW helper_order_access AS
SELECT o.id order_id,x.helper FROM orders o JOIN helper_category_access x ON x.category=o.category
WHERE (o.labour=0 AND o.reimbursement=0 AND x.free_allowed=1) OR ((o.labour>0 OR o.reimbursement>0) AND x.paid_allowed=1);
CREATE TRIGGER helper_access_order_insert BEFORE INSERT ON orders
WHEN NEW.target IS NOT NULL AND NOT EXISTS(SELECT 1 FROM helper_category_access x WHERE x.helper=NEW.target AND x.category=NEW.category AND ((NEW.labour=0 AND NEW.reimbursement=0 AND x.free_allowed=1) OR ((NEW.labour>0 OR NEW.reimbursement>0) AND x.paid_allowed=1)))
BEGIN SELECT RAISE(ABORT,'helper_access_denied'); END;
CREATE TRIGGER helper_access_order_update BEFORE UPDATE OF provider,candidate,target ON orders
WHEN (NEW.target IS NOT OLD.target AND NEW.target IS NOT NULL AND NOT EXISTS(SELECT 1 FROM helper_order_access x WHERE x.order_id=OLD.id AND x.helper=NEW.target))
 OR (NEW.candidate IS NOT OLD.candidate AND NEW.candidate IS NOT NULL AND NOT EXISTS(SELECT 1 FROM helper_order_access x WHERE x.order_id=OLD.id AND x.helper=NEW.candidate))
 OR (NEW.provider IS NOT OLD.provider AND NEW.provider IS NOT NULL AND NOT EXISTS(SELECT 1 FROM helper_order_access x WHERE x.order_id=OLD.id AND x.helper=NEW.provider))
BEGIN SELECT RAISE(ABORT,'helper_access_denied'); END;
