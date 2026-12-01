-- Pilot-only bounded encrypted originals. Existing evidence and access history are unchanged.
CREATE TABLE IF NOT EXISTS dispute_evidence_files (
 evidence_id TEXT PRIMARY KEY REFERENCES dispute_evidence(id),
 size_bytes INTEGER NOT NULL CHECK(size_bytes BETWEEN 1 AND 5242880),
 parts INTEGER NOT NULL CHECK(parts BETWEEN 1 AND 14)
);
CREATE TABLE IF NOT EXISTS dispute_evidence_file_parts (
 evidence_id TEXT NOT NULL REFERENCES dispute_evidence_files(evidence_id),
 part INTEGER NOT NULL CHECK(part BETWEEN 0 AND 13),
 ciphertext TEXT NOT NULL CHECK(length(ciphertext)<=525000),
 PRIMARY KEY(evidence_id,part)
);
