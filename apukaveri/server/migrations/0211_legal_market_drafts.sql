-- Additive: Finnish revisions stay in their original table. No public registration or consent changes.
CREATE TABLE IF NOT EXISTS legal_market_drafts (
 id INTEGER PRIMARY KEY,
 country TEXT NOT NULL CHECK(country GLOB '[A-Z][A-Z]' AND country<>'FI'),
 document_key TEXT NOT NULL CHECK(document_key IN('terms','privacy','order','insurance','cancellation','disputes','tester_terms','tester_benefit','order_animal','order_home','order_restricted','order_free','insurance_payment')),
 language TEXT NOT NULL CHECK(language IN('fi','en','ru')),
 revision INTEGER NOT NULL CHECK(revision>0),
 title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 200),
 body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 12000),
 consent_label TEXT NOT NULL CHECK(length(consent_label)<=500),
 document_hash TEXT NOT NULL CHECK(length(document_hash)=64),
 author INTEGER NOT NULL REFERENCES accounts(id),
 created INTEGER NOT NULL,
 UNIQUE(country,document_key,language,revision)
);
CREATE TRIGGER IF NOT EXISTS legal_market_draft_immutable_update BEFORE UPDATE ON legal_market_drafts BEGIN SELECT RAISE(ABORT,'immutable_legal_revision'); END;
CREATE TRIGGER IF NOT EXISTS legal_market_draft_immutable_delete BEFORE DELETE ON legal_market_drafts BEGIN SELECT RAISE(ABORT,'immutable_legal_revision'); END;
