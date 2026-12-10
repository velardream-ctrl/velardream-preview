import {scoreMeasures,nameOf} from './core.mjs';
const NS='http://www.w3.org/2000/svg';
const C=48,G=8, LEFT=18,LABEL=158,WIDE=860;
const symbol=(p)=>[0,0,1,1,2,3,3,4,4,5,5,6][p%12]+7*(Math.floor(p/12)-1);
const node=(tag,attrs={},text='')=>{
 const n=document.createElementNS(NS,tag);
 Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));
 if(text)n.textContent=text;
 return n;
};
const line=(parent,x1,y1,x2,y2,cls)=>parent.append(node('line',{x1,y1,x2,y2,class:cls||'ink'}));
const path=(parent,d,cls)=>parent.append(node('path',{d,class:cls||'ink no-fill'}));
const text=(parent,x,y,t,cls)=>parent.append(node('text',{x,y,class:cls},t));
const showWord=l=>l?.text ? l.text+(['begin','middle'].includes(l.syllabic)?'‐':''):'';
function clef(svg,key){
 const x=45;
 if(key==='F'){
  path(svg,'M 39 85 C 58 76 63 48 48 48 C 38 48 37 59 43 62 C 49 64 51 56 46 54','clef-drawing');
  for(const y of [51,59])svg.append(node('circle',{cx:59,cy:y,r:1.55,class:'dot'}));
 } else{
  path(svg,'M 45 104 C 58 108 57 98 54 89 L 43 50 C 40 27 57 26 52 43 C 50 53 24 68 36 81 C 43 89 59 85 60 77 C 61 67 49 65 44 73 C 40 79 48 84 54 81','clef-drawing');
 }
}
function drawRest(g,x,event){
 if(event.type==='whole'||event.type==='half'){g.append(node('rect',{x:x-6,y:event.type==='whole'?64:68,width:12,height:4,class:'dot'}));if(event.dot)g.append(node('circle',{cx:x+10,cy:67,r:1.6,class:'dot'}));return;}
 if(event.type==='quarter'){path(g,'M '+(x-3)+' 54 l 7 11 -7 5 7 8 c -8 -4 -10 3 -2 8','rest-shape');if(event.dot)g.append(node('circle',{cx:x+10,cy:67,r:1.6,class:'dot'}));return;}
 path(g,'M '+(x+3)+' 59 l -6 22 M '+(x+2)+' 63 q -6 7 -10 -1'+(event.type==='16th'?' M '+x+' 72 q -6 7 -10 -1':''),'rest-shape');
 for(const y of event.type==='16th'?[61,70]:[61])g.append(node('circle',{cx:x-7,cy:y,r:2.6,class:'dot'}));
 if(event.dot)g.append(node('circle',{cx:x+10,cy:67,r:1.6,class:'dot'}));
}
function width(event,lyrics){
 const word=event.tieStop||event.pitch===null?'':showWord(lyrics[event.id]);
 return word ? Math.max(43,Array.from(word).length*8+23) : 33;
}
export function renderStaff(root,score,lyrics,selected,choose){
 const measures=scoreMeasures(score), narrow=root.clientWidth<610, max=narrow?590:WIDE;
 root.replaceChildren();
 let row=[], weight=0;
 function add(){
  if(!row.length)return;
  // Reflow on narrow screens while reserving enough room for every syllable.
  const real=Math.max(narrow?410:630,114+weight), baseline=symbol(score.clef==='F'?43:64);
  const position=p=>C+4*G-(symbol(p)-baseline)*4;
  const ys=row.flatMap(m=>m.events.filter(e=>e.pitch!==null).map(e=>position(e.pitch)));
  const y0=Math.min(0,...ys.map(y=>y-33)), lyricY=Math.max(LABEL,...ys.map(y=>y+42)), height=lyricY+23-y0;
  const svg=node('svg',{viewBox:'0 '+y0+' '+real+' '+height, 'width':real,'height':height, role:'group','aria-label':'Такты '+row[0].number+'–'+row.at(-1).number,class:'staff-system'});
  const slots=[],tail=real-LEFT; let xs=104, total=row.reduce((n,m)=>n+m.weight,0);
  for(let k=0;k<5;k++)line(svg,LEFT,C+k*G,tail,C+k*G);
  svg.append(node('line',{x1:0,x2:0,y1:C-16,y2:lyricY+6,class:'play-cursor',visibility:'hidden'}));
  clef(svg,score.clef);text(svg,73,62,score.beats,'time-sign');text(svg,73,78,'4','time-sign');
  if(row[0].number===1)text(svg,103,23,'♩ = '+score.bpm,'tempo-label');
  for(const m of row){
    const mw=(tail-104)*m.weight/total;
    text(svg,xs+3,39,m.number,'bar-label');
    let x=xs+7;
    const sum=m.events.reduce((n,e)=>n+width(e,lyrics),0);
    for(const ev of m.events){
      const w=(mw-14)*width(ev,lyrics)/sum;
      slots.push({ev,x:x+w/2});x+=w;
    }
    xs+=mw;line(svg,xs,C,xs,C+4*G);
  }
  if(row.at(-1).number===measures.length)line(svg,tail-4,C,tail-4,C+4*G);
  for(const [j,{ev,x}] of slots.entries()){
    if(ev.pitch===null){const r=node('g',{'data-play-unit':ev.start,'data-play-x':x});drawRest(r,x,ev);svg.append(r);continue;}
    const drawnY=position(ev.pitch);
    const stemUp=drawnY>=64;
    const g=node('g',{class:'staff-note'+(selected===ev.id?' current':''),role:'button',tabindex:'0','aria-label':'Нота '+nameOf(ev.pitch)+', № '+(ev.id+1),'data-note':ev.id,'data-play-unit':ev.start,'data-play-x':x});
    const select=()=>choose(ev.id);
    g.addEventListener('click',select);
    g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select();}});
    g.append(node('rect',{x:x-13,y:drawnY-20,width:26,height:43,rx:5,class:'hit'}));
    if(drawnY>=C+4*G+8)for(let l=C+4*G+8;l<=drawnY;l+=8)line(g,x-9,l,x+9,l);
    if(drawnY<=C-8)for(let l=C-8;l>=drawnY;l-=8)line(g,x-9,l,x+9,l);
    if(ev.accidental)text(g,x-21,drawnY+4,ev.accidental==='sharp'?'♯':'♮','accidental');
    const hollow=ev.type==='whole'||ev.type==='half';
    g.append(node('ellipse',{cx:x,cy:drawnY,rx:ev.type==='whole'?7:5.7,ry:4,transform:'rotate(-19 '+x+' '+drawnY+')',class:hollow?'open-note':'dot'}));
    if(ev.type!=='whole'){
      const xx=x+(stemUp?5:-5), yy=drawnY+(stemUp?-26:26);
      line(g,xx,drawnY,xx,yy,'stem');
      const flags=ev.type==='eighth'?1:ev.type==='16th'?2:0;
      for(let f=0;f<flags;f++){
        const s=stemUp?1:-1, dy=yy+s*f*6;
        path(g,'M '+xx+' '+dy+' q 1 '+(s*6)+' 8 '+(s*8)+' q 5 '+(s*4)+' 1 '+(s*11),'flag');
      }
    }
    if(ev.dot)g.append(node('circle',{cx:x+11,cy:drawnY,r:1.6,class:'dot'}));
    if(ev.tieStart){const right=slots[j+1]?.x??tail-3,d=Math.max(12,right-x);path(g,'M '+(x+4)+' '+(drawnY+7)+' q '+(d/2-4)+' 12 '+(d-8)+' 0','tie');}
    if(ev.tieStop&&j===0)path(g,'M '+(x-21)+' '+(drawnY+7)+' q 8 8 17 0','tie');
    const l=lyrics[ev.id], word=ev.tieStop?'':showWord(l);
    if(word)text(g,x,lyricY,word,'syllable');
    if(l&&(l.extend||ev.tieStop&&l.text))line(g,x-7,lyricY-2,x+10,lyricY-2,'lyric-extend');
    svg.append(g);
  }
  root.append(svg);row=[];weight=0;
 }
 for(const [i,events] of measures.entries()){
  const w=events.reduce((a,e)=>a+width(e,lyrics),0)+27;
  if(row.length&&(weight+w>max-116||row.length>=(narrow?2:4)))add();
  row.push({number:i+1,events,weight:w});weight+=w;
 }
 add();
}
