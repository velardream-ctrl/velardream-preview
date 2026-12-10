import test from 'node:test';
import assert from 'node:assert/strict';
import {demoWav,transcribe,quantize,toMidi,toMusicXml,parseLyricDraft,scoreMeasures} from './core.mjs';
function decode(buf) {
 const v=new DataView(buf), n=(buf.byteLength-44)/2;
 return Float32Array.from({length:n},(_,i)=>v.getInt16(44+i*2,true)/32768);
}
test('stitched WAV: all notes in order across contrasting fragments, with the original silence',()=>{
 const buf=demoWav(),notes=transcribe(decode(buf),16000);
 assert.deepEqual(notes.map(n=>n.pitch),[60,64,67,62,65]);
 assert.ok(notes[3].start-notes[2].end>.3);
 assert.ok(notes[0].start<.16&&notes[4].end>3.45);
});
test('silence returns no notes',()=>assert.deepEqual(transcribe(new Float32Array(8000),8000),[]));
test('quantization handles 3/4, two resolutions, trimming and a gap',()=>{
 const notes=[{pitch:60,start:.05,end:.2},{pitch:40,start:.41,end:.9},{pitch:42,start:1.55,end:1.9}];
 const s=quantize(notes,{bpm:120,offset:.4,grid:2,beats:3,clef:'F'});
 assert.deepEqual(s.notes,[{id:1,pitch:40,start:0,end:2},{id:2,pitch:42,start:5,end:6}]);
 assert.equal(s.clef,'F');
 assert.equal(s.beats,3);
 assert.equal(quantize(notes,{grid:4}).grid,4);
});
test('MIDI file has proper header, tempo, note events, and declared track length',()=>{
 const s=quantize(transcribe(decode(demoWav()),16000)),m=toMidi(s);
 assert.equal(Buffer.from(m.slice(0,4)).toString(),'MThd');
 assert.equal(Buffer.from(m.slice(14,18)).toString(),'MTrk');
 assert.equal(new DataView(m.buffer).getUint32(18),m.length-22);
 assert.equal(m.filter(b=>b===144).length,s.notes.length);
 assert.deepEqual([...m.slice(-4)],[0,255,47,0]);
});
test('MusicXML ties a long note across the barline and contains rests and escaped titles',()=>{
 const s={notes:[{pitch:61,start:12,end:20}],bpm:120,grid:4,beats:4,clef:'G'};
 const xml=toMusicXml(s,'A & <B>');
 assert.match(xml,/A &amp; &lt;B&gt;/);
 assert.equal((xml.match(/<measure number=/g)||[]).length,2);
 assert.match(xml,/<alter>1<\/alter>/);
 assert.match(xml,/<rest\/>/);
 assert.match(xml,/<tie type="start"\/>/);
 assert.match(xml,/<tie type="stop"\/>/);
 for(const measure of xml.split('</measure>').slice(0,2))assert.equal([...measure.matchAll(/<duration>(\d+)/g)].reduce((a,b)=>a+Number(b[1]),0),16);
});

test('known lyrics split into clear editable segments with a held syllable',()=>{
 const actual=parseLyricDraft('  Ти-хо ~ снег  ');
 assert.deepEqual(actual,[{text:'Ти',syllabic:'begin'},{text:'хо',syllabic:'end'},{text:'',extend:true},{text:'снег',syllabic:'single'}]);
});
test('MusicXML preserves syllables, escaping, and extension across notes',()=>{
 const s={notes:[{id:7,pitch:61,start:12,end:16},{id:8,pitch:60,start:16,end:20},{id:9,pitch:62,start:20,end:24}],bpm:120,grid:4,beats:4,clef:'G'};
 const xml=toMusicXml(s,'Песня',{7:{text:'Т&и',syllabic:'begin'},8:{extend:true},9:{text:'хо',syllabic:'end'}});
 assert.match(xml,/<syllabic>begin<\/syllabic><text>Т&amp;и<\/text><extend type="start"\/>/);
 assert.match(xml,/<extend type="stop"\/>/);
 assert.equal((xml.match(/<text>Т&amp;и<\/text>/g)||[]).length,1);
});
test('staff and MusicXML share measure events and track chromatic cancellations',()=>{
 const s={notes:[{id:0,pitch:61,start:0,end:4},{id:1,pitch:61,start:4,end:8},{id:2,pitch:60,start:8,end:16}],bpm:120,grid:4,beats:4,clef:'G'};
 const m=scoreMeasures(s);
 assert.deepEqual(m[0].map(n=>n.accidental),['sharp',undefined,'natural']);
 assert.equal(m[0].reduce((a,n)=>a+n.duration,0),16);
 assert.match(toMusicXml(s),/<accidental>natural<\/accidental>/);
});
test('transpose changes pitch in both exports without moving rhythm or lyric IDs',()=>{
 const input=[{pitch:60,start:.2,end:.6},{pitch:63,start:.65,end:1.1}];
 const normal=quantize(input,{bpm:110}), raised=quantize(input,{bpm:110,transpose:2});
 assert.deepEqual(raised.notes.map(({id,start,end})=>[id,start,end]),normal.notes.map(({id,start,end})=>[id,start,end]));
 assert.deepEqual(raised.notes.map(n=>n.pitch),[62,65]);
 assert.deepEqual(input.map(n=>n.pitch),[60,63]);
 assert.match(toMusicXml(raised,'Тест',{0:{text:'Ла'}}),/<step>D<\/step>.*?<text>Ла<\/text>/s);
 const bytes=toMidi(raised);assert.equal(bytes[bytes.indexOf(144)+1],62);
 assert.equal(quantize(input,{transpose:90}).notes[0].pitch,72);
});

test('playback uses the same offsets as the rendered staff, including ties and rests',async()=>{
 const {playbackPlan,eventAt}=await import('./player.mjs');
 const s=quantize([{pitch:60,start:.49,end:3},{pitch:64,start:3.55,end:4}],{bpm:120,transpose:2});
 const p=playbackPlan(s);
 assert.equal(p.notes[0].pitch,62);
 assert.equal(p.notes[0].start,.5);
 assert.equal(p.duration,4);
 assert.equal(p.events[eventAt(p.events,0)].pitch,null);
 assert.equal(p.events[eventAt(p.events,.5)].unit,4);
 assert.equal(p.events[eventAt(p.events,2)].pitch,62); // second bar, same held note
 assert.equal(p.events[eventAt(p.events,3.25)].pitch,null);
 assert.equal(p.events[eventAt(p.events,3.6)].pitch,66);
 assert.equal(eventAt(p.events,4),-1);
});
