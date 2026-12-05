import type {SamjiBlock} from './policy';
import {lyrics246} from './starter';
export const LORDS_PRAYER='하늘에 계신 우리 아버지여, 이름이 거룩히 여김을 받으시오며, 나라가 임하시오며, 뜻이 하늘에서 이루어진 것 같이 땅에서도 이루어지이다.\n오늘 우리에게 일용할 양식을 주시옵고, 우리가 우리에게 죄 지은 자를 사하여 준 것 같이 우리 죄를 사하여 주시옵고, 우리를 시험에 들게 하지 마시옵고, 다만 악에서 구하시옵소서.\n나라와 권세와 영광이 아버지께 영원히 있사옵나이다. 아멘.';
const definitions=[
 ['마음을여는시간','마음을 여는 시간'],['다함께찬양','다함께 찬양'],['함께찬양','다함께 찬양'],
 ['기도','기도'],['성경봉독','성경봉독'],['성경통독','성경봉독'],['성경본문','성경봉독'],
 ['말씀속으로','말씀 속으로'],['말씀나눔','말씀 나눔'],['함께기도하기','함께 기도하기'],['주기도문','주기도문'],
].map(([key,name])=>({pattern:new RegExp('^'+[...key].join('\\s*')+(key==='기도'?'\\s*$':''),'u'),name}));
type Section={heading:string;body:string;hymn?:SamjiBlock};
function sectionHeading(line:string){
 const value=line.replace(/^\s*(?:[■□●○▶▷◆◇※•·-]|\d+[.)])\s*/,'');
 const found=definitions.find(x=>x.pattern.test(value));
 return found?{heading:found.name,tail:value.replace(found.pattern,'').replace(/^\s*[·:：-]\s*/,'').trim()}:null;
}
export function splitSamjiPair(body:string):[string,string]{
 const parts=[...body.matchAll(/(?:^|\n)\s*(?:\((\d+)\)|(\d+)[).．])\s*([\s\S]*?)(?=(?:\n\s*(?:\(\d+\)|\d+[).．]))|$)/g)].map(x=>x[3].replace(/\s*\n\s*/g,' ').trim());
 const values=parts.length?parts:body.trim()?body.trim().split(/\n\s*\n|(?<=[?？])\s*\n/).map(x=>x.replace(/\s*\n\s*/g,' ').trim()).filter(Boolean):[];
 return [values[0]??'',values.slice(1).join('\n\n')];
}
function assemble(sections:Section[],newId:()=>string):SamjiBlock[]{
 const body=(name:string)=>sections.filter(s=>s.heading===name).map(s=>s.body.trim()).filter(Boolean).join('\n\n');
 const block=(kind:SamjiBlock['kind'],heading:string,text:string,extra:Partial<SamjiBlock>={}):SamjiBlock=>({id:newId(),kind,heading,text,...extra});
 const questions=(heading:string)=>splitSamjiPair(body(heading)).map((text,i)=>block('question',i===0?heading:'',text));
 const hymnSection=sections.find(s=>s.heading==='다함께 찬양'),hymnBody=body('다함께 찬양');
 const hymnNumber=hymnSection?.hymn?.hymnNumber??(Number(hymnBody.match(/(?:찬송가\s*)?(\d+)\s*장/)?.[1])||undefined);
 const hymnLines=hymnBody.split('\n'),lyricsAt=hymnLines.findIndex(line=>/^\s*(?:[1-9]\s*절|후렴|[1-9][).])/.test(line));
 const hymnTitle=(lyricsAt>=0?hymnLines.slice(0,lyricsAt):hymnLines).join(' ').replace(/^찬송가\s*/,'').replace(/^\d+\s*장\s*(?:\(통\s*\d+장\))?\s*/,'').trim();
 const prayers=splitSamjiPair(body('함께 기도하기'));
 return [...questions('마음을 여는 시간'),
  block('hymn','다함께 찬양',hymnSection?.hymn?.text??hymnTitle,{...(hymnNumber?{hymnNumber}:{}),lyrics:hymnSection?.hymn?.lyrics??(lyricsAt>=0?hymnLines.slice(lyricsAt).join('\n'):hymnNumber===246?lyrics246:'')}),
  block('text','기도',body('기도')),block('scripture','성경봉독',body('성경봉독')),block('text','말씀 속으로',body('말씀 속으로')),
  ...questions('말씀 나눔'),...prayers.map((text,i)=>block('text',i===0?'함께 기도하기':'',text)),
  block('text','주기도문',body('주기도문')||LORDS_PRAYER)];
}
export function normalizeSamjiContent(content:SamjiBlock[],newId=()=>crypto.randomUUID()){
 const sections:Section[]=[];let heading='말씀 속으로';
 for(const block of content){const found=sectionHeading(block.heading);if(found)heading=found.heading;
  if(block.kind==='hymn'){sections.push({heading:'다함께 찬양',body:block.text,hymn:block});continue;}
  const previous=sections.at(-1);const text=block.kind==='question'?(previous?.heading===heading?'2) ':'1) ')+block.text:block.text;
  if(previous?.heading===heading)previous.body+='\n'+text;else sections.push({heading,body:(found?.tail?found.tail+'\n':'')+text});
 }
 return assemble(sections,newId);
}
export function emptySamjiContent(newId=()=>crypto.randomUUID()){return assemble([],newId);}
export function parseSamjiText(raw:string,fileName:string,newId=()=>crypto.randomUUID()){
 const text=raw.replace(/\r/g,'').replace(/①/g,'1) ').replace(/②/g,'2) ').normalize('NFKC'),sections:Section[]=[];
 for(const line of text.split('\n')){const clean=line.trim(),found=sectionHeading(clean);if(found)sections.push({heading:found.heading,body:found.tail});else if(sections.length)sections[sections.length-1].body+='\n'+clean;}
 if(!sections.length&&text.trim())sections.push({heading:'말씀 속으로',body:text.trim()});
 const dateMatch=text.match(/(20\d{2})\s*[.년/-]\s*(\d{1,2})\s*[.월/-]\s*(\d{1,2})/),short=fileName.match(/(?:^|[_(\s])(\d{2})(\d{2})(\d{2})(?=[)_.\s]|$)/);
 const date=dateMatch?`${dateMatch[1]}-${dateMatch[2].padStart(2,'0')}-${dateMatch[3].padStart(2,'0')}`:short?`20${short[1]}-${short[2]}-${short[3]}`:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const title=text.match(/말씀\s*속으로\s*[“"「](.+?)[”"」]/)?.[1]??fileName.replace(/\.pdf$/i,'').replace(/_/g,' ').trim();
 return {date,title,content:assemble(sections,newId)};
}
