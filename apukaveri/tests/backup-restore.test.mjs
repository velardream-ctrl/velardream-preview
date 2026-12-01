import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {mkdtempSync,rmSync,readdirSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
test("synthetic backup restores accounts, orders, chat and checkout records without touching the source",()=>{
 const dir=mkdtempSync(join(tmpdir(),"ak-backup-"));const source=new DatabaseSync(join(dir,"source.sqlite"));let restored;
 try{
  source.exec("PRAGMA foreign_keys=ON");
  const migrations=new URL("../server/migrations/",import.meta.url);
  for(const name of readdirSync(migrations).filter(n=>n.endsWith(".sql")).sort()){source.exec("BEGIN");source.exec(readFileSync(new URL(name,migrations),"utf8"));source.exec("COMMIT");}
  source.exec("INSERT INTO accounts(id,email,password,verified,pilot_role) VALUES(101,'demo-backup-customer@example.invalid','disabled',1,'customer'),(102,'demo-backup-helper@example.invalid','disabled',1,'helper')");
  source.exec("INSERT INTO profiles(user,alias) VALUES(101,'QA customer'),(102,'QA helper')");
  const now=Date.now();source.prepare("INSERT INTO orders(id,customer,provider,category,city,start,end,kind,labour,fee,percent,model,task_description) VALUES(901,101,102,3,'Kitee',?,?,'planned',2500,375,15,'online','Synthetic backup order')").run(now+3600000,now+7200000);
  source.prepare("INSERT INTO order_messages(order_id,sender,kind,body,created) VALUES(901,101,'text','Synthetic backup message',?)").run(now);
  source.prepare("INSERT INTO pilot_topup_attempts(account,ref,cents,outcome,created) VALUES(101,?,1000,'approved',?)").run("00000000-0000-4000-8000-000000000001",now);
  const tables=["accounts","profiles","orders","order_messages","pilot_topup_attempts","test_wallet_entries"];
  const snap=db=>tables.map(t=>JSON.stringify(db.prepare("SELECT * FROM "+t+" ORDER BY rowid").all()));
  const expected=snap(source);
  source.prepare("VACUUM INTO ?").run(join(dir,"copy.sqlite"));
  restored=new DatabaseSync(join(dir,"copy.sqlite"));restored.exec("PRAGMA foreign_keys=ON");
  assert.equal(restored.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
  assert.deepEqual(restored.prepare("PRAGMA foreign_key_check").all(),[]);
  assert.deepEqual(snap(restored),expected);
  restored.exec("UPDATE profiles SET alias='Changed in restored copy' WHERE user=101");
  assert.deepEqual(snap(source),expected);
 }finally{restored?.close();source.close();rmSync(dir,{recursive:true,force:true});}
});
