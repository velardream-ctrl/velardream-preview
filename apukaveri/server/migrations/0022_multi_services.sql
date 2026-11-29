-- NULL preserves legacy single-category profiles and old seed scripts.
-- New profiles save an explicit validated array; category remains a compatibility field.
ALTER TABLE profiles ADD COLUMN service_categories TEXT
  CHECK(service_categories IS NULL OR
    (json_valid(service_categories) AND json_type(service_categories)='array'));
CREATE TRIGGER profile_services_insert BEFORE INSERT ON profiles
WHEN NEW.service_categories IS NOT NULL AND (
  json_array_length(NEW.service_categories)<1
  OR EXISTS(SELECT 1 FROM json_each(NEW.service_categories) j
    WHERE j.type<>'integer' OR NOT EXISTS(SELECT 1 FROM categories c WHERE c.id=j.value AND c.restricted=0))
  OR (SELECT count(DISTINCT value) FROM json_each(NEW.service_categories))<>json_array_length(NEW.service_categories)
  OR NEW.category IS NOT json_extract(NEW.service_categories,'$[0]')
)
BEGIN SELECT RAISE(ABORT,'invalid_services'); END;
CREATE TRIGGER profile_services_update BEFORE UPDATE OF service_categories,category ON profiles
WHEN NEW.service_categories IS NOT NULL AND (
  json_array_length(NEW.service_categories)<1
  OR EXISTS(SELECT 1 FROM json_each(NEW.service_categories) j
    WHERE j.type<>'integer' OR NOT EXISTS(SELECT 1 FROM categories c WHERE c.id=j.value AND c.restricted=0))
  OR (SELECT count(DISTINCT value) FROM json_each(NEW.service_categories))<>json_array_length(NEW.service_categories)
  OR NEW.category IS NOT json_extract(NEW.service_categories,'$[0]')
)
BEGIN SELECT RAISE(ABORT,'invalid_services'); END;
