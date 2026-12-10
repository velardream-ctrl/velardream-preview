import {demoWav,quantize,nameOf,toMidi,toMusicXml,parseLyricDraft} from './core.mjs';
import {renderStaff} from './staff.mjs';
const $=id=>document.getElementById(id);
const limit=120*1024*1024,maxSeconds=600;
const Audio=window.AudioContext||window.webkitAudioContext;
let playback=null;
let selected=null, lyrics=Object.create(null);
let source=null, notes=[], worker=null, token=0, busy=false, sampleUrl='';
function state(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error);}
function buttons(){
 $('progress').hidden=$('cancel').hidden=!busy;
 $('analyze').disabled=busy||!source;$('demo').disabled=busy;$('audioFile').disabled=busy;
}
function clear(){
 stopNotes();$('transpose').value=0;notes=[];selected=null;lyrics=Object.create(null);$('lyricReport').textContent='Для правки нажми на ноту на нотном стане.';$('results').hidden=true;$('preview').hidden=true;$('preview').removeAttribute('src');$('preview').load();if(sampleUrl)URL.revokeObjectURL(sampleUrl);sampleUrl='';
}
function score(){return quantize(notes,{bpm:$('bpm').value,offset:$('offset').value,grid:$('grid').value,beats:$('meter').value,clef:$('clef').value,transpose:$('transpose').value});}
function draw(s=score()){
 $('scoreTitle').textContent=$('title').value.trim()||'Вокальная мелодия';
 renderStaff($('staff'),s,lyrics,selected,id=>{
  selected=id;draw();refreshEditor();$('noteLyric').focus();
 });
}
function refreshEditor(){
 const visible=score().notes, idx=visible.findIndex(n=>n.id===selected), item=visible[idx], l=lyrics[selected];
 $('noteLyric').value=l?.extend?'~':(l?.text||'')+(['begin','middle'].includes(l?.syllabic)?'-':'');
 $('noteLyric').disabled=!item;
 $('selectedNote').textContent=item?'Слог · нота '+(idx+1)+' из '+visible.length+' ('+nameOf(item.pitch)+')':'Слог';
 $('prevNote').disabled=idx<=0;$('nextNote').disabled=idx<0||idx===visible.length-1;
}
function update(){
 const s=score(), shift=Number($('transpose').value);
 const shiftText=(shift>0?'+':shift<0?'−':'')+Math.abs(shift);
 $('transposeValue').textContent=shiftText+' пт.';
 $('transpose').setAttribute('aria-valuetext',shiftText+' полутонов');
 $('shiftDown').disabled=shift<=-12;$('shiftUp').disabled=shift>=12;$('resetShift').disabled=shift===0;
 $('listenNotes').disabled=!s.notes.length||!Audio;
 const pitches=s.notes.map(n=>n.pitch);
 $('scoreRange').textContent=pitches.length?'Диапазон нот: '+nameOf(Math.min(...pitches))+' – '+nameOf(Math.max(...pitches)):'';
 if(!s.notes.some(n=>n.id===selected))selected=s.notes[0]?.id??null;$('report').textContent='В нотный лист попадёт '+s.notes.length+' из '+notes.length+' найденных нот.';
 $('midi').disabled=$('xml').disabled=$('print').disabled=!s.notes.length;
 draw(s);refreshEditor();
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
$('demo').onclick=()=>{$('audioFile').value='';$('lyricsText').value='Ти-хо ~ па-да';source=new Blob([demoWav()],{type:'audio/wav'});$('title').value='Тест: два фрагмента';$('bpm').value=100;$('offset').value=0;run();};
$('cancel').onclick=()=>{token++;worker?.terminate();worker=null;busy=false;buttons();state('Анализ остановлен. Можно запустить снова.');};
function stopNotes() {
 if(playback){const {ctx,timer}=playback;playback=null;clearTimeout(timer);ctx.close().catch(()=>{});}
 $('listenNotes').textContent='Прослушать ноты';
}
function shift(n){$('transpose').value=String(Math.max(-12,Math.min(12,n)));stopNotes();update();}
$('shiftDown').onclick=()=>shift(Number($('transpose').value)-1);
$('shiftUp').onclick=()=>shift(Number($('transpose').value)+1);
$('resetShift').onclick=()=>shift(0);
$('transpose').oninput=()=>{stopNotes();update();};
$('listenNotes').onclick=async()=>{
 if(playback){stopNotes();return;}
 const s=score();if(!Audio||!s.notes.length)return;
 $('preview').pause();
 const ctx=new Audio();
 try{
  await ctx.resume();
  const t=ctx.currentTime+.06, end=Math.min(24,s.notes.at(-1).end*s.units)+.1;
  for(const n of s.notes){
   const start=n.start*s.units;if(start>=24)break;
   const stop=Math.min(n.end*s.units,24);
   const osc=ctx.createOscillator(),gain=ctx.createGain();
   osc.type='triangle';osc.frequency.value=440*2**((n.pitch-69)/12);
   osc.connect(gain);gain.connect(ctx.destination);
   gain.gain.setValueAtTime(0,t+start);
   gain.gain.linearRampToValueAtTime(.13,t+start+Math.min(.018,(stop-start)/3));
   gain.gain.setTargetAtTime(0,t+Math.max(start+.02,stop-.025),.008);
   osc.start(t+start);osc.stop(t+stop+.035);
  }
  playback={ctx,timer:setTimeout(stopNotes,(end+.06)*1000)};
  $('listenNotes').textContent='Остановить ноты';
 }catch(_){ctx.close().catch(()=>{});state('Браузер не смог воспроизвести ноты.',true);}
};
$('preview').addEventListener('play',stopNotes);
for (const id of ['bpm','offset','grid','meter','clef']) $(id).oninput=()=>{stopNotes();update();};
$('midi').onclick=()=>save(toMidi(score()),'mid','audio/midi');
$('xml').onclick=()=>save(toMusicXml(score(),$('title').value.trim()||'Вокальная мелодия',lyrics),'musicxml','application/vnd.recordare.musicxml+xml');
$('title').oninput=()=>{$('scoreTitle').textContent=$('title').value.trim()||'Вокальная мелодия';};
$('print').onclick=()=>window.print();
$('placeLyrics').onclick=()=>{
 const items=parseLyricDraft($('lyricsText').value),visible=score().notes;
 if(!items.length){$('lyricReport').textContent='Сначала вставь или напиши текст.';return;}
 if(visible.some(n=>lyrics[n.id])&&!window.confirm('Заменить расстановку слогов на видимых нотах?'))return;
 visible.forEach((n,i)=>{if(items[i])lyrics[n.id]=items[i];else delete lyrics[n.id];});
 const excess=items.length-visible.length;
 $('lyricReport').textContent=excess>0?'Не хватило нот для '+excess+' слогов. Проверь текст и распознавание.':
 excess<0?'Остались ноты без текста: '+(-excess)+'. Проверь протяжные слоги и паузы.':
 'Слоги расставлены по порядку. Сверь их со звучанием.';
 draw();refreshEditor();
};
function step(delta){
 const n=score().notes, i=n.findIndex(x=>x.id===selected), next=n[i+delta];
 if(!next)return;
 selected=next.id;draw();refreshEditor();$('noteLyric').focus();
}
$('prevNote').onclick=()=>step(-1);$('nextNote').onclick=()=>step(1);
$('noteLyric').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();step(1);}};
$('noteLyric').oninput=e=>{
 if(selected===null)return;
 const value=e.target.value.trim();
 if(!value)delete lyrics[selected];
 else if(value==='~')lyrics[selected]={text:'',extend:true};
 else{
   const continues=/[-‐‑]$/.test(value);
   const sequence=score().notes,i=sequence.findIndex(n=>n.id===selected);
   const before=lyrics[sequence[i-1]?.id];
   const began=before&&['begin','middle'].includes(before.syllabic);
   lyrics[selected]={text:continues?value.slice(0,-1):value,syllabic:continues?(began?'middle':'begin'):(began?'end':'single')};
 }
 draw();
};
let refreshTimer;
window.addEventListener('resize',()=>{clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>{if(notes.length)draw();},120);});
window.addEventListener('pagehide',stopNotes);
window.addEventListener('beforeprint',()=>{if(notes.length)draw();});
