-- RUN-024: append-only pilot contract snapshots and explicit acceptances.
-- Existing bookings and finance are unchanged until the mandatory workflow is enabled separately.
CREATE TABLE IF NOT EXISTS order_contract_versions (
 id INTEGER PRIMARY KEY,
 order_id INTEGER NOT NULL REFERENCES orders(id),
 customer INTEGER NOT NULL REFERENCES accounts(id),
 provider INTEGER NOT NULL REFERENCES accounts(id),
 order_revision INTEGER NOT NULL CHECK(order_revision>=0),
 material_key TEXT NOT NULL CHECK(length(material_key)=64),
 document_hash TEXT NOT NULL CHECK(length(document_hash)=64),
 template_version TEXT NOT NULL,
 snapshot TEXT NOT NULL CHECK(json_valid(snapshot) AND length(snapshot)<=20000),
 created INTEGER NOT NULL,
 UNIQUE(order_id,material_key),
 CHECK(customer<>provider)
);
CREATE INDEX IF NOT EXISTS order_contract_customer ON order_contract_versions(customer,order_id);
CREATE INDEX IF NOT EXISTS order_contract_provider ON order_contract_versions(provider,order_id);
CREATE TABLE IF NOT EXISTS order_contract_acceptances (
 contract_id INTEGER NOT NULL REFERENCES order_contract_versions(id),
 actor INTEGER NOT NULL REFERENCES accounts(id),
 role TEXT NOT NULL CHECK(role IN ('customer','provider')),
 language TEXT NOT NULL CHECK(language IN ('fi','en','ru')),
 document_hash TEXT NOT NULL CHECK(length(document_hash)=64),
 accepted_at INTEGER NOT NULL,
 PRIMARY KEY(contract_id,actor),
 UNIQUE(contract_id,role)
);
CREATE TRIGGER IF NOT EXISTS order_contract_acceptance_party BEFORE INSERT ON order_contract_acceptances
WHEN NOT EXISTS(SELECT 1 FROM order_contract_versions v WHERE v.id=NEW.contract_id AND v.document_hash=NEW.document_hash AND ((NEW.role='customer' AND v.customer=NEW.actor) OR (NEW.role='provider' AND v.provider=NEW.actor)))
BEGIN SELECT RAISE(ABORT,'invalid_contract_acceptance'); END;
CREATE TRIGGER IF NOT EXISTS order_contract_version_update BEFORE UPDATE ON order_contract_versions BEGIN SELECT RAISE(ABORT,'immutable_contract'); END;
CREATE TRIGGER IF NOT EXISTS order_contract_version_delete BEFORE DELETE ON order_contract_versions BEGIN SELECT RAISE(ABORT,'immutable_contract'); END;
CREATE TRIGGER IF NOT EXISTS order_contract_acceptance_update BEFORE UPDATE ON order_contract_acceptances BEGIN SELECT RAISE(ABORT,'immutable_contract'); END;
CREATE TRIGGER IF NOT EXISTS order_contract_acceptance_delete BEFORE DELETE ON order_contract_acceptances BEGIN SELECT RAISE(ABORT,'immutable_contract'); END;
