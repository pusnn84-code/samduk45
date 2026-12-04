import type {Card,Theme} from "../../src/features/year-word/policy";
import {wordRecipient} from "../../src/features/year-word/recipient";
import {wordCardArt} from "./word-card-art";
const sans='system-ui, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const serif='"Word Card Batang", "Batang", serif';
let fontReady:Promise<void>|undefined;
function loadFont(){
 if(!fontReady)fontReady=(async()=>{const font=new FontFace("Word Card Batang",'url("/fonts/gyeonggi-batang-regular-korean-v1.woff2")');document.fonts.add(await font.load());await document.fonts.ready;})().catch(e=>{fontReady=undefined;throw e;});
 return fontReady;
}
function loadImage(src:string){return new Promise<HTMLImageElement>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error("IMAGE_ASSET_FAILED"));image.src=src;});}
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
/** Keep words together and rebalance a short last line instead of leaving an orphan. */
export function wrapCardWord(text:string,width:number,measure:(text:string)=>number):string[]{
 const result:string[]=[];
 for(const paragraph of text.replace(/\r/g,"").split("\n")){
  if(!paragraph.includes(" ")){result.push(...wrapWord(paragraph,width,measure));continue;}
  const wrapped:string[]=[];let line="";
  for(const token of paragraph.split(" ")){
   const next=line?line+" "+token:token;
   if(line&&measure(next)>width){wrapped.push(...wrapWord(line,width,measure));line=token;}else line=next;
  }
  wrapped.push(...wrapWord(line,width,measure));
  if(wrapped.length>1&&measure(wrapped.at(-1)!)<width*.4){
   const tail=wrapped.slice(-2).join(" "),tokens=tail.split(" ");let best:string[]|undefined,cost=Infinity;
   for(let i=1;i<tokens.length;i++){
    const left=tokens.slice(0,i).join(" "),right=tokens.slice(i).join(" "),a=measure(left),b=measure(right);
    if(a>width||b>width)continue;
    const score=Math.abs(a-b)-(/[라다요]$/.test(left)&&Math.min(a,b)>Math.max(a,b)*.5?width*.25:0);
    if(score<cost){cost=score;best=[left,right];}
   }
   if(best)wrapped.splice(-2,2,...best);
  }
  result.push(...wrapped);
 }
 return result;
}
// Logical card width is 800. The exact same PNG is shown, saved and shared.
export async function wordCardImage(card:Card,theme?:Theme):Promise<File>{
 const artPath=wordCardArt(card);
 const [art,logo]=await Promise.all([loadImage(artPath),loadImage("/year-word-art/samduk-church-proportional.svg"),loadFont()]);
 const canvas=document.createElement("canvas");canvas.width=1080;
 const c=canvas.getContext("2d");if(!c)throw Error("CANVAS_UNAVAILABLE");
 const lines=(text:string,size:number,family=sans,width=680)=>{c.font=`${size}px ${family}`;return wrapWord(text,width,s=>c.measureText(s).width);};
 const title=theme?lines(theme.theme,50,sans,650):[],english=theme?.english?lines(theme.english,25,sans,650):[];
 const common:string[]=[];
 if(theme){c.font=`26px ${sans}`;const width=theme.word.length>150?680:300;
  for(const paragraph of theme.word.replace(/\r/g,"").split("\n")){
   let line="";for(const token of paragraph.split(" ")){const next=line?line+" "+token:token;if(line&&c.measureText(next).width>width){common.push(...wrapWord(line,width,s=>c.measureText(s).width));line=token;}else line=next;}
   common.push(...wrapWord(line,width,s=>c.measureText(s).width));
  }
 }
 const commonRef=theme?lines(theme.reference,23):[];
 const recipient=wordRecipient(card);
 let nameSize=29;c.font=`${nameSize}px ${serif}`;
 while(c.measureText(recipient).width>210&&nameSize>22){nameSize--;c.font=`${nameSize}px ${serif}`;}
 const names=lines(recipient,nameSize,serif,210),nameWidth=Math.max(72,...names.map(s=>c.measureText(s).width))+48;
 let size=43,word:string[]=[],wordHeight=65,height=0,captionY=0,artY=0;
 const inlineTitle=title.length===1&&english.length<=1&&(()=>{c.font=`700 50px ${sans}`;const a=c.measureText(title[0]).width;c.font=`25px ${sans}`;return a+(english.length?12+c.measureText(english[0]).width:0)<=680;})();
 const headingHeight=theme?Math.max(0,(title.length-1)*64)+(inlineTitle?0:english.length*34)+Math.max(0,(common.length-2)*39)+Math.max(0,(commonRef.length-1)*34):0;
 const references=lines(card.reference,24);
 for(;;){
  c.font=`${size}px ${serif}`;word=wrapCardWord(card.word,680,s=>c.measureText(s).width);wordHeight=Math.round(size*1.5);
  artY=(theme?332:40)+headingHeight;
  captionY=artY+477;
  height=Math.max(1148,captionY+(names.length-1)*40+76+word.length*wordHeight+references.length*38+130);
  if(height*1.35<=13500)break;
  if(size<=28){word=lines(card.word.replace(/\s+/g," "),size,serif);height=captionY+(names.length-1)*40+76+word.length*wordHeight+references.length*38+130;break;}
  size-=2;
 }
 canvas.height=Math.ceil(height*1.35);c.scale(1.35,1.35);
 c.fillStyle="#fffefa";c.fillRect(0,0,800,height);c.textAlign="center";
 const draw=(text:string,x:number,y:number,fontSize:number,color:string,family=sans,bold=false)=>{
  c.font=`${bold&&family!==serif?"700 ":""}${fontSize}px ${family}`;c.fillStyle=color;
  if(bold&&family===serif){c.strokeStyle=color;c.lineWidth=fontSize>=36?1.65:.7;c.lineJoin="round";c.strokeText(text,x,y);}
  c.fillText(text,x,y);
 };
 if(theme){
  draw(`${card.year}년 목회표어`,400,94,22,"#87969b");
  if(inlineTitle){
   c.font=`700 50px ${sans}`;const tw=c.measureText(title[0]).width;c.font=`25px ${sans}`;const ew=english.length?c.measureText(english[0]).width:0;
   const start=(800-tw-(ew?ew+12:0))/2;c.textAlign="left";
   draw(title[0],start,163,50,"#315f6b",sans,true);if(ew)draw(english[0],start+tw+12,160,25,"#839397");c.textAlign="center";
  }else{
   title.forEach((s,i)=>draw(s,400,163+i*64,50,"#315f6b",sans,true));
   english.forEach((s,i)=>draw(s,400,163+(title.length-1)*64+37+i*34,25,"#839397"));
  }
  const extra=Math.max(0,(title.length-1)*64)+(inlineTitle?0:english.length*34);
  common.forEach((s,i)=>draw(s,400,225+extra+i*39,26,"#71878d"));
  const refY=306+extra+Math.max(0,(common.length-2)*39);
  commonRef.forEach((s,i)=>draw(s,400,refY+i*34,23,"#8d9c9e"));
  c.strokeStyle="#dce4e0";c.lineWidth=1.5;c.beginPath();c.moveTo(330,346+headingHeight);c.lineTo(470,346+headingHeight);c.stroke();
 }
 const artSize=artPath.endsWith("/31.webp")?430:500;
 c.drawImage(art,(800-artSize)/2,artY+(500-artSize)/2,artSize,artSize);
 // Side phrases sit outside the name's underline, with one character of breathing room.
 const cx=365,baseline=captionY+(names.length-1)*40,lineY=baseline+15;
 names.forEach((s,i)=>draw(s,cx,captionY+i*40,nameSize,"#65776b",serif,true));
 c.strokeStyle="#8b948e";c.lineWidth=1;c.beginPath();c.moveTo(cx-nameWidth/2,lineY);c.lineTo(cx+nameWidth/2,lineY);c.stroke();
 c.textAlign="right";draw(`${card.year}년`,cx-nameWidth/2-15,baseline,23,"#8b948e",serif,true);
 c.textAlign="left";draw("에게 주신 말씀",cx+nameWidth/2+15,baseline,23,"#8b948e",serif,true);c.textAlign="center";
 const wordY=baseline+76;
 word.forEach((s,i)=>draw(s,400,wordY+i*wordHeight,size,"#43564c",serif,true));
 const refY=wordY+(word.length-1)*wordHeight+61;
 references.forEach((s,i)=>draw(s,400,refY+i*38,24,"#929c94"));
 const logoScale=Math.min(160/logo.naturalWidth,56/logo.naturalHeight);
 const logoWidth=logo.naturalWidth*logoScale,logoHeight=logo.naturalHeight*logoScale;
 c.drawImage(logo,(800-logoWidth)/2,height-88,logoWidth,logoHeight);
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error("IMAGE_FAILED")),"image/png"));
 canvas.width=1;canvas.height=1;
 const name=recipient.replace(/[\\/:*?"<>|\u0000-\u001f]/g,"").slice(0,50)||"말씀";
 return new File([blob],`올해의말씀_${card.year}_${name}.png`,{type:"image/png"});
}
export function downloadWordImage(file:File){
 const url=URL.createObjectURL(file),a=document.createElement("a");a.href=url;a.download=file.name;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
