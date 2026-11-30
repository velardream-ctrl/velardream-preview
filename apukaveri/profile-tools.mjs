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
export function openAvatarViewer(pixels,name,locale,trigger){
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
}
export function avatarPreviewButton(button,getPixels,getName,getLocale){
 button.type="button";button.classList.add("avatar-preview-trigger");
 const sync=()=>{const w=avatarWords[getLocale()]||avatarWords.fi;button.setAttribute("aria-label",w.view+(getName()?" · "+getName():""));button.disabled=!hasAvatar(getPixels());};
 button.addEventListener("click",e=>{e.stopPropagation();openAvatarViewer(getPixels(),getName(),getLocale(),button);});sync();return sync;
}
