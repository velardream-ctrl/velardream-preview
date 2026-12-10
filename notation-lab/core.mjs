const RATE=8000, HOP=.0125, FRAME=.045;
export function reduceRate(samples,sourceRate){
  if(sourceRate===RATE) return samples;
  const stride=sourceRate/RATE, out=new Float32Array(Math.floor(samples.length/stride));
  for(let i=0;i<out.length;i++){
    const s=i*stride,e=(i+1)*stride;
    let sum=0;
    for(let k=Math.floor(s);k<e&&k<samples.length;k++)sum+=samples[k]*(Math.min(k+1,e)-Math.max(k,s));
    out[i]=sum/stride;
  }
  return out;
}
const minLag=Math.floor(RATE/1300),maxLag=Math.ceil(RATE/55),win=Math.floor(RATE*FRAME),half=Math.floor(win/2);
function pitch(x,center,diffs,gate) {
  const offset=center-half;
  let energy=0, mean=0;
  for(let i=0;i<win;i++){const a=x[offset+i]||0;energy+=a*a;mean+=a;}
  if(energy/win-(mean/win)**2<gate*gate)return null;
  let sum=0;diffs[0]=1;
  for(let lag=1;lag<=maxLag;lag++){
    let d=0;
    for(let j=0;j<win-maxLag;j++){const v=(x[offset+j]||0)-(x[offset+j+lag]||0);d+=v*v;}
    sum+=d;diffs[lag]=sum ? d*lag/sum : 1;
  }
  let best=-1;
  for(let i=minLag;i<maxLag-1;i++){
    if(diffs[i]<.17){
      while(i<maxLag-1&&diffs[i+1]<diffs[i])i++;
      best=i;break;
    }
  }
  if(best<0)return null;
  const l=diffs[best-1],m=diffs[best],r=diffs[best+1];
  const adjustment=(l+r-2*m)>0 ? (l-r)/(2*(l+r-2*m)) : 0;
  const midi=69+12*Math.log2(RATE/(best+adjustment)/440);
  return {midi, confidence:1-m};
}
export function transcribe(samples, sampleRate, onProgress=()=>{}){
  const x=reduceRate(samples,sampleRate);
  let peak=0;for(let i=0;i<x.length;i++)peak=Math.max(peak,Math.abs(x[i]));
  if(peak<1e-5)return [];
  const d=new Float64Array(maxLag+1), frames=[];
  const gate=Math.max(1e-5,peak*.018);
  for(let c=0;c<x.length;c+=RATE*HOP) {
    if(frames.length%300===0)onProgress(c/x.length);
    frames.push(pitch(x,c,d,gate));
  }
  const clean=frames.map((f,i)=>{
    if(!f)return null;
    const pool=frames.slice(Math.max(0,i-2),i+3).filter(Boolean).map(x=>x.midi).sort((a,b)=>a-b);
    return Math.max(0,Math.min(127,Math.round(pool[Math.floor(pool.length/2)])));
  });
  // Remove isolated frames, bridge brief dropouts only when pitch on both sides agrees.
  for(let i=1;i<clean.length-1;i++)if(clean[i-1]!==null&&clean[i-1]===clean[i+1])clean[i]=clean[i-1];
  const notes=[];
  for(let i=0;i<clean.length;){
    const value=clean[i];let end=i+1;
    while(end<clean.length&&clean[end]===value)end++;
    if(value!==null && (end-i)*HOP>=.075){
      const start=Math.max(0,(i-.5)*HOP),stop=Math.min(x.length/RATE,(end-.5)*HOP);
      notes.push({pitch:value,start,end:stop,confidence:frames.slice(i,end).reduce((a,b)=>a+(b?.confidence||0),0)/(end-i)});
    }
    i=end;
  }
  onProgress(1);return notes;
}
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function quantize(notes,{bpm=100,offset=0,grid=4,beats=4,clef='G',transpose=0}={}){
  bpm=clamp(Number(bpm)||100,30,260);offset=clamp(Number(offset)||0,0,120);grid=Number(grid)===2?2:4;beats=Number(beats)===3?3:4;
  transpose=clamp(Math.round(Number(transpose)||0),-12,12);
  const units=60/bpm/grid, result=[];let cursor=0;
  for(const [id,n] of notes.entries()){
    if(n.end<=offset)continue;
    const start=Math.max(cursor,Math.round((n.start-offset)/units)), end=Math.max(start+1,Math.round((n.end-offset)/units));
    result.push({id,pitch:clamp(n.pitch+transpose,0,127),start,end});cursor=end;
  }
  return {notes:result,bpm,grid,beats,clef:clef==='F'?'F':'G',needle:offset,units};
}
const xml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
const names=['C','C','D','D','E','F','F','G','G','A','A','B'];
const sharps=[0,1,0,1,0,0,1,0,1,0,1,0];
export const nameOf=p=>names[p%12]+(sharps[p%12]?'♯':'')+(Math.floor(p/12)-1);
// A common measure model keeps screen notation and MusicXML in sync.
export function scoreMeasures(score){
  const {notes,grid,beats}=score, span=grid*beats;
  let cursor=0;
  const measures=[[]], chunks=[[grid*4,'whole',false],[grid*3,'half',true],[grid*2,'half',false],[grid*1.5,'quarter',true],[grid,'quarter',false],[grid/2,'eighth',false],[grid/4,'16th',false]].filter(([v])=>Number.isInteger(v)&&v>0);
  function put(len,p=null,id=null){
    const origin=cursor;let left=len;
    while(left>0){
      const inBar=cursor%span, room=span-inBar, onBeat=inBar%grid===0;
      const bound=Math.min(left,room,onBeat?room:grid-inBar%grid);
      const [duration,type,dot]=chunks.find(([n])=>n<=bound);
      const slot=Math.floor(cursor/span); if(!measures[slot])measures[slot]=[];
      measures[slot].push({pitch:p,id,start:cursor,duration,type,dot,tieStop:p!==null&&cursor>origin,tieStart:p!==null&&left>duration});
      cursor+=duration;left-=duration;
    }
  }
  for(const [i,n] of notes.entries()){put(n.start-cursor);put(n.end-n.start,n.pitch,n.id??i);}
  if(cursor%span||!cursor)put(span-cursor%span);
  for(const bar of measures){
    const altered=new Map();
    for(const n of bar){
      if(n.pitch===null)continue;
      const p=n.pitch,key=names[p%12]+Math.floor(p/12),acc=Boolean(sharps[p%12]);
      if(!n.tieStop&&acc!==Boolean(altered.get(key)))n.accidental=acc?'sharp':'natural';
      altered.set(key,acc);
    }
  }
  return measures;
}

