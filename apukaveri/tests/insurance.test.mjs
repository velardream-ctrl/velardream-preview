import test from "node:test";
import assert from "node:assert/strict";
import {database} from "../server/local.mjs";
import worker,{password} from "../server/worker.mjs";
import {estimatePremium,validDraft,canStartInsuredWork} from "../server/insurance.mjs";

const draft={provider:"qover",mode:"percentage",bps:300,fixed_cents:0,min_cents:50};
test("premium is estimated in integer cents, never billed or covered",()=>{
 const q=estimatePremium(5000,1000,draft,1);
 assert.equal(q.estimated_cents,150);
 assert.equal(q.charged_cents,0);
 assert.equal(q.coverage_confirmed,false);
 assert.equal(q.production_allowed,false);
 assert.equal(q.policy_id,null);
 assert.equal(estimatePremium(1,0,draft,1).estimated_cents,50);
 assert.equal(estimatePremium(0,0,draft,1).estimated_cents,0);
 assert.equal(estimatePremium(0,0,draft,13).estimated_cents,0);
 assert.equal(estimatePremium(5000,0,{...draft,mode:"fixed",fixed_cents:175},1).estimated_cents,175);
 assert.equal(estimatePremium(5000,0,{...draft,mode:"provider"},1).estimated_cents,null);
 for(const bad of [{...draft,bps:-1},{...draft,bps:1.5},{...draft,provider:"unknown"},{...draft,mode:"fixed",fixed_cents:10}]){
  assert.equal(validDraft(bad),false);
  assert.throws(()=>estimatePremium(5000,0,bad,1));
 }
 assert.throws(()=>estimatePremium(1.5,0,draft,1));
 assert.equal(canStartInsuredWork({required:true,mode:"live",policy:{active:true}}).allowed,false);
 assert.deepEqual(canStartInsuredWork({required:true,mode:"synthetic"}),{allowed:true,insured:false,test_only:true});
});
test("owner-only draft survives reads; stale revisions and insurance activation are rejected",async()=>{
 const db=database(),origin="https://pilot.example.invalid",secret="qa-insurance-owner-password-1234",pass="qa-insurance-customer-password-1234",env={MODE:"synthetic",DB:db,invitationPilot:true,PILOT_ADMIN_PASSWORD:secret};
 db.prepare("INSERT INTO accounts(id,email,password,verified,pilot_role) VALUES(101,?,?,1,'customer')").bind("demo-insurance@example.invalid",await password(pass,"test-insurance")).run();
 const call=(path,body,cookie)=>worker.fetch(new Request(origin+"/api/"+path,{method:body===undefined?"GET":"POST",headers:{...(body===undefined?{}:{"Content-Type":"application/json",Origin:origin}),...(cookie?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})}),env);
 const ok=async(r)=>{assert.equal(r.status,200,await r.clone().text());return r;};
 const cookie=r=>r.headers.get("Set-Cookie").split(";")[0];
 const owner=cookie(await ok(await call("admin/login",{password:secret})));
 const customer=cookie(await ok(await call("login",{email:"demo-insurance@example.invalid",password:pass,role:"customer"})));
 assert.equal((await call("admin/insurance")).status,401);
 assert.ok([401,403].includes((await call("admin/insurance",undefined,customer)).status));
 const initial=await (await ok(await call("admin/insurance",undefined,owner))).json();
 assert.equal(initial.charges_enabled,false);
 const write={...draft,version:initial.draft.version};
 const saved=await (await ok(await call("admin/insurance",write,owner))).json();
 assert.equal(saved.draft.version,initial.draft.version+1);
 assert.equal(saved.draft.bps,300);
 assert.equal(saved.coverage_confirmed,false);
 assert.equal((await call("admin/insurance",write,owner)).status,409);
 assert.equal((await call("admin/insurance",{...write,version:saved.draft.version,coverage_confirmed:true},owner)).status,400);
 const reread=await (await ok(await call("admin/insurance",undefined,owner))).json();
 assert.equal(reread.draft.provider,"qover");
 const q=await (await ok(await call("admin/insurance/estimate",{category:1,labour:5000,reimbursement:0},owner))).json();
 assert.equal(q.estimated_cents,150);
 assert.equal(q.charged_cents,0);
 assert.equal((await call("admin/insurance/estimate",{category:999999,labour:5000,reimbursement:0},owner)).status,400);
});
