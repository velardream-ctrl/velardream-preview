import {connect} from "node:http2";
import {createPrivateKey, sign} from "node:crypto";

const host="https://api.sandbox.push.apple.com";
const part=o=>Buffer.from(JSON.stringify(o)).toString("base64url");
const idOK=x=>typeof x==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x);

// A private relay host must authenticate its caller before invoking this function.
// No listening server, Cloudflare binding, or Apple credential is provisioned here.
export function makeSandboxVoipSender({teamId,keyId,bundleId,privateKey,connectAPNs=connect,now=Date.now}){
 if(!/^[A-Z0-9]{10}$/.test(teamId)||!/^[A-Z0-9]{10}$/.test(keyId)||
    !/^[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+){2,}$/.test(bundleId))throw Error("Invalid APNs sandbox configuration");
 const key=createPrivateKey(privateKey);
 if(key.asymmetricKeyType!=="ec"||!["prime256v1","secp256r1","P-256"].includes(key.asymmetricKeyDetails?.namedCurve))throw Error("APNs needs a P-256 signing key");
 let jwt,issuedAt=0,session;
 function auth(){
   const iat=Math.floor(now()/1000);
   if(jwt&&iat-issuedAt<45*60)return jwt;
   const msg=part({alg:"ES256",kid:keyId})+"."+part({iss:teamId,iat});
   jwt=msg+"."+sign("sha256",Buffer.from(msg),{key,dsaEncoding:"ieee-p1363"}).toString("base64url");
   issuedAt=iat;return jwt;
 }
 function connection(){
   if(session&&!session.closed&&!session.destroyed)return session;
   const current=connectAPNs(host);
   const clear=()=>{if(session===current)session=undefined;};
   current.on("error",clear);
   current.once("close",clear);
   current.once("goaway",()=>{clear();current.close();});
   session=current;return current;
 }
 async function send({token,payload}){
   const expiry=Number(payload?.expires_at_ms);
   if(typeof token!=="string"||!/^[a-f0-9]{32,512}$/.test(token)||token.length%2||
     payload?.type!=="apukaveri.incoming_call.v1"||!idOK(payload.call_id)||!["audio","video"].includes(payload.mode)||
     !Number.isSafeInteger(expiry)||expiry<=now()||expiry>now()+120000)return {status:400};
   // Rebuild the payload: no user text, URLs, credentials or SDP on the lock screen.
   const data=JSON.stringify({aps:{},type:payload.type,call_id:payload.call_id,mode:payload.mode,expires_at_ms:String(expiry)});
   return new Promise((resolve,reject)=>{
     let status=502,body="",done=false;
     const finish=(error,result)=>{if(done)return;done=true;clearTimeout(timer);if(error)reject(new Error("APNs transport failed"));else resolve(result);};
     const req=connection().request({":method":"POST",":path":"/3/device/"+token,
       "apns-topic":bundleId+".voip","apns-push-type":"voip","apns-priority":"10","apns-expiration":"0",
       "apns-id":payload.call_id,authorization:"bearer "+auth(),"content-type":"application/json"});
     const timer=setTimeout(()=>{req.close();finish(true);},5000);
     req.setEncoding("utf8");
     req.on("response",headers=>{status=Number(headers[":status"])||502;});
     req.on("data",chunk=>{if(body.length<2048)body=(body+chunk).slice(0,2048);});
     req.once("error",()=>finish(true));
     req.once("end",()=>{
       let reason;try{reason=JSON.parse(body).reason;}catch{}
       if(status===410||status===400&&reason==="BadDeviceToken")finish(null,{status:410});
       else finish(null,{status});
     });
     req.once("close",()=>{if(!done)finish(true);});
     req.end(data);
   });
 }
 return {send, close(){session?.close();session=undefined;}};
}
