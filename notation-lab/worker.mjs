import {transcribe} from './core.mjs';
self.onmessage=({data})=>{
 try{
  const notes=transcribe(new Float32Array(data.samples),data.rate,value=>self.postMessage({kind:'progress',value}));
  self.postMessage({kind:'done',notes});
 }catch(e){self.postMessage({kind:'error',message:e.message});}
};
