DROP TRIGGER confirmed;
CREATE TRIGGER confirmed AFTER INSERT ON confirmations BEGIN
 INSERT INTO events(actor,order_id,kind,detail) VALUES(NEW.actor,NEW.order_id,CASE WHEN NEW.answer='dispute' THEN 'disputed' WHEN NEW.topic='cash' THEN 'cash_claimed' ELSE 'completion_claimed' END,NEW.answer);
 INSERT INTO events(actor,order_id,kind) SELECT NEW.actor,NEW.order_id,CASE WHEN NEW.topic='cash' THEN 'cash_confirmed' ELSE 'completion_confirmed' END WHERE (NEW.topic='completion' AND NEW.answer='yes' AND NEW.actor=(SELECT customer FROM orders WHERE id=NEW.order_id)) OR (NEW.topic='cash' AND (SELECT count(*) FROM confirmations WHERE order_id=NEW.order_id AND topic=NEW.topic AND answer='yes')=2);
 INSERT INTO ledger(order_id,kind,cents,ref,reason) SELECT id,'accrual',fee,'earned-'||id,'customer completion' FROM orders WHERE id=NEW.order_id AND NEW.topic='completion' AND EXISTS(SELECT 1 FROM events WHERE order_id=NEW.order_id AND kind='completion_confirmed');
 INSERT OR IGNORE INTO ledger(order_id,kind,cents,ref,reason) SELECT id,'cash_due',fee,'due-'||id,'dual cash and completion' FROM orders o WHERE id=NEW.order_id AND model='cash' AND EXISTS(SELECT 1 FROM events WHERE order_id=o.id AND kind='cash_confirmed') AND EXISTS(SELECT 1 FROM events WHERE order_id=o.id AND kind='completion_confirmed');
END;
DROP TRIGGER test_wallet_release;
CREATE TRIGGER test_wallet_release AFTER INSERT ON confirmations
WHEN NEW.topic='completion' AND NEW.answer='yes'
BEGIN
  INSERT OR IGNORE INTO test_wallet_entries(account,order_id,kind,cents,ref)
    SELECT o.provider,o.id,'earning',o.labour+o.reimbursement-o.fee,'earning-'||o.id
    FROM orders o
    WHERE o.id=NEW.order_id AND o.cancelled=0 AND o.provider IS NOT NULL
      AND o.labour+o.reimbursement>o.fee
      AND EXISTS(SELECT 1 FROM test_wallet_entries WHERE ref='payment-'||o.id)
      AND NEW.actor=o.customer
      AND NOT EXISTS(SELECT 1 FROM confirmations WHERE order_id=o.id AND answer='dispute');
END;
DROP TRIGGER test_card_capture;
CREATE TRIGGER test_card_capture AFTER INSERT ON confirmations
WHEN NEW.topic='completion' AND NEW.answer='yes'
BEGIN
  UPDATE test_card_payments SET status='captured'
    WHERE order_id=NEW.order_id AND status='reserved'
      AND NEW.actor=(SELECT customer FROM orders WHERE id=NEW.order_id)
      AND expires>unixepoch()
      AND NOT EXISTS(SELECT 1 FROM confirmations WHERE order_id=NEW.order_id AND answer='dispute');
END;

CREATE VIEW pending_customer_completions AS
SELECT o.* FROM orders o JOIN confirmations c ON c.order_id=o.id AND c.actor=o.customer
WHERE c.topic='completion' AND c.answer='yes' AND o.cancelled=0 AND o.provider IS NOT NULL
AND NOT EXISTS(SELECT 1 FROM confirmations WHERE order_id=o.id AND answer='dispute')
AND NOT EXISTS(SELECT 1 FROM events WHERE order_id=o.id AND kind='completion_confirmed')
AND NOT EXISTS(SELECT 1 FROM test_card_payments WHERE order_id=o.id);
INSERT OR IGNORE INTO ledger(order_id,kind,cents,ref,reason)
SELECT id,'accrual',fee,'earned-'||id,'customer completion' FROM pending_customer_completions;
INSERT OR IGNORE INTO ledger(order_id,kind,cents,ref,reason)
SELECT id,'cash_due',fee,'due-'||id,'cash and completion' FROM pending_customer_completions o
WHERE model='cash' AND EXISTS(SELECT 1 FROM events WHERE order_id=o.id AND kind='cash_confirmed');
INSERT OR IGNORE INTO test_wallet_entries(account,order_id,kind,cents,ref)
SELECT provider,id,'earning',labour+reimbursement-fee,'earning-'||id FROM pending_customer_completions o
WHERE labour+reimbursement>fee AND EXISTS(SELECT 1 FROM test_wallet_entries WHERE ref='payment-'||o.id);
INSERT INTO events(actor,order_id,kind) SELECT customer,id,'completion_confirmed' FROM pending_customer_completions;
DROP VIEW pending_customer_completions;
