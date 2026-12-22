import {lab} from "./model.mjs";
let count=0;
function check(value){if(!value)throw Error("failed check "+(count+1));count++;}
function fixture(){
 let time=100,seq=0;
 const record={id:1,active:true,isOwner:true,enabled:true,session:"owner-a",until:999999,
  synthetic:true,customer:11,helper:12,pairRevision:1};
 const actor={id:1,session:record.session,role:"customer"};
 // Deterministic test doubles only. Never use as credentials or as a hash.
 const api=lab({now:()=>time,owner:id=>id===1?record:null,
  secret:()=>String(++seq).padStart(64,"0"),digest:async x=>"fixture:"+x});
 return {api,actor,record,advance:ms=>time+=ms};
}
{
 const {api,actor,advance}=fixture();
 check(!await api.issue(actor,"admin"));
 check(!await api.issue({...actor,session:"other"},"helper"));
 const token=await api.issue(actor,"helper");
 const results=await Promise.all(Array.from({length:20},(_,i)=>api.redeem(token,"source"+i)));
 check(results.filter(Boolean).length===1);
 const guest=results.find(Boolean);
 check(!await api.signal(token));check(await api.signal(guest));check(!await api.signal(guest));
 check(!api.take({...actor,id:2}));check(!api.take({...actor,role:"helper"}));
 advance(32);check(JSON.stringify(api.take(actor))==='{"kind":"diagnostic","durationMs":7600}');
 check(!api.take(actor));
}
for(const change of [{active:false},{enabled:false},{isOwner:false},{synthetic:false},
 {session:"changed"},{pairRevision:2},{helper:99},{customer:98},{until:99}]){
 const {api,actor,record}=fixture();
 const guest=await api.redeem(await api.issue(actor,"customer"),"device");
 Object.assign(record,change);check(!await api.signal(guest));
}
for(const mode of ["redeemExpiry","guestExpiry","revoke","stop","rate","reissue","revokePending"]){
 const {api,actor,advance}=fixture();const token=await api.issue(actor,"helper");
 if(mode==="redeemExpiry")advance(60000);
 if(mode==="rate")for(let i=0;i<5;i++)await api.redeem("bad","device");
 if(mode==="reissue")await api.issue(actor,"customer");
 if(mode==="revokePending")api.revoke(actor);
 const guest=await api.redeem(token,"device");
 if(["redeemExpiry","rate","reissue","revokePending"].includes(mode)){check(!guest);continue;}
 check(!!guest);
 if(mode==="stop"){check(await api.signal(guest));advance(7632);check(!api.take(actor));continue;}
 if(mode==="guestExpiry")advance(300000);else api.revoke(actor);
 check(!await api.signal(guest));
}
console.log("PASS offline guest contract",count);
