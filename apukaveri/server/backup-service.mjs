// Dedicated backup service, reachable only through a private Worker service binding.
const prefix="apukaveri/d1/";
const validId=id=>typeof id==="string"&&/^ak-backup-[0-9]{10,13}$/.test(id);
const ready=e=>!!e.BACKUP_BUCKET&&!!e.BACKUP_WORKFLOW&&/^[a-f0-9]{32}$/.test(e.CF_ACCOUNT_ID||"")&&/^[a-f0-9-]{36}$/.test(e.CF_DATABASE_ID||"")&&typeof e.D1_EXPORT_TOKEN==="string"&&e.D1_EXPORT_TOKEN.length>20;
const response=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export async function exportDatabase(env,id,{fetcher=fetch,wait=sleep,maxPolls=100}={}){
 if(!ready(env)||!validId(id))throw Error("backup_configuration_missing");
 const key=prefix+id+".sql",manifestKey=prefix+id+".json";
 const prior=await env.BACKUP_BUCKET.get(manifestKey);
 if(prior)return prior.json();
 const lock=await env.BACKUP_BUCKET.put(prefix+"export.lock",id,{onlyIf:{etagDoesNotMatch:"*"}});
 if(!lock)throw Error("backup_busy");
 try{
  const url="https://api.cloudflare.com/client/v4/accounts/"+env.CF_ACCOUNT_ID+"/d1/database/"+env.CF_DATABASE_ID+"/export";
  let bookmark=null;
  for(let n=0;n<maxPolls;n++){
   const r=await fetcher(url,{method:"POST",redirect:"error",headers:{Authorization:"Bearer "+env.D1_EXPORT_TOKEN,"Content-Type":"application/json"},body:JSON.stringify({output_format:"polling",...(bookmark?{current_bookmark:bookmark}:{})})});
   if(!r.ok)throw Error("backup_export_failed");
   const v=await r.json(),x=v.result;
   if(!v.success||!x||x.status==="error")throw Error("backup_export_failed");
   bookmark=x.at_bookmark||bookmark;
   if(x.status==="complete"){
    const download=new URL(x.result?.signed_url||x.signed_url||"");
    if(download.protocol!=="https:"||download.username||download.password)throw Error("backup_download_invalid");
    const file=await fetcher(download,{redirect:"error"});if(!file.ok||!file.body)throw Error("backup_download_failed");
    // SQL never goes to the browser. R2 bucket must remain private.
    const object=await env.BACKUP_BUCKET.put(key,file.body,{httpMetadata:{contentType:"application/sql"},customMetadata:{job:id}});
    if(!object||!object.size)throw Error("backup_empty");
    const manifest={id,created_at:new Date().toISOString(),database_bytes:object.size,etag:object.etag,bookmark,source_revision:/^[a-f0-9]{40}$/.test(env.APP_SOURCE_REVISION||"")?env.APP_SOURCE_REVISION:null,scope:"d1_schema_and_data",restore_verified:false};
    await env.BACKUP_BUCKET.put(manifestKey,JSON.stringify(manifest),{httpMetadata:{contentType:"application/json"}});
    return manifest;
   }
   if(!bookmark)throw Error("backup_missing_bookmark");
   await wait(3000);
  }
  throw Error("backup_export_timeout");
 }finally{await env.BACKUP_BUCKET.delete(prefix+"export.lock");}
}
export async function startBackup(env,now=Date.now()){
 if(!ready(env))throw Error("backup_configuration_missing");
 const id="ak-backup-"+Math.floor(now/900000)*900000;
 try{await env.BACKUP_WORKFLOW.create({id,params:{id}});}
 catch(e){if(!String(e?.message).includes("instance.already_exists"))throw Error("backup_start_failed");}
 return id;
}
export async function backupService(request,env){
 const url=new URL(request.url);
 if(!ready(env))return response({configured:false,items:[]},503);
 if(url.pathname==="/create"&&request.method==="POST"){try{return response({id:await startBackup(env),state:"queued"},202);}catch{return response({error:"backup_start_failed"},503);}}
 if(url.pathname==="/status"&&request.method==="GET"){
  const id=url.searchParams.get("id");if(!validId(id))return response({},400);
  const object=await env.BACKUP_BUCKET.get(prefix+id+".json");
  if(object)return response({state:"saved",backup:await object.json()});
  try{const state=await (await env.BACKUP_WORKFLOW.get(id)).status();return response({state:["queued","running","waiting","paused","errored","terminated","complete"].includes(state.status)?state.status:"unknown"});}catch{return response({state:"unknown"},404);}
 }
 if(url.pathname==="/list"&&request.method==="GET"){
  // List only completed manifests, not dump data or signed URLs.
  const list=await env.BACKUP_BUCKET.list({prefix,limit:1000});
  const names=list.objects.filter(o=>/^apukaveri\/d1\/ak-backup-[0-9]{10,13}\.json$/.test(o.key)).sort((a,b)=>b.key.localeCompare(a.key)).slice(0,30);
  const items=[];for(const o of names){const v=await env.BACKUP_BUCKET.get(o.key);if(v)items.push(await v.json());}
  return response({configured:true,items,truncated:!!list.truncated,locked:!!await env.BACKUP_BUCKET.head(prefix+"export.lock")});
 }
 return response({},404);
}
