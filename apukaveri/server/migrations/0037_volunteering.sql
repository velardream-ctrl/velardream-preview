-- Rename the existing category; preserve all references and historical orders.
UPDATE categories SET fi='Vapaaehtoistoiminta',ru='Волонтёрство',en='Volunteering',commission=0 WHERE id=13;
UPDATE service_access_rules SET business_paid=0 WHERE category=13;
-- Prevent a new volunteer order from carrying either a fee or a reimbursement.
CREATE TRIGGER volunteer_free_insert BEFORE INSERT ON orders WHEN NEW.category=13 AND (NEW.labour<>0 OR NEW.reimbursement<>0 OR NEW.fee<>0) BEGIN SELECT RAISE(ABORT,'volunteer_free_only'); END;
CREATE TRIGGER volunteer_free_update BEFORE UPDATE OF category,labour,reimbursement,fee ON orders WHEN NEW.category=13 AND (NEW.category IS NOT OLD.category OR NEW.labour IS NOT OLD.labour OR NEW.reimbursement IS NOT OLD.reimbursement OR NEW.fee IS NOT OLD.fee) AND (NEW.labour<>0 OR NEW.reimbursement<>0 OR NEW.fee<>0) BEGIN SELECT RAISE(ABORT,'volunteer_free_only'); END;
