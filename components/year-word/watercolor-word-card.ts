import type {Card,Theme} from "../../src/features/year-word/policy";
import {wordRecipient} from "../../src/features/year-word/recipient";

type Wrap=(text:string,width:number,measure:(text:string)=>number)=>string[];
const sans='system-ui, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const serif='"Word Card Batang", "Batang", serif';
function image(src:string){return new Promise<HTMLImageElement>((resolve,reject)=>{const value=new Image();value.onload=()=>resolve(value);value.onerror=()=>reject(Error("IMAGE_ASSET_FAILED"));value.src=src;});}
const defaultTheme:Theme={year:2027,theme:"우리가 생명의 물길 되어",english:"",word:"이 강물이 이르는 곳마다 번성하는 모든 생물이 살고 또 고기가 심히 많으리니 이 물이 흘러 들어가므로 바닷물이 되살아나겠고 이 강이 이르는 각처에 모든 것이 살 것이며",reference:"에스겔 47장 9절",version:1};

/** Flat, live text over the approved background; exported files contain no fixed recipient. */
export async function watercolorWordCard(card:Card,theme:Theme|undefined,wrap:Wrap):Promise<File>{
 const annual=theme??defaultTheme;
 const [background,logo]=await Promise.all([image("/year-word-art/watercolor-2027-v1.webp"),image("/year-word-art/samduk-church-white.svg")]);
 const canvas=document.createElement("canvas");canvas.width=1080;
 const c=canvas.getContext("2d");if(!c)throw Error("CANVAS_UNAVAILABLE");
 const lines=(text:string,size:number,width:number,family=sans,bold=false)=>{c.font=`${bold?"700 ":""}${size}px ${family}`;return wrap(text,width,s=>c.measureText(s).width);};
 const title=annual.theme.replace(/\s/g,"")==="우리가생명의물길되어"?["우리가","생명의 물길","되어"]:lines(annual.theme,36,560);
 const common=lines(annual.word,18,540),commonRef=lines(annual.reference,18,600);
 const commonY=147+(title.length-1)*48+43;
 const commonRefY=commonY+(common.length-1)*27+35;
 const dividerY=commonRefY+(commonRef.length-1)*25+35;
 const recipient=wordRecipient(card);
 let nameSize=46;while(nameSize>28){c.font=`${nameSize}px ${serif}`;if(c.measureText(recipient).width<=220)break;nameSize-=2;}
 const names=lines(recipient,nameSize,220,serif),nameLineHeight=nameSize*1.3;
 const captionY=dividerY+65,captionBaseline=captionY+(names.length-1)*nameLineHeight;
 const references=lines(card.reference,26,680);
 const readableWord=card.word.replace(/(하라|하리라|하노라|하느니라|이니라|이라|이다)([.!?]?) +(?=(?:나도|나는|내가|너는|너희는|그러므로|그러나|오직|또한|이는) )/gu,"$1$2\n");
 let size=64,word:string[]=[],lineHeight=90,height=1200;
 for(;;){
  word=lines(readableWord,size,680,serif,true);lineHeight=Math.round(size*1.42);
  height=Math.max(1200,captionBaseline+100+(word.length-1)*lineHeight+65+(references.length-1)*38+400);
  if(height*1.35<=13500||size<=28)break;size-=2;
 }
 canvas.height=Math.ceil(height*1.35);c.scale(1.35,1.35);c.textAlign="center";c.shadowBlur=0;c.shadowColor="transparent";
 // Extend the quiet paper for long passages while keeping waves below all text.
 const split=background.naturalHeight*.72;
 c.drawImage(background,0,0,background.naturalWidth,split,0,0,800,height-336);
 c.drawImage(background,0,split,background.naturalWidth,background.naturalHeight-split,0,height-336,800,336);
 const draw=(text:string,x:number,y:number,fontSize:number,color:string,family=sans,bold=false)=>{
  c.font=`${bold?"700 ":"400 "}${fontSize}px ${family}`;c.fillStyle=color;c.fillText(text,x,y);
 };
 draw("2027 목회표어",400,100,21,"#286a90");
 title.forEach((s,i)=>draw(s,400,147+i*48,i===1&&title.length===3?40:36,"#2a7198"));
 common.forEach((s,i)=>draw(s,400,commonY+i*27,18,"#373b3e"));
 commonRef.forEach((s,i)=>draw(s,400,commonRefY+i*25,18,"#41474a"));
 c.strokeStyle="#58bed5";c.lineWidth=1;c.beginPath();c.moveTo(270,dividerY);c.lineTo(530,dividerY);c.stroke();
 c.font=`400 ${nameSize}px ${serif}`;const nameWidth=Math.max(72,...names.map(s=>c.measureText(s).width))+48;
 c.font=`400 26px ${sans}`;const leftWidth=c.measureText("올해").width,rightWidth=c.measureText("에게 주신 말씀").width;
 const nameX=400+(leftWidth-rightWidth)/2;
 // The recipient is intentionally regular weight; only the personal scripture is bold.
 names.forEach((s,i)=>draw(s,nameX,captionY+i*nameLineHeight,nameSize,"#103e70",serif));
 c.strokeStyle="#194f7e";c.lineWidth=1.4;c.beginPath();c.moveTo(nameX-nameWidth/2,captionBaseline+17);c.lineTo(nameX+nameWidth/2,captionBaseline+17);c.stroke();
 c.textAlign="right";draw("올해",nameX-nameWidth/2-18,captionBaseline,26,"#174e7c");
 c.textAlign="left";draw("에게 주신 말씀",nameX+nameWidth/2+18,captionBaseline,26,"#174e7c");c.textAlign="center";
 const wordY=captionBaseline+100;
 word.forEach((s,i)=>draw(s,400,wordY+i*lineHeight,size,"#093b70",serif,true));
 const refY=wordY+(word.length-1)*lineHeight+65;
 references.forEach((s,i)=>draw(s,400,refY+i*38,26,"#41474a"));
 const logoWidth=148,logoHeight=logoWidth*logo.naturalHeight/logo.naturalWidth;
 c.drawImage(logo,(800-logoWidth)/2,height-78,logoWidth,logoHeight);
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error("IMAGE_FAILED")),"image/png"));
 canvas.width=1;canvas.height=1;
 const name=recipient.replace(/[\\/:*?"<>|\u0000-\u001f]/g,"").slice(0,50)||"말씀";
 return new File([blob],`올해의말씀_${card.year}_${name}.png`,{type:"image/png"});
}