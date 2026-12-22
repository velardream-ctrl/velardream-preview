CREATE TABLE pilot_push_key (id INTEGER PRIMARY KEY CHECK(id=1), jwk TEXT NOT NULL, public_key TEXT NOT NULL);
CREATE TABLE pilot_push_devices (endpoint TEXT PRIMARY KEY, session TEXT NOT NULL REFERENCES tokens(hash) ON DELETE CASCADE);
