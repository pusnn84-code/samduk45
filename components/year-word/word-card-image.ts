import type {Card} from "../../src/features/year-word/policy";
import {wordRecipient} from "../../src/features/year-word/recipient";
const font='system-ui, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
export function wrapWord(text:string,maxWidth:number,measure:(text:string)=>number):string[]{
 const lines:string[]=[];
 for(const paragraph of text.replace(/\r/g,"").split("\n")){
  let line="";
  const letters=typeof Intl.Segmenter==="function"?Array.from(new Intl.Segmenter("ko",{granularity:"grapheme"}).segment(paragraph),s=>s.segment):Array.from(paragraph);
  for(const letter of letters){if(line&&measure(line+letter)>maxWidth){lines.push(line);line=letter;}else line+=letter;}
  lines.push(line);
 }
 return lines;
}
function rounded(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
 c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();
}
export async function wordCardImage(card:Card):Promise<File>{
 await document.fonts.ready;
 const canvas=document.createElement("canvas");canvas.width=1080;
 const c=canvas.getContext("2d");if(!c)throw Error("CANVAS_UNAVAILABLE");
 const recipient=wordRecipient(card),width=888;
 c.font="600 30px "+font;const names=wrapWord(recipient,690,s=>c.measureText(s).width);
 c.font="30px "+font;const references=wrapWord(card.reference,width,s=>c.measureText(s).width);
 const headerBottom=160+names.length*43;
 let size=48,lines:string[]=[],lineHeight=76,height=0,region=0;
 for(;;){
  c.font="500 "+size+"px "+font;lines=wrapWord(card.word,width,s=>c.measureText(s).width);lineHeight=Math.round(size*1.6);
  region=Math.max(470,lines.length*lineHeight+80);
  height=headerBottom+region+references.length*46+320;
  if(height<1240){region+=1240-height;height=1240;}
  if(height<=13500)break;
  if(size<=28){lines=wrapWord(card.word.replace(/\s+/g," "),width,s=>c.measureText(s).width);region=Math.max(470,lines.length*lineHeight+80);height=headerBottom+region+references.length*46+320;break;}
  size-=2;
 }
 canvas.height=height;
 c.fillStyle="#f4f6f5";c.fillRect(0,0,1080,height);
 rounded(c,20,20,1040,height-40,32);c.fillStyle="#fffdf6";c.fill();c.strokeStyle="#e7e4d9";c.lineWidth=2;c.stroke();
 c.font="600 30px "+font;
 const pillWidth=Math.min(740,Math.max(...names.map(s=>c.measureText(s).width))+40);
 rounded(c,80,70,pillWidth,names.length*43+20,26);c.fillStyle="#eaf4f8";c.fill();
 c.fillStyle="#147b91";names.forEach((s,i)=>c.fillText(s,100,111+i*43));
 c.textAlign="right";c.font="30px "+font;c.fillStyle="#899b9a";c.fillText(String(card.year),1000,112);
 c.strokeStyle="#e7e7dc";c.beginPath();c.moveTo(80,headerBottom);c.lineTo(1000,headerBottom);c.stroke();
 c.textAlign="center";c.font="500 "+size+"px "+font;c.fillStyle="#354f46";
 const start=headerBottom+(region-lines.length*lineHeight)/2+size;
 lines.forEach((s,i)=>c.fillText(s,540,start+i*lineHeight));
 const referenceY=headerBottom+region+70;
 c.strokeStyle="#d2d4be";c.beginPath();c.moveTo(504,referenceY-60);c.lineTo(576,referenceY-60);c.stroke();
 c.font="30px "+font;c.fillStyle="#788d83";references.forEach((s,i)=>c.fillText(s,540,referenceY+i*46));
 c.font="24px "+font;c.fillStyle="#9eaaa4";c.fillText("삼덕교회 · 삼덕사오",540,height-85);
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error("IMAGE_FAILED")),"image/png"));
 canvas.width=1;canvas.height=1;
 const name=recipient.replace(/[\\/:*?"<>|\u0000-\u001f]/g,"").slice(0,50)||"말씀";
 return new File([blob],`올해의말씀_${card.year}_${name}.png`,{type:"image/png"});
}
export function downloadWordImage(file:File){
 const url=URL.createObjectURL(file),a=document.createElement("a");a.href=url;a.download=file.name;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
