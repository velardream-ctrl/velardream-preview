// Official PRH open-data precheck. Evidence only: never grants helper eligibility.
// Source: https://avoindata.prh.fi/en/info/swagger-ui (CC BY 4.0).
export const PRH_SOURCE="https://avoindata.prh.fi/opendata-ytj-api/v3/companies";
export function validBusinessId(value){
 if(typeof value!=="string"||!/^\d{7}-\d$/.test(value)||value==="0000000-0")return false;
 const weights=[7,9,10,5,8,4,2],r=weights.reduce((sum,w,i)=>sum+w*Number(value[i]),0)%11;
 return r!==1&&Number(value[8])===(r===0?0:11-r);
}
const normalize=s=>typeof s==="string"?s.normalize("NFC").trim().replace(/\s+/gu," ").toLocaleLowerCase("fi-FI"):"";
export async function precheckBusiness(businessId,name,{fetcher=globalThis.fetch,timeoutMs=5000,now=new Date()}={}){
 const id=typeof businessId==="string"?businessId.trim():"";
 const result=(outcome,fields={})=>({outcome,source:"PRH/YTJ open data",checkedAt:now.toISOString(),requiresManualReview:true,...fields});
 if(!validBusinessId(id))return result("invalid_id");
 if(typeof name!=="string"||!name.trim()||name.length>160)return result("invalid_name");
 const url=new URL(PRH_SOURCE);url.searchParams.set("businessId",id);
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
 try{
  const response=await fetcher(url.toString(),{headers:{Accept:"application/json"},redirect:"error",signal:controller.signal});
  if(!response.ok)return result("registry_unavailable");
  const data=await response.json();
  if(!Array.isArray(data?.companies)||!Number.isSafeInteger(data.totalResults)||data.totalResults<0)return result("registry_unavailable");
  const matches=data.companies.filter(c=>c?.businessId?.value===id);
  if(matches.length===0)return result("manual_lookup_required"); // Tmi and other non-covered records are not proof of invalidity.
  if(matches.length!==1)return result("manual_lookup_required");
  const c=matches[0];
  const names=(Array.isArray(c.names)?c.names:[]).filter(n=>n?.version===1&&!n.endDate&&typeof n.name==="string"&&n.name.trim()).map(n=>n.name);
  const fields={nameMatches:names.some(n=>normalize(n)===normalize(name)),tradeRegisterStatus:typeof c.tradeRegisterStatus==="string"?c.tradeRegisterStatus:null,businessIdStatus:typeof c.status==="string"?c.status:null,endDate:typeof c.endDate==="string"?c.endDate:null,companyForm:(Array.isArray(c.companyForms)?c.companyForms:[]).find(f=>f?.version===1&&!f.endDate)?.type??null,situationCodes:(Array.isArray(c.companySituations)?c.companySituations:[]).filter(x=>!x.endDate).map(x=>x.type).filter(x=>typeof x==="string"),lastModified:typeof c.lastModified==="string"?c.lastModified:null};
  // Unknown codes never imply activity, licence or authority. Keep all outcomes advisory.
  if(fields.endDate&&/^\d{4}-\d{2}-\d{2}$/.test(fields.endDate)&&fields.endDate<=now.toISOString().slice(0,10))return result("dissolution_recorded",fields);
  if(!names.length)return result("manual_lookup_required",fields);
  return result(fields.nameMatches?"registry_name_match":"name_mismatch",fields);
 }catch{return result("registry_unavailable");}finally{clearTimeout(timer);}
}
