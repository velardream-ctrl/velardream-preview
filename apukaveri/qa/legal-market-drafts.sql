-- Isolated prototype. Do not apply to a deployed database.
CREATE TABLE legal_market_draft_revisions (
  country TEXT NOT NULL CHECK(length(country)=2 AND country GLOB '[A-Z][A-Z]'),
  locale TEXT NOT NULL CHECK(locale IN ('fi','en','ru')),
  document_key TEXT NOT NULL CHECK(length(document_key) BETWEEN 1 AND 64),
  revision INTEGER NOT NULL CHECK(revision>0),
  title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 200),
  body TEXT NOT NULL CHECK(length(trim(body)) BETWEEN 1 AND 12000),
  consent_label TEXT NOT NULL CHECK(length(consent_label)<=500),
  actor INTEGER NOT NULL CHECK(actor>0),
  created_at INTEGER NOT NULL,
  PRIMARY KEY(country,locale,document_key,revision)
);
CREATE TRIGGER legal_market_draft_revisions_no_update BEFORE UPDATE ON legal_market_draft_revisions
BEGIN SELECT RAISE(ABORT,'immutable_market_draft_revision'); END;
CREATE TRIGGER legal_market_draft_revisions_no_delete BEFORE DELETE ON legal_market_draft_revisions
BEGIN SELECT RAISE(ABORT,'immutable_market_draft_revision'); END;
