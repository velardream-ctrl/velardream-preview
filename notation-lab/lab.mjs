import {demoWav,quantize,nameOf,toMidi,toMusicXml} from './core.mjs';
const $=id=>document.getElementById(id);
const limit=120*1024*1024,maxSeconds=600;
const Audio=window.AudioContext||window.webkitAudioContext;
let source=null, notes=[], worker=null, token=0, busy=false, sampleUrl='';
function state(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error);}
function buttons(){
 $('progress').hidden=$('cancel').hidden=!busy;
 $('analyze').disabled=busy||!source;$('demo').disabled=busy;$('audioFile').disabled=busy;
}
function clear(){
 notes=[];$('results').hidden=true;$('preview').hidden=true;$('preview').removeAttribute('src');$('preview').load();if(sampleUrl)URL.revokeObjectURL(sampleUrl);sampleUrl='';
}
function score(){return quantize(notes,{bpm:$('bpm').value,offset:$('offset').value,grid:$('grid').value,beats:$('meter').value,clef:$('clef').value});}
function update(){
 const s=score();$('report').textContent='В нотный лист попадёт '+s.notes.length+' из '+notes.length+' найденных нот.';
 $('midi').disabled=$('xml').disabled=!s.notes.length;
}
function output(){
 $('notes').textContent='';
 for(const n of notes.slice(0,36)){
  const row=$('notes').insertRow();
  [n.start.toFixed(2),n.end.toFixed(2),nameOf(n.pitch)].forEach(s=>row.insertCell().textContent=s);
 }
 $('results').hidden=false;update();
}
function save(data,ext,type){
 const title=$('title').value.trim()||'Вокальная мелодия';
 const slug=title.replace(/[\/\\:*?"<>|\u0000-\u001f]/g,'-').slice(0,100)||'Мелодия';
 const url=URL.createObjectURL(new Blob([data],{type})), a=document.createElement('a');
 a.href=url;a.download=slug+'.'+ext;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),12000);
}
function decode(ctx,buffer){return new Promise((ok,fail)=>ctx.decodeAudioData(buffer,ok,fail));}
function validate(data){
 if(data.byteLength<44)throw Error('Файл слишком короткий для WAV.');
 const v=new DataView(data);if(v.getUint32(0)!==0x52494646||v.getUint32(8)!==0x57415645)throw Error('Выбери обычный WAV (RIFF/WAVE).');
}
async function run(){
 if(!source||busy)return;
 if(!Audio||!window.Worker){state('Этот браузер не поддерживает анализ аудио. Попробуй современный Chrome или Safari.',true);return;}
 const id=++token;let ctx;
 busy=true;clear();buttons();$('progress').value=0;state('Читаю WAV на устройстве…');
 try{
  ctx=new Audio();
  const data=await source.arrayBuffer();if(id!==token)return;
  validate(data);
  const result=await decode(ctx,data);if(id!==token)return;
  if(result.duration>maxSeconds)throw Error('Максимум 10 минут. Для теста вырежи куплет и припев.');
  // A single channel avoids cancellation if stereo sides carry opposite phase.
  const pcm=new Float32Array(result.getChannelData(0));
  sampleUrl=URL.createObjectURL(source);$('preview').src=sampleUrl;$('preview').hidden=false;
  state('Распознаю ведущую мелодию…');
  worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'});
  const fail=(m)=>{if(id!==token)return;worker?.terminate();worker=null;busy=false;buttons();state(m,true);};
  worker.onerror=()=>fail('Не удалось запустить анализ. Открой страницу по HTTPS или через локальный сервер, не как файл.');
  worker.onmessage=({data:m})=>{
   if(id!==token)return;
   if(m.kind==='progress')$('progress').value=m.value;
   else if(m.kind==='error')fail('Ошибка анализа: '+m.message);
   else if(m.kind==='done'){
    worker.terminate();worker=null;busy=false;notes=m.notes;buttons();
    if(!notes.length){state('Чёткой мелодии не нашла. Попробуй отдельный вокал без бэк-вокала и эффектов.',true);return;}
    output();state('Готов черновик мелодии. Проверь темп и ноты перед отправкой певцу.');
   }
  };
  worker.postMessage({samples:pcm.buffer,rate:result.sampleRate},[pcm.buffer]);
 }catch(e){
  if(id===token){busy=false;buttons();state(e.message||'Не удалось прочитать WAV.',true);}
 }finally{if(ctx)ctx.close().catch(()=>{});}
}
$('audioFile').onchange=()=>{
 clear();source=$('audioFile').files[0]||null;
 if(source&&source.size>limit){source=null;state('Файл больше 120 МиБ. Для пробы выбери короткий WAV.',true);}
 else if(source){$('title').value=source.name.replace(/\.wav$/i,'').slice(0,160);state('Файл выбран. Нажми «Распознать мелодию».');}
 else state('Выбери отдельную вокальную дорожку.');
 buttons();
};
$('analyze').onclick=run;
$('demo').onclick=()=>{$('audioFile').value='';source=new Blob([demoWav()],{type:'audio/wav'});$('title').value='Тест: два фрагмента';$('bpm').value=100;$('offset').value=0;run();};
$('cancel').onclick=()=>{token++;worker?.terminate();worker=null;busy=false;buttons();state('Анализ остановлен. Можно запустить снова.');};
for (const id of ['bpm','offset','grid','meter','clef']) $(id).oninput=update;
$('midi').onclick=()=>save(toMidi(score()),'mid','audio/midi');
$('xml').onclick=()=>save(toMusicXml(score(),$('title').value.trim()||'Вокальная мелодия'),'musicxml','application/vnd.recordare.musicxml+xml');
