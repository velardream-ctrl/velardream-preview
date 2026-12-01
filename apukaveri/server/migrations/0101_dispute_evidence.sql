CREATE TABLE IF NOT EXISTS dispute_evidence (
 id TEXT PRIMARY KEY, dispute_id INTEGER NOT NULL REFERENCES order_disputes(id),
 sender INTEGER NOT NULL REFERENCES accounts(id), kind TEXT NOT NULL CHECK(kind IN ('statement','photo')),
 payload TEXT NOT NULL CHECK(length(payload)<=380000), created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS dispute_evidence_case ON dispute_evidence(dispute_id,created);
CREATE TABLE IF NOT EXISTS dispute_evidence_access (
 id INTEGER PRIMARY KEY, evidence_id TEXT NOT NULL REFERENCES dispute_evidence(id),
 actor INTEGER NOT NULL REFERENCES accounts(id), created INTEGER NOT NULL
);
