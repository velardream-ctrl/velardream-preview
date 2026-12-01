CREATE TABLE pilot_calls (
 id TEXT PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
 caller INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 callee INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 caller_session TEXT NOT NULL, callee_session TEXT,
 mode TEXT NOT NULL CHECK(mode IN ('audio','video')),
 state TEXT NOT NULL CHECK(state IN ('ringing','accepted','declined','cancelled','missed','ended','expired','failed')),
 created INTEGER NOT NULL, expires INTEGER NOT NULL, accepted INTEGER,
 caller_video INTEGER NOT NULL DEFAULT 0 CHECK(caller_video IN(0,1)), callee_video INTEGER NOT NULL DEFAULT 0 CHECK(callee_video IN(0,1)),
 offer TEXT, answer TEXT, CHECK(caller<>callee)
);
CREATE INDEX pilot_calls_caller ON pilot_calls(caller,state,expires);
CREATE INDEX pilot_calls_callee ON pilot_calls(callee,state,expires);
CREATE INDEX pilot_calls_expiry ON pilot_calls(expires);
