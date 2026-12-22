-- Global owner-controlled switch, off by default. Activation is guarded in the server.
ALTER TABLE insurance_draft ADD COLUMN enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1));
