import {make} from "/ringer.mjs";
function element(tag,text){
 const el=document.createElement(tag);el.textContent=text;document.body.append(el);return el;
}
const status=element("p","Ожидание");status.setAttribute("role","status");
const input=element("input","");input.type="password";input.autocomplete="off";
const isOwner=location.pathname==="/owner";
input.setAttribute("aria-label",isOwner?"Ключ локального стенда":"Одноразовый код");
let credential="";
function read(){const s=input.value;input.value="";return s;}
function button(title,fn){
 const b=element("button",title);
 b.onclick=async e=>{
  if(!e.isTrusted||document.hidden)return;
  b.disabled=true;
  try{await fn();}catch{status.textContent="Недоступно";}finally{b.disabled=false;}
 };
 return b;
}
const headers=()=>({"X-Lab":"1",Authorization:"Bearer "+credential});
async function post(path,signal){
 const response=await fetch(path,{method:"POST",credentials:"omit",headers:headers(),redirect:"error",signal});
 if(!response.ok)throw Error();
 return response;
}
if(!isOwner){
 button("Погасить код",async()=>{
  credential=read();
  try{credential=await (await post("/redeem")).text();}
  catch{credential="";throw Error();}
  status.textContent="Код принят";
 });
 button("Запросить проверку",async()=>{
  await post("/signal");status.textContent="Запрос отправлен";
 });
}else{
 const code=element("output","");
 const ringer=make((url,opts)=>fetch(url,{...opts,credentials:"omit",headers:headers()}));
 let channel,watch,finish,clearCode,epoch=0;
 function stop(){
  clearTimeout(finish);ringer.stop();status.textContent="Остановлено";
 }
 function close(){
  epoch++;channel?.abort();channel=null;clearTimeout(watch);code.textContent="";stop();
 }
 async function listen(id){
  const response=await post("/listen",channel.signal);
  const reader=response.body.getReader(),decoder=new TextDecoder();
  let pending="";
  while(id===epoch){
   const {done,value}=await reader.read();
   if(done||id!==epoch||document.hidden)return;
   clearTimeout(watch);watch=setTimeout(close,1600);
   pending+=decoder.decode(value,{stream:true});
   const lines=pending.split("\n");pending=lines.pop();
   for(const line of lines){
    if(line==="ready")status.textContent="Приём разрешён";
    if(line==="stop")stop();
    if(line.startsWith("ring ")){
     const [,until,role]=line.split(" "),ms=Math.min(7632,Number(until)-Date.now());
     if(!(ms>0)||!ringer.ready){status.textContent="Проверьте звук";continue;}
     ringer.setRinging(true,Date.now()+ms,false,true);
     status.textContent="Проверка мелодии · "+(role==="customer"?"заказчик":"исполнитель");
     finish=setTimeout(stop,ms);
    }
   }
  }
 }
 button("Разрешить приём",async()=>{
  close();const id=epoch;
  if(input.value)credential=read();
  if(!await ringer.arm(true)||document.hidden||id!==epoch)throw Error();
  channel=new AbortController();
  try{await listen(id);}finally{if(id===epoch)close();}
 });
 for(const [role,label] of [["helper","Пригласить исполнителя"],["customer","Пригласить заказчика"]]){
  button(label,async()=>{
   const id=epoch,token=await (await post("/issue/"+role)).text();
   if(id!==epoch)return;
   code.textContent=token;clearTimeout(clearCode);clearCode=setTimeout(()=>code.textContent="",60000);
  });
 }
 button("Отозвать",async()=>{
  close();await post("/revoke");status.textContent="Отозвано";
 });
 document.addEventListener("visibilitychange",()=>{if(document.hidden)close();});
 window.addEventListener("pagehide",close);
}
