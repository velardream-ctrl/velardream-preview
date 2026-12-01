-- Recovery requires an independent 256-bit offline code, never just the old shared password.
CREATE TABLE IF NOT EXISTS admin_owner_recovery (
 account_id INTEGER PRIMARY KEY REFERENCES admin_team_credentials(account_id),
 code_hash TEXT NOT NULL CHECK(length(code_hash)=64),
 updated INTEGER NOT NULL
);
