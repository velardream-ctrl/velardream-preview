import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const schema=readFileSync(new URL("../qa/legal-market-drafts.sql",import.meta.url),"utf8");
// Atomic SQLite statement. Use server-derived actor and validated ISO country / locale scope.
const write=`INSERT INTO legal_market_draft_revisions
(country, locale, document_key, revision, title, body, consent_label, actor, created_at)
SELECT ?, ?, ?, ? + 1, ?, ?, ?, ?, ?
WHERE ? = COALESCE((
 SELECT MAX(revision) FROM legal_market_draft_revisions
 WHERE country = ? AND locale = ? AND document_key = ?
), 0)
RETURNING revision`;

test("draft storage scopes countries/locales/keys; stale edits and mutation are rejected",()=>{
 const db=new DatabaseSync(":memory:");try {
   db.exec(schema);
   const save=(c,l,k,rev,body)=>db.prepare(write).get(c,l,k,rev,"fixture",body,"",1,1000,rev,c,l,k);
   const read=(c,l,k)=>db.prepare("SELECT body FROM legal_market_draft_revisions WHERE country=? AND locale=? AND document_key=? ORDER BY revision DESC LIMIT 1").get(c,l,k)?.body;
   assert.equal(read("US","ru","terms"),undefined);
   assert.equal(save("FI","ru","terms",0,"FI").revision,1);
   assert.equal(save("US","ru","terms",0,"US Russian").revision,1);
   assert.equal(save("US","en","terms",0,"US English").revision,1);
   assert.equal(save("US","ru","privacy",0,"US privacy").revision,1);
   assert.equal(save("US","ru","terms",1,"US Russian next").revision,2);
   assert.equal(save("US","ru","terms",1,"stale editor"),undefined);
   assert.equal(read("FI","ru","terms"),"FI");
   assert.equal(read("US","ru","terms"),"US Russian next");
   assert.equal(read("US","en","terms"),"US English");
   assert.equal(read("US","ru","privacy"),"US privacy");
   assert.throws(()=>db.exec("UPDATE legal_market_draft_revisions SET body='overwrite'"),/immutable/);
   assert.throws(()=>db.exec("DELETE FROM legal_market_draft_revisions"),/immutable/);
 }finally { db.close(); }
});
