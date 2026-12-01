-- Owner-managed recovery of the original administrator account, not a new identity.
CREATE TABLE IF NOT EXISTS admin_team_resets(
 account_id INTEGER PRIMARY KEY REFERENCES admin_team_credentials(account_id),
 token_hash TEXT NOT NULL UNIQUE CHECK(length(token_hash)=64),
 created_by INTEGER NOT NULL REFERENCES accounts(id),
 created INTEGER NOT NULL,
 expires INTEGER NOT NULL,
 used_at INTEGER,
 revoked_at INTEGER
);
