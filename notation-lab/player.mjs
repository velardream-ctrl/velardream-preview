import {scoreMeasures} from './core.mjs';

export function playbackPlan(score){
 const unit=score.units || 60/score.bpm/score.grid;
 return {
  duration:(score.notes.at(-1)?.end??0)*unit,
  notes:score.notes.map(n=>({pitch:n.pitch,start:n.start*unit,end:n.end*unit})),
  events:scoreMeasures(score).flat().map(e=>({unit:e.start,start:e.start*unit,end:(e.start+e.duration)*unit,pitch:e.pitch}))
 };
}
export function eventAt(events,time){
 let a=0,b=events.length;
 while(a<b){const m=(a+b)>>1;if(events[m].start<=time)a=m+1;else b=m;}
 const item=events[a-1];
 return item&&time<item.end?a-1:-1;
}

export function mountPlayer({root,play,seek,time,follow,fromNote,Audio,getScore,getSelection,beforeStart,onError}){
 let ctx=null,run=null,token=0,position=0,stored=null,current=null,seenSVG=null,lastDisplay='', pending=false;
 const voices=new Set();let timer=0,frame=0;
 const plan=()=>stored??=playbackPlan(getScore());
 function format(seconds){const s=Math.floor(Math.max(0,seconds));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
 function clearMark(){
  if(current)current.classList.remove('playing');
  if(seenSVG){seenSVG.querySelector('.play-cursor')?.setAttribute('visibility','hidden');seenSVG.removeAttribute('data-playing');}
  current=null;seenSVG=null;
 }
 function draw(at,scroll,active=true) {
  const p=plan();
  seek.value=String(at);
  const label=format(at)+' / '+format(p.duration);
  if(lastDisplay!==label){time.textContent=label;lastDisplay=label;}
  if(!active)return;
  const i=eventAt(p.events,at),e=p.events[i];
  const anchor=e&&root.querySelector('[data-play-unit="'+e.unit+'"]');
  if(!anchor){clearMark();return;}
  const svg=anchor.ownerSVGElement;
  const changedSystem=svg!==seenSVG;
  if(changedSystem){
   if(seenSVG){seenSVG.querySelector('.play-cursor')?.setAttribute('visibility','hidden');seenSVG.removeAttribute('data-playing');}
   seenSVG=svg;svg.setAttribute('data-playing','yes');
   if(scroll&&follow.checked)svg.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  }
  if(anchor!==current){
   current?.classList.remove('playing');current=anchor;
   if(e.pitch!==null)current.classList.add('playing');
  }
  const cursor=svg.querySelector('.play-cursor'), more=p.events[i+1];
  const next=more&&root.querySelector('[data-play-unit="'+more.unit+'"]');
  const start=Number(anchor.dataset.playX);
  const end=next?.ownerSVGElement===svg?Number(next.dataset.playX):start+12;
  const fraction=Math.max(0,Math.min(1,(at-e.start)/(e.end-e.start)));
  const x=start+(end-start)*fraction;
  cursor.setAttribute('x1',x);cursor.setAttribute('x2',x);
  cursor.setAttribute('visibility','visible');
 }
 function refreshButtons(){
  const p=plan();seek.max=String(Math.max(.01,p.duration));seek.disabled=!p.duration;
  play.disabled=!p.duration||!Audio;
  fromNote.disabled=!p.duration||!Audio||getSelection()===null;
  play.textContent=run?'Пауза':pending?'Запуск…':'Проиграть ноты';
 }
 function elapsed(){return run?Math.min(plan().duration,Math.max(position,ctx.currentTime-run.origin)):position;}
 function clearRun(){
  token++;pending=false;
  clearInterval(timer);cancelAnimationFrame(frame);timer=frame=0;
  if(ctx)for(const voice of voices){
    try{voice.gain.gain.cancelScheduledValues(ctx.currentTime);voice.gain.gain.setValueAtTime(0,ctx.currentTime);voice.osc.stop();}catch(_){}
  }
  voices.clear();run=null;
 }
 function pause({reset=false,hide=false}={}){
  position=reset?0:elapsed();clearRun();refreshButtons();
  if(hide||reset){clearMark();draw(position,false,false);}
  else draw(position,false);
 }
 function invalidate(){
  pause({reset:true});stored=null;lastDisplay='';
  refreshButtons();draw(0,false,false);
 }
 function schedule(runId){
  if(run?.id!==runId)return;
  const list=plan().notes;
  const p=elapsed(), limit=p+.45;
  while(run.next<list.length&&list[run.next].start<limit){
   const note=list[run.next++], until=run.origin+note.end;
   if(until<=ctx.currentTime+.008)continue;
   const at=Math.max(ctx.currentTime+.008,run.origin+note.start),duration=until-at;
   if(duration<=.008)continue;
   const osc=ctx.createOscillator(),gain=ctx.createGain(), voice={osc,gain};
   osc.type='triangle';osc.frequency.value=440*2**((note.pitch-69)/12);
   osc.connect(gain);gain.connect(ctx.destination);
   const ramp=Math.min(.025,duration/3);
   gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.14,at+ramp);
   gain.gain.setValueAtTime(.14,until-ramp);gain.gain.linearRampToValueAtTime(0,until);
   voices.add(voice);osc.onended=()=>{voices.delete(voice);osc.disconnect();gain.disconnect();};
   osc.start(at);osc.stop(until+.01);
  }
 }
 function tick(id){
  if(run?.id!==id)return;
  const t=elapsed();
  if(t>=plan().duration){position=t;clearRun();clearMark();refreshButtons();draw(t,false,false);return;}
  draw(t,true);frame=requestAnimationFrame(()=>tick(id));
 }
 async function start(at=position){
  const p=plan();if(!Audio||!p.duration)return;
  clearRun(); const id=token;
  position=(at>=p.duration)?0:Math.max(0,at);
  pending=true;refreshButtons();
  beforeStart();
  try{
   if(!ctx||ctx.state==='closed')ctx=new Audio();
   await ctx.resume();
   if(id!==token)return;
   pending=false;
   const next=p.notes.findIndex(n=>n.end>position);
   run={id,origin:ctx.currentTime+.055-position,next:next<0?p.notes.length:next};
   refreshButtons();schedule(id);
   timer=setInterval(()=>schedule(id),65);tick(id);
  }catch(_){if(id===token){pause({hide:true});onError();}}
 }
 function move(at){
  if(run||pending)start(at);
  else{position=Math.max(0,Math.min(at,plan().duration));draw(position,false);}
 }
 play.onclick=()=>{if(run||pending)pause();else start();};
 seek.oninput=()=>move(Number(seek.value));
 fromNote.onclick=()=>{const n=getScore().notes.find(x=>x.id===getSelection());if(n)start(n.start*(getScore().units||0));};
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&(run||pending))pause();});
 window.addEventListener('pagehide',()=>{pause({hide:true});ctx?.close().catch(()=>{});});
 return {invalidate,pause,refresh:()=>{refreshButtons();if(run)draw(elapsed(),false);}};
}
