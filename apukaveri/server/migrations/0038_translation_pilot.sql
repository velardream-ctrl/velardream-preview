CREATE TABLE translation_settings(id INTEGER PRIMARY KEY CHECK(id=1),enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1)));
INSERT INTO translation_settings(id,enabled) VALUES(1,0);
CREATE TABLE translation_cache(account INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,cache_key TEXT NOT NULL,translated TEXT NOT NULL,expires INTEGER NOT NULL,PRIMARY KEY(account,cache_key));
CREATE INDEX translation_cache_expiry ON translation_cache(expires);
CREATE TABLE translation_attempts(id TEXT PRIMARY KEY,account INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,day TEXT NOT NULL);
CREATE INDEX translation_attempts_day_account ON translation_attempts(day,account);
