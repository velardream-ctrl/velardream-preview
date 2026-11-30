-- Full-frame photo, fetched only on demand. Existing thumbnails remain untouched.
CREATE TABLE IF NOT EXISTS avatar_photos (
 user INTEGER PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
 jpeg TEXT NOT NULL CHECK(length(jpeg) BETWEEN 4 AND 614400)
);
