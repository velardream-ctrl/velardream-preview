-- Isolated sandbox only. Do not apply to a live D1.
CREATE TABLE IF NOT EXISTS native_voip_devices (
 token_hash TEXT PRIMARY KEY NOT NULL,
 user INTEGER NOT NULL,
 session TEXT NOT NULL,
 token_encrypted TEXT NOT NULL,
 updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_native_voip_devices_user ON native_voip_devices(user, updated DESC);
