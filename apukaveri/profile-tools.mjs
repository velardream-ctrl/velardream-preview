// Store only a normalized thumbnail. Source files and their metadata stay on the device.
export async function uploadThumbnail(file) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file?.type) ||
    file.size > 5 * 1024 * 1024
  )
    throw Error("PNG / JPEG / WebP · 5 MB");
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 48;
    const ctx = canvas.getContext("2d"),
      side = Math.min(bitmap.width, bitmap.height);
    ctx.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      48,
      48,
    );
    return btoa(String.fromCharCode(...ctx.getImageData(0, 0, 48, 48).data));
  } finally {
    bitmap.close();
  }
}
// Decode locally; never send the source file or its metadata.
export async function uploadAvatarPhoto(file){
 if(!["image/png","image/jpeg","image/webp"].includes(file?.type)||file.size>50*1024*1024)throw Error("PNG / JPEG / WebP · 50 MB");
 const bitmap=await createImageBitmap(file);
 try{
  if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>100_000_000)throw Error("Image resolution too large");
  const thumb=document.createElement("canvas");thumb.width=thumb.height=48;
  const ctx=thumb.getContext("2d"),side=Math.min(bitmap.width,bitmap.height);
  ctx.drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,48,48);
  const pixels=btoa(String.fromCharCode(...ctx.getImageData(0,0,48,48).data));
  const canvas=document.createElement("canvas");
  for(let limit=768;limit>=384;limit-=128){
   const ratio=Math.min(1,limit/Math.max(bitmap.width,bitmap.height));
   canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
   const c=canvas.getContext("2d");c.fillStyle="#fff";c.fillRect(0,0,canvas.width,canvas.height);c.drawImage(bitmap,0,0,canvas.width,canvas.height);
   for(const quality of [.9,.85,.8,.75,.7]){
    const encoded=canvas.toDataURL("image/jpeg",quality),jpeg=encoded.slice("data:image/jpeg;base64,".length);
    if(encoded.startsWith("data:image/jpeg;base64,")&&jpeg.length<=200*1024*4/3)return {pixels,jpeg};
   }
  }
  throw Error("Image compression failed");
 }finally{bitmap.close();}
}
export function displayThumbnail(canvas, pixels) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 48, 48);
  if (pixels)
    ctx.putImageData(
      new ImageData(
        Uint8ClampedArray.from(atob(pixels), (c) => c.charCodeAt(0)),
        48,
        48,
      ),
      0,
      0,
    );
}

const avatarWords={ru:{view:"Посмотреть фотографию",close:"Закрыть"},fi:{view:"Näytä profiilikuva",close:"Sulje"},en:{view:"View profile photo",close:"Close"}};
export function hasAvatar(pixels){return typeof pixels==="string"&&/^[A-Za-z0-9+/]{12288}$/.test(pixels);}
export function openAvatarViewer(pixels,name,locale,trigger,loadPhoto){
 if(!hasAvatar(pixels))return;
 const existing=document.querySelector(".avatar-viewer");if(existing)return;
 const w=avatarWords[locale]||avatarWords.fi,dialog=document.createElement("dialog"),panel=document.createElement("div"),title=document.createElement("h2"),close=document.createElement("button"),canvas=document.createElement("canvas");
 dialog.className="avatar-viewer";dialog.setAttribute("aria-label",w.view+(name?" · "+name:""));panel.className="avatar-viewer-panel";title.textContent=name||w.view;close.type="button";close.className="avatar-viewer-close";close.textContent="×";close.setAttribute("aria-label",w.close);canvas.width=canvas.height=48;canvas.setAttribute("role","img");canvas.setAttribute("aria-label",name||w.view);displayThumbnail(canvas,pixels);
 const remove=()=>{dialog.remove();if(trigger?.isConnected)trigger.focus({preventScroll:true});};
 const dismiss=()=>{if(typeof dialog.close==="function"&&dialog.open)dialog.close();else remove();};
 close.addEventListener("click",dismiss);dialog.addEventListener("close",remove,{once:true});dialog.addEventListener("click",e=>{if(e.target===dialog)dismiss();});dialog.addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();dismiss();}});
 panel.append(title,close,canvas);dialog.append(panel);document.body.append(dialog);
 if(typeof dialog.showModal==="function")dialog.showModal();else{dialog.setAttribute("open","");dialog.setAttribute("role","dialog");dialog.setAttribute("aria-modal","true");}
 close.focus({preventScroll:true});
 if(loadPhoto)Promise.resolve().then(loadPhoto).then(data=>{if(!dialog.isConnected||typeof data?.jpeg!=="string"||! /^[A-Za-z0-9+/]+={0,2}$/.test(data.jpeg))return;const img=document.createElement("img");img.alt=name||w.view;img.onload=()=>{if(dialog.isConnected)canvas.replaceWith(img);};img.src="data:image/jpeg;base64,"+data.jpeg;}).catch(()=>{});
}
export function avatarPreviewButton(button,getPixels,getName,getLocale,loadPhoto){
 button.type="button";button.classList.add("avatar-preview-trigger");
 const sync=()=>{const w=avatarWords[getLocale()]||avatarWords.fi;button.setAttribute("aria-label",w.view+(getName()?" · "+getName():""));button.disabled=!hasAvatar(getPixels());};
 button.addEventListener("click",e=>{e.stopPropagation();openAvatarViewer(getPixels(),getName(),getLocale(),button,loadPhoto);});sync();return sync;
}
