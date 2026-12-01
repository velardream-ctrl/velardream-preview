-- Draft administrative workspace. Dedicated team credentials never become customer/helper credentials.
CREATE TABLE IF NOT EXISTS admin_team_credentials (
 account_id INTEGER PRIMARY KEY REFERENCES accounts(id),
 login TEXT NOT NULL UNIQUE CHECK(length(login) BETWEEN 3 AND 40),
 password_hash TEXT NOT NULL,
 display_name TEXT NOT NULL CHECK(length(display_name) BETWEEN 2 AND 60),
 enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN(0,1)),
 created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS admin_team_invites (
 token_hash TEXT PRIMARY KEY CHECK(length(token_hash)=64),
 login TEXT NOT NULL UNIQUE,
 display_name TEXT NOT NULL,
 created_by INTEGER NOT NULL REFERENCES accounts(id),
 created INTEGER NOT NULL,
 expires INTEGER NOT NULL,
 used_at INTEGER,
 revoked_at INTEGER
);
CREATE TABLE IF NOT EXISTS admin_team_messages (
 id INTEGER PRIMARY KEY,
 sender INTEGER NOT NULL REFERENCES accounts(id),
 recipient INTEGER NOT NULL REFERENCES accounts(id),
 body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 2000),
 created INTEGER NOT NULL,
 CHECK(sender<>recipient)
);
CREATE INDEX IF NOT EXISTS admin_team_messages_parties ON admin_team_messages(sender,recipient,id);
CREATE TABLE IF NOT EXISTS legal_document_drafts (
 id INTEGER PRIMARY KEY,
 document_key TEXT NOT NULL CHECK(document_key IN('terms','privacy','order','insurance','cancellation','disputes','tester_terms','tester_benefit','order_animal','order_home','order_restricted','order_free','insurance_payment')),
 language TEXT NOT NULL CHECK(language IN('fi','en','ru')),
 revision INTEGER NOT NULL CHECK(revision>0),
 title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 200),
 body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 12000),
 consent_label TEXT NOT NULL CHECK(length(consent_label)<=500),
 document_hash TEXT NOT NULL CHECK(length(document_hash)=64),
 author INTEGER NOT NULL REFERENCES accounts(id),
 created INTEGER NOT NULL,
 UNIQUE(document_key,language,revision)
);
CREATE TRIGGER IF NOT EXISTS legal_draft_immutable_update BEFORE UPDATE ON legal_document_drafts BEGIN SELECT RAISE(ABORT,'immutable_legal_revision'); END;
CREATE TRIGGER IF NOT EXISTS legal_draft_immutable_delete BEFORE DELETE ON legal_document_drafts BEGIN SELECT RAISE(ABORT,'immutable_legal_revision'); END;
