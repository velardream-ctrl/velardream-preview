// Node 22.13+; in-memory fixtures only. Never applied as a migration.
import {DatabaseSync} from "node:sqlite";
import {randomBytes,createHash} from "node:crypto";
import assert from "node:assert/strict";
const db=new DatabaseSync(":memory:");
const secret=()=>randomBytes(32).toString("hex");
const hash=value=>createHash("sha256").update(value).digest("hex");
try {
 db.exec(`
 CREATE TABLE fixture_pair(owner INTEGER PRIMARY KEY,session TEXT,customer INTEGER,helper INTEGER,
 revision INTEGER,enabled INTEGER,synthetic INTEGER,session_until INTEGER);
 INSERT INTO fixture_pair VALUES(1,'a',11,12,1,1,1,500000);
 INSERT INTO fixture_pair VALUES(2,'b',21,22,1,1,1,500000);
 CREATE TABLE fixture_grant(token_hash TEXT PRIMARY KEY,owner INTEGER,session TEXT,customer INTEGER,
 helper INTEGER,revision INTEGER,role TEXT CHECK(role IN ('customer','helper')),
 redeem_until INTEGER,expires INTEGER,revoked INTEGER,guest_hash TEXT UNIQUE);
 `);
 const insert=db.prepare("INSERT INTO fixture_grant VALUES(?,1,'a',11,12,1,'helper',60100,300100,0,NULL)");
 const claim=db.prepare(`
 UPDATE fixture_grant AS g SET guest_hash=?
 WHERE token_hash=? AND guest_hash IS NULL AND revoked=0
 AND redeem_until>? AND expires>?
 AND EXISTS (SELECT 1 FROM fixture_pair p WHERE p.owner=g.owner AND p.session=g.session
  AND p.customer=g.customer AND p.helper=g.helper AND p.revision=g.revision
  AND p.enabled=1 AND p.synthetic=1 AND p.session_until>?)
 RETURNING role`);
 const take=(token,now)=>claim.get(hash(secret()),hash(token),now,now,now);
 const token=secret();insert.run(hash(token));
 assert.equal(take(token,101).role,"helper");
 assert.equal(take(token,101),undefined);
 for(const mutation of ["revoked=1","owner=2","session='b'","helper=22","revision=2","expires=101","redeem_until=101"]){
  const next=secret();insert.run(hash(next));
  db.prepare("UPDATE fixture_grant SET "+mutation+" WHERE token_hash=?").run(hash(next));
  assert.equal(take(next,101),undefined);
 }
 console.log("PASS atomic conditional claim and scope");
}finally{db.close();}
