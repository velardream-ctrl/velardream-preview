-- Self-reported public résumé; no uploaded documents or third-party contact details.
ALTER TABLE profiles ADD COLUMN helper_bio TEXT NOT NULL DEFAULT '' CHECK(length(helper_bio)<=1500);
ALTER TABLE profiles ADD COLUMN helper_experience TEXT NOT NULL DEFAULT '' CHECK(length(helper_experience)<=1500);
ALTER TABLE profiles ADD COLUMN helper_qualifications TEXT NOT NULL DEFAULT '' CHECK(length(helper_qualifications)<=1000);
ALTER TABLE profiles ADD COLUMN helper_references TEXT NOT NULL DEFAULT '' CHECK(length(helper_references)<=1000);
-- Existing contracts and history remain unchanged. Incomplete pilot profiles must opt back into availability.
UPDATE profiles SET available=0 WHERE available=1 AND EXISTS(SELECT 1 FROM accounts a WHERE a.id=profiles.user AND a.pilot_role='helper');
CREATE TRIGGER helper_cv_available_insert BEFORE INSERT ON profiles
WHEN NEW.available=1 AND EXISTS(SELECT 1 FROM accounts a WHERE a.id=NEW.user AND a.pilot_role='helper')
 AND (length(trim(NEW.helper_bio))<30 OR length(trim(NEW.helper_experience))<10)
BEGIN SELECT RAISE(ABORT,'helper_cv_required'); END;
CREATE TRIGGER helper_cv_available_update BEFORE UPDATE OF available,helper_bio,helper_experience ON profiles
WHEN NEW.available=1 AND EXISTS(SELECT 1 FROM accounts a WHERE a.id=NEW.user AND a.pilot_role='helper')
 AND (length(trim(NEW.helper_bio))<30 OR length(trim(NEW.helper_experience))<10)
BEGIN SELECT RAISE(ABORT,'helper_cv_required'); END;
