import {DatabaseSync} from "node:sqlite";
import {createD1LoginThrottle,LOGIN_THROTTLE_QA_SCHEMA} from "./d1-store.mjs";
const db=new DatabaseSync(process.argv[2]);db.exec("PRAGMA busy_timeout=10000;");db.exec(LOGIN_THROTTLE_QA_SCHEMA);
const binding={prepare(sql){return {bind(...args){return {first:async()=>db.prepare(sql).get(...args)??null}}}}};
const check=createD1LoginThrottle({db:binding,secret:Buffer.alloc(32,7),sourceLimit:30,pairLimit:1,clock:()=>1000});
process.send("ready");process.once("message",async()=>{const result=await check({source:"synthetic",account:"same"});db.close();process.send(result,()=>process.disconnect())});
