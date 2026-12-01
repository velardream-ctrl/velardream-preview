-- Early access only: a local simulated checkout, no card data and no payment provider.
CREATE TABLE IF NOT EXISTS pilot_topup_attempts (
 account INTEGER NOT NULL REFERENCES accounts(id),
 ref TEXT NOT NULL CHECK(length(ref)=36),
 cents INTEGER NOT NULL CHECK(cents BETWEEN 1 AND 100000),
 outcome TEXT NOT NULL CHECK(outcome IN('approved','declined','cancelled')),
 created INTEGER NOT NULL,
 PRIMARY KEY(account,ref)
);
CREATE TRIGGER IF NOT EXISTS pilot_topup_customer BEFORE INSERT ON pilot_topup_attempts
WHEN NOT EXISTS(SELECT 1 FROM accounts WHERE id=NEW.account AND pilot_role='customer' AND owner=0 AND account_state='active')
BEGIN SELECT RAISE(ABORT,'invalid_topup_account'); END;
CREATE TRIGGER IF NOT EXISTS pilot_topup_credit AFTER INSERT ON pilot_topup_attempts
WHEN NEW.outcome='approved'
BEGIN
 INSERT INTO test_wallet_entries(account,kind,cents,ref) VALUES(NEW.account,'topup',NEW.cents,'checkout-'||NEW.account||'-'||NEW.ref);
END;
CREATE TRIGGER IF NOT EXISTS pilot_topup_immutable BEFORE UPDATE ON pilot_topup_attempts BEGIN SELECT RAISE(ABORT,'immutable_topup_attempt'); END;
CREATE TRIGGER IF NOT EXISTS pilot_topup_no_delete BEFORE DELETE ON pilot_topup_attempts BEGIN SELECT RAISE(ABORT,'immutable_topup_attempt'); END;
