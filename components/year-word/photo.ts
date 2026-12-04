// Resize locally before sending; large phone originals and EXIF never leave the device.
export async function preparePhoto(file:File):Promise<File> {
 if(file.size>25000000)throw Error("사진은 25MB 이하로 선택해 주세요.");
 const url=URL.createObjectURL(file);
 try{
  const image=new Image();image.src=url;await image.decode();
  if(image.naturalWidth*image.naturalHeight>60000000)throw Error();
  const ratio=Math.min(1,1800/Math.max(image.naturalWidth,image.naturalHeight));
  const canvas=document.createElement("canvas");canvas.width=Math.round(image.naturalWidth*ratio);canvas.height=Math.round(image.naturalHeight*ratio);
  const context=canvas.getContext("2d");if(!context)throw Error();
  context.fillStyle="#fff";context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/jpeg",0.88));
  if(!blob||blob.size>3500000)throw Error();return new File([blob],"word-card.jpg",{type:"image/jpeg"});
 }catch{throw Error("사진을 읽을 수 없습니다. JPG 또는 PNG 사진으로 다시 선택해 주세요.");}finally{URL.revokeObjectURL(url);}
}
