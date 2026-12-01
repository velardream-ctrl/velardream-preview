-- Non-billable owner configuration; no actual insurance product or payments.
CREATE TABLE IF NOT EXISTS insurance_draft (
 id INTEGER PRIMARY KEY CHECK(id=1),
 provider TEXT NOT NULL DEFAULT 'none' CHECK(provider IN ('none','qover','cachet','onsi','lahitapiola','pohjola','if','covergenius')),
 mode TEXT NOT NULL DEFAULT 'percentage' CHECK(mode IN ('percentage','fixed','provider')),
 bps INTEGER NOT NULL DEFAULT 0 CHECK(bps BETWEEN 0 AND 10000),
 fixed_cents INTEGER NOT NULL DEFAULT 0 CHECK(fixed_cents BETWEEN 0 AND 10000000),
 min_cents INTEGER NOT NULL DEFAULT 0 CHECK(min_cents BETWEEN 0 AND 10000000),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>0),
 updated_at INTEGER,
 updated_by INTEGER
);
INSERT OR IGNORE INTO insurance_draft(id) VALUES(1);
