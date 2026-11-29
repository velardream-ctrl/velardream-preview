ALTER TABLE categories ADD COLUMN specialty_kind TEXT;
ALTER TABLE profiles ADD COLUMN specialties TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(specialties) AND json_type(specialties)='array');
ALTER TABLE orders ADD COLUMN specialty TEXT;
INSERT INTO categories(fi,ru,en,icon,specialty_kind) VALUES
('Käännös- ja tulkkauspalvelut','Услуги переводчика','Translation and interpreting','🌐','translation'),
('Tukiopetus ja yksityisopetus','Услуги репетитора','Tutoring','📚','tutoring'),
('Oikeudellinen neuvonta','Юридическая помощь','Legal advice','⚖️','legal'),
('Digituki ja lomakeapu','Помощь с документами и электронными услугами','Digital services and form assistance','📝','forms');
CREATE TRIGGER specialty_order_insert BEFORE INSERT ON orders WHEN EXISTS(SELECT 1 FROM categories c WHERE c.id=NEW.category AND c.specialty_kind IS NOT NULL AND (NEW.specialty IS NULL OR substr(NEW.specialty,1,length(c.specialty_kind)+1)<>c.specialty_kind||':')) BEGIN SELECT RAISE(ABORT,'invalid_specialty'); END;
CREATE TRIGGER specialty_order_assignment BEFORE UPDATE OF provider,candidate,target ON orders WHEN NEW.specialty IS NOT NULL AND ((NEW.provider IS NOT NULL AND NEW.provider IS NOT OLD.provider AND NOT EXISTS(SELECT 1 FROM profiles p,json_each(p.specialties) j WHERE p.user=NEW.provider AND j.value=NEW.specialty)) OR (NEW.candidate IS NOT NULL AND NEW.candidate IS NOT OLD.candidate AND NOT EXISTS(SELECT 1 FROM profiles p,json_each(p.specialties) j WHERE p.user=NEW.candidate AND j.value=NEW.specialty)) OR (NEW.target IS NOT NULL AND NEW.target IS NOT OLD.target AND NOT EXISTS(SELECT 1 FROM profiles p,json_each(p.specialties) j WHERE p.user=NEW.target AND j.value=NEW.specialty))) BEGIN SELECT RAISE(ABORT,'helper_unavailable'); END;
