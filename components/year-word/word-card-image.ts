import type {Card,Theme} from "../../src/features/year-word/policy";
import {wordRecipient} from "../../src/features/year-word/recipient";
import {wordCardArt} from "./word-card-art";
import {watercolorWordCard} from "./watercolor-word-card";
import {wrapScriptureCard} from "./word-card-layout";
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
// Prefer complete phrases; keep explicit paragraph breaks and all scripture text.
function phraseBreakCost(left:string,right:string,width:number){
 const last=left.split(" ").at(-1)??"",first=right.split(" ")[0];
 const dependent=/^(?:것|것을|것이|것은|수|줄|바|때|분|자를|자가)(?:[,.!?]|$)/.test(first);
 const modifier=/(?:의|하신|주신|하시는|주시는|모든|어떤|같은|다른)$/.test(last);
 return dependent||modifier?width*2:0;
}
/** Keep words together and rebalance short or incomplete phrases. */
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
  for(let pair=0;pair<wrapped.length-1;pair++){
   if(!(pair===wrapped.length-2&&measure(wrapped[pair+1])<width*.4)&&!phraseBreakCost(wrapped[pair],wrapped[pair+1],width))continue;
   const tail=wrapped.slice(pair,pair+2).join(" "),tokens=tail.split(" ");let best:string[]|undefined,cost=Infinity;
   for(let i=1;i<tokens.length;i++){
    const left=tokens.slice(0,i).join(" "),right=tokens.slice(i).join(" "),a=measure(left),b=measure(right);
    if(a>width||b>width)continue;
    const score=phraseBreakCost(left,right,width)+Math.abs(a-b)-(/[라다요]$/.test(left)&&Math.min(a,b)>Math.max(a,b)*.5?width*.25:0);
    if(score<cost){cost=score;best=[left,right];}
   }
   if(best)wrapped.splice(pair,2,...best);
  }
  result.push(...wrapped);
 }
 return result;
}
// Both variants use the same personal-card typography; export adds the annual theme once.
export async function wordCardImage(card:Card,theme?:Theme):Promise<File>{
 if(card.year===2027){await loadFont();return watercolorWordCard(card,theme,wrapCardWord);}
 const artPath=wordCardArt(card);
 const [art,logo]=await Promise.all([loadImage(artPath),loadImage("/year-word-art/samduk-church-proportional.svg"),loadFont()]);
 const canvas=document.createElement("canvas");canvas.width=1080;
 const c=canvas.getContext("2d");if(!c)throw Error("CANVAS_UNAVAILABLE");
 const lines=(text:string,size:number,family=sans,width=680)=>{c.font=`${size}px ${family}`;return wrapCardWord(text,width,s=>c.measureText(s).width);};
 const title=theme?lines(theme.theme,50,sans,650):[],english=theme?.english?lines(theme.english,25,sans,650):[];
 const common=theme?wrapCardWord(theme.word,650,s=>{c.font=`28px ${sans}`;return c.measureText(s).width;}):[];
 const commonRef=theme?lines(theme.reference,23):[];
 const inlineTitle=title.length===1&&english.length<=1&&(()=>{c.font=`700 50px ${sans}`;const a=c.measureText(title[0]).width;c.font=`25px ${sans}`;return a+(english.length?12+c.measureText(english[0]).width:0)<=680;})();
 const titleExtra=Math.max(0,(title.length-1)*64)+(inlineTitle?0:english.length*34);
 const commonY=211+titleExtra,commonRefY=commonY+Math.max(0,common.length-1)*43+55;
 const commonHeight=theme?commonRefY+Math.max(0,commonRef.length-1)*34+34:0;
 const personalTop=theme?commonHeight+44:0,artY=personalTop+28,artSize=400;
 const recipient=wordRecipient(card);let nameSize=34;c.font=`${nameSize}px ${serif}`;
 while(c.measureText(recipient).width>210&&nameSize>22){nameSize--;c.font=`${nameSize}px ${serif}`;}
 const names=lines(recipient,nameSize,serif,210),nameWidth=Math.max(72,...names.map(s=>c.measureText(s).width))+48;
 const captionY=artY+artSize+45,baseline=captionY+(names.length-1)*43,lineY=baseline+18;
 const references=lines(card.reference,27);
 let size=60,word:string[]=[],wordHeight=84,height=0;
 for(;;){
  c.font=`${size}px ${serif}`;word=wrapScriptureCard(card.word,670,s=>c.measureText(s).width,wrapCardWord);wordHeight=Math.round(size*1.42);
  height=Math.max(personalTop+850,baseline+90+word.length*wordHeight+references.length*40+140);
  if(height*1.35<=13500||size<=28)break;size-=2;
 }
 canvas.height=Math.ceil(height*1.35);c.scale(1.35,1.35);c.fillStyle="#f7f8f6";c.fillRect(0,0,800,height);c.textAlign="center";
 const panel=(x:number,y:number,w:number,h:number,fill:string,border:string)=>{c.beginPath();c.roundRect(x,y,w,h,26);c.fillStyle=fill;c.fill();c.strokeStyle=border;c.lineWidth=1.5;c.stroke();};
 panel(16,personalTop+8,768,height-personalTop-24,"#fffefa","#ebe6d7");
 const draw=(text:string,x:number,y:number,fontSize:number,color:string,family=sans,bold=false)=>{
  c.font=`${bold&&family!==serif?"700 ":""}${fontSize}px ${family}`;c.fillStyle=color;
  if(bold&&family===serif){c.strokeStyle=color;c.lineWidth=fontSize>=36?1.8:.8;c.lineJoin="round";c.strokeText(text,x,y);}
  c.fillText(text,x,y);
 };
 if(theme){
  panel(16,16,768,commonHeight,"#edf6fa","#dce9ed");
  draw(`${card.year} 목회표어`,400,75,25,"#687d86");
  if(inlineTitle){
   c.font=`700 50px ${sans}`;const tw=c.measureText(title[0]).width;c.font=`25px ${sans}`;const ew=english.length?c.measureText(english[0]).width:0;
   const x=(800-tw-(ew?ew+12:0))/2;c.textAlign="left";draw(title[0],x,145,50,"#20343b",sans,true);if(ew)draw(english[0],x+tw+12,145,25,"#687d86");c.textAlign="center";
  }else{
   title.forEach((s,i)=>draw(s,400,145+i*64,50,"#20343b",sans,true));english.forEach((s,i)=>draw(s,400,145+(title.length-1)*64+37+i*34,25,"#687d86"));
  }
  common.forEach((s,i)=>draw(s,400,commonY+i*43,28,"#20343b"));
  commonRef.forEach((s,i)=>draw(s,400,commonRefY+i*34,23,"#687d86"));
 }
 c.drawImage(art,(800-artSize)/2,artY,artSize,artSize);
 const cx=365;names.forEach((s,i)=>draw(s,cx,captionY+i*43,nameSize,"#43564c",serif,true));
 c.strokeStyle="#637c74";c.lineWidth=1.5;c.beginPath();c.moveTo(cx-nameWidth/2,lineY);c.lineTo(cx+nameWidth/2,lineY);c.stroke();
 c.textAlign="right";draw(`${card.year}년`,cx-nameWidth/2-15,baseline,25,"#66776e",serif,true);
 c.textAlign="left";draw("에게 주신 말씀",cx+nameWidth/2+15,baseline,25,"#66776e",serif,true);c.textAlign="center";
 const wordY=baseline+90;word.forEach((s,i)=>draw(s,400,wordY+i*wordHeight,size,"#293f32",serif,true));
 const refY=wordY+(word.length-1)*wordHeight+64;references.forEach((s,i)=>draw(s,400,refY+i*40,27,"#78867d"));
 const logoScale=Math.min(160/logo.naturalWidth,56/logo.naturalHeight),logoWidth=logo.naturalWidth*logoScale,logoHeight=logo.naturalHeight*logoScale;
 c.drawImage(logo,(800-logoWidth)/2,height-88,logoWidth,logoHeight);
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error("IMAGE_FAILED")),"image/png"));canvas.width=1;canvas.height=1;
 const name=recipient.replace(/[\\/:*?"<>|\u0000-\u001f]/g,"").slice(0,50)||"말씀";
 return new File([blob],`올해의말씀_${card.year}_${name}.png`,{type:"image/png"});
}
export function downloadWordImage(file:File){
 const url=URL.createObjectURL(file),a=document.createElement("a");a.href=url;a.download=file.name;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
