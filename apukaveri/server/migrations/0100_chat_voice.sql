CREATE TABLE IF NOT EXISTS chat_voice (
 token TEXT PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
 sender INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 mime TEXT NOT NULL CHECK(mime IN ('audio/webm','audio/mp4','audio/ogg')),
 audio TEXT NOT NULL CHECK(length(audio)<=245760),
 duration INTEGER NOT NULL CHECK(duration BETWEEN 1 AND 30),
 created INTEGER NOT NULL, expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS chat_voice_expiry ON chat_voice(expires);
CREATE INDEX IF NOT EXISTS chat_voice_sender ON chat_voice(sender,created);
