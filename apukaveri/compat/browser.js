// Included only in the single classic client. No authentication or media shims.
(function () {
 "use strict";
 function missing(target,key,impl){
  if(typeof target[key]!=="function")Object.defineProperty(target,key,{value:impl,configurable:true,writable:true});
 }
 missing(Object,"hasOwn",function(obj,key){return Object.prototype.hasOwnProperty.call(obj,key);});
 missing(Object,"fromEntries",function(entries){
  const result={};
  for(const [key,value] of entries)Object.defineProperty(result,key,{value,writable:true,enumerable:true,configurable:true});
  return result;
 });
 missing(Array.prototype,"at",function(index){
  const i=Math.trunc(Number(index)||0);
  return this[i<0?this.length+i:i];
 });
 missing(Array.prototype,"flatMap",function(map,receiver){
  const result=[];
  this.forEach((item,i,items)=>{
   const value=map.call(receiver,item,i,items);
   if(Array.isArray(value))value.forEach(entry=>result.push(entry));else result.push(value);
  });
  return result;
 });
 missing(Promise,"allSettled",function(values){
  return Promise.all(Array.from(values,value=>Promise.resolve(value).then(
   result=>({status:"fulfilled",value:result}),reason=>({status:"rejected",reason}))));
 });
 for(const type of [Element,DocumentFragment]){
  missing(type.prototype,"replaceChildren",function(...children){
   const fragment=document.createDocumentFragment();
   fragment.append(...children);
   while(this.firstChild)this.removeChild(this.firstChild);
   this.appendChild(fragment);
  });
 }
})();
