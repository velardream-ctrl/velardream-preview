-- Isolated simulation; not the real insurance switch or payment ledger.
CREATE TABLE IF NOT EXISTS insurance_demo_settings (
 id INTEGER PRIMARY KEY CHECK(id=1), enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN(0,1)),
 version INTEGER NOT NULL DEFAULT 1
);
INSERT OR IGNORE INTO insurance_demo_settings(id) VALUES(1);
CREATE TABLE IF NOT EXISTS insurance_demo_policies (
 contract_id INTEGER PRIMARY KEY REFERENCES order_contract_versions(id),
 terms_version TEXT NOT NULL,
 document_hash TEXT NOT NULL CHECK(length(document_hash)=64),
 snapshot TEXT NOT NULL CHECK(json_valid(snapshot)),
 premium_cents INTEGER NOT NULL CHECK(premium_cents>0),
 limit_cents INTEGER NOT NULL CHECK(limit_cents>0),
 deductible_cents INTEGER NOT NULL CHECK(deductible_cents>=0),
 created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS insurance_demo_consents (
 contract_id INTEGER NOT NULL REFERENCES insurance_demo_policies(contract_id),
 actor INTEGER NOT NULL REFERENCES accounts(id),
 language TEXT NOT NULL CHECK(language IN('fi','en','ru')),
 accepted_at INTEGER NOT NULL,
 PRIMARY KEY(contract_id,actor)
);
CREATE TABLE IF NOT EXISTS insurance_demo_payments (
 contract_id INTEGER PRIMARY KEY REFERENCES insurance_demo_policies(contract_id),
 actor INTEGER NOT NULL REFERENCES accounts(id),
 cents INTEGER NOT NULL CHECK(cents>0),
 paid_at INTEGER NOT NULL
);
CREATE TRIGGER IF NOT EXISTS insurance_demo_consent_party BEFORE INSERT ON insurance_demo_consents
 WHEN NOT EXISTS(SELECT 1 FROM order_contract_versions v JOIN order_contract_acceptances a ON a.contract_id=v.id AND a.actor=NEW.actor WHERE v.id=NEW.contract_id AND NEW.actor IN(v.customer,v.provider))
 BEGIN SELECT RAISE(ABORT,'invalid_demo_consent'); END;
CREATE TRIGGER IF NOT EXISTS insurance_demo_payment_guard BEFORE INSERT ON insurance_demo_payments
 WHEN NOT EXISTS(SELECT 1 FROM insurance_demo_policies p JOIN order_contract_versions v ON v.id=p.contract_id WHERE p.contract_id=NEW.contract_id AND p.premium_cents=NEW.cents AND v.customer=NEW.actor AND (SELECT COUNT(*) FROM insurance_demo_consents c WHERE c.contract_id=p.contract_id)=2)
 BEGIN SELECT RAISE(ABORT,'invalid_demo_payment'); END;
CREATE TRIGGER IF NOT EXISTS insurance_demo_policy_immutable BEFORE UPDATE ON insurance_demo_policies BEGIN SELECT RAISE(ABORT,'immutable_demo_policy'); END;
CREATE TRIGGER IF NOT EXISTS insurance_demo_consent_immutable BEFORE UPDATE ON insurance_demo_consents BEGIN SELECT RAISE(ABORT,'immutable_demo_consent'); END;
CREATE TRIGGER IF NOT EXISTS insurance_demo_payment_immutable BEFORE UPDATE ON insurance_demo_payments BEGIN SELECT RAISE(ABORT,'immutable_demo_payment'); END;
CREATE TRIGGER IF NOT EXISTS insurance_demo_policy_no_delete BEFORE DELETE ON insurance_demo_policies BEGIN SELECT RAISE(ABORT,'immutable_demo_policy'); END;
CREATE TRIGGER IF NOT EXISTS insurance_demo_consent_no_delete BEFORE DELETE ON insurance_demo_consents BEGIN SELECT RAISE(ABORT,'immutable_demo_consent'); END;
CREATE TRIGGER IF NOT EXISTS insurance_demo_payment_no_delete BEFORE DELETE ON insurance_demo_payments BEGIN SELECT RAISE(ABORT,'immutable_demo_payment'); END;