export function parseLyricDraft(value){
  const result=[];
  // A hyphen inside a word separates syllables. A standalone ~ continues the
  // preceding sung syllable. No alignment with the waveform is asserted here.
  for(const word of String(value).trim().split(/\s+/u)){
    if(!word)continue;
    if(word==='~'){result.push({text:'',extend:true});continue;}
    const bits=word.split(/[-‐‑]/u).filter(Boolean);
    bits.forEach((text,i)=>result.push({text,syllabic:bits.length===1?'single':i===0?'begin':i===bits.length-1?'end':'middle'}));
  }
  return result;
}

export function toMusicXml(score,title='Вокальная мелодия',lyrics={}){
  const {bpm,grid,beats,clef}=score, measures=scoreMeasures(score);
  function note(item,index,list) {
    const {pitch:p,duration,type,dot,tieStop:stop,tieStart:start,id}=item;
    let inner=p===null?'<rest/>': '<pitch><step>'+names[p%12]+'</step>'+ (sharps[p%12]?'<alter>1</alter>':'')+'<octave>'+(Math.floor(p/12)-1)+'</octave></pitch>';
    inner+='<duration>'+duration+'</duration>';
    if(stop)inner+='<tie type="stop"/>';if(start)inner+='<tie type="start"/>';
    inner+='<voice>1</voice><type>'+type+'</type>'+(dot?'<dot/>':'');
    if(item.accidental)inner+='<accidental>'+item.accidental+'</accidental>';
    if(stop||start)inner+='<notations>'+(stop?'<tied type="stop"/>':'')+(start?'<tied type="start"/>':'')+'</notations>';
    const word=p!==null?lyrics[id]:null;
    const next=list[index+1], nextContinues=next?.pitch!==null&&Boolean(lyrics[next?.id]?.extend)&&next.id!==id;
    if(word){
      if(!stop&&word.text){
        const part=['begin','middle','end'].includes(word.syllabic)?word.syllabic:'single';
        inner+='<lyric number="1"><syllabic>'+part+'</syllabic><text>'+xml(word.text)+'</text>'+(start||nextContinues?'<extend type="start"/>':'')+'</lyric>';
      }else if(word.extend||stop&&word.text)inner+='<lyric number="1"><extend type="'+(start||nextContinues?'continue':'stop')+'"/></lyric>';
    }
    return '<note>'+inner+'</note>';
  }
  const attrs='<attributes><divisions>'+grid+'</divisions><time><beats>'+beats+'</beats><beat-type>4</beat-type></time><clef><sign>'+clef+'</sign><line>'+(clef==='F'?4:2)+'</line></clef></attributes>';
  const tempo='<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>'+bpm+'</per-minute></metronome></direction-type><sound tempo="'+bpm+'"/></direction>';
  const flat=measures.flat();let at=0;
  return '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n'+
    '<score-partwise version="4.0"><work><work-title>'+xml(title)+'</work-title></work><part-list><score-part id="P1"><part-name>Голос</part-name></score-part></part-list><part id="P1">'+
    measures.map((m,i)=>'<measure number="'+(i+1)+'">'+(i===0?attrs+tempo:'')+m.map(n=>note(n,at++,flat)).join('')+'</measure>').join('\n')+'</part></score-partwise>\n';
}
export function toMidi(score){
  const ticks=480, tempo=Math.round(60000000/score.bpm), out=[0,255,81,3,tempo>>16,(tempo>>8)&255,tempo&255,0,255,88,4,score.beats,2,24,8];
  function vlq(v){const b=[v&127];while((v>>=7))b.unshift((v&127)|128);return b;}
  let cursor=0;
  for(const n of score.notes){
    const start=n.start*ticks/score.grid,end=n.end*ticks/score.grid;
    out.push(...vlq(start-cursor),144,n.pitch,84,...vlq(end-start),128,n.pitch,0);cursor=end;
  }
  out.push(0,255,47,0);
  const bytes=new Uint8Array(22+out.length);
  bytes.set([77,84,104,100,0,0,0,6,0,0,0,1,1,224,77,84,114,107]);new DataView(bytes.buffer).setUint32(18,out.length);bytes.set(out,22);return bytes;
}
export function demoWav(){
  const sr=16000, frames=sr*4, buf=new ArrayBuffer(44+2*frames),view=new DataView(buf);
  const str=(p,s)=>[...s].forEach((c,i)=>view.setUint8(p+i,c.charCodeAt(0)));
  const u=(p,v)=>view.setUint32(p,v,true),w=(p,v)=>view.setUint16(p,v,true);
  str(0,'RIFF');u(4,36+2*frames);str(8,'WAVE');str(12,'fmt ');u(16,16);w(20,1);w(22,1);u(24,sr);u(28,sr*2);w(32,2);w(34,16);str(36,'data');u(40,frames*2);
  const notes=[[.1,.65,60],[.65,1.2,64],[1.2,1.8,67],[2.25,2.85,62],[2.85,3.55,65]];
  for(let i=0;i<frames;i++){const t=i/sr,n=notes.find(x=>t>=x[0]&&t<x[1]);if(!n)continue;const dt=t-n[0],phase=2*Math.PI*440*2**((n[2]-69)/12)*dt;
    const env=Math.min(1,dt*90,(n[1]-t)*90);view.setInt16(44+2*i,env*(n[0]<2 ? .56:.3)*(Math.sin(phase)+.28*Math.sin(2*phase))*24500,true);
  }
  return buf;
}
