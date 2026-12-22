ALTER TABLE translation_settings ADD COLUMN policy TEXT NOT NULL DEFAULT '{}';
ALTER TABLE translation_attempts ADD COLUMN chars INTEGER NOT NULL DEFAULT 0;
ALTER TABLE translation_attempts ADD COLUMN output_chars INTEGER NOT NULL DEFAULT 0;
ALTER TABLE translation_attempts ADD COLUMN field TEXT NOT NULL DEFAULT 'chat';
ALTER TABLE translation_attempts ADD COLUMN outcome TEXT NOT NULL DEFAULT 'reserved';
