import test from 'node:test';
import assert from 'node:assert/strict';
import {demoWav,transcribe,quantize,toMidi,toMusicXml} from './core.mjs';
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
 assert.deepEqual(s.notes,[{pitch:40,start:0,end:2},{pitch:42,start:5,end:6}]);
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
