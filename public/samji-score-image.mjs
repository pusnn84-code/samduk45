export const SAMJI_SCORE_IMAGE_LIMIT=500000;
const supported=/^data:image\/(?:png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/)[A-Za-z0-9+/=]+$/;

/** Keep crisp PNG when it fits; compress a larger score before reducing its size. */
export function encodeSamjiScore(canvas,{limit=SAMJI_SCORE_IMAGE_LIMIT,createCanvas=()=>document.createElement('canvas')}={}){
 let target;
 const fits=value=>typeof value==='string'&&value.length<=limit&&supported.test(value);
 try{
  const original=canvas.toDataURL('image/png');if(fits(original))return original;
  target=createCanvas();
  let width=canvas.width,height=canvas.height;
  for(let attempt=0;attempt<6&&width>0&&height>0;attempt++){
   target.width=width;target.height=height;
   const context=target.getContext('2d');if(!context)return undefined;
   context.fillStyle='#fff';context.fillRect(0,0,width,height);
   context.drawImage(canvas,0,0,width,height);
   for(const quality of [.92,.84,.74]){
    const image=target.toDataURL('image/jpeg',quality);if(fits(image))return image;
   }
   const png=target.toDataURL('image/png');if(fits(png))return png;
   width=Math.floor(width*.8);height=Math.floor(height*.8);
  }
 }catch{/* Keep extracted text available even if this browser cannot encode the score. */}
 finally{if(target)target.width=target.height=0;}
 return undefined;
}
