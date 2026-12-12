import {parseWordReference} from '../year-word/reference';
export type SamjiScriptureParagraph={number:string|null;text:string};
export type SamjiScriptureLayout={reference:string;paragraphs:SamjiScriptureParagraph[]};
export type CanonicalVerse={first:number;last:number;text:string};
/** Remove repeated section labels and references for display, never from saved content. */
export function samjiScriptureSource(source:string,heading=''){
 const label=/^성경\s*(?:봉독|통독|본문)\s*[·:：-]?\s*/u;
 const lines=source.replace(/\r\n?/g,'\n').split('\n').map(line=>line.trim().replace(label,''));
 const headingReference=label.test(heading.trim())?heading.trim().replace(label,''):'';
 if(headingReference&&!lines.some(line=>line.replace(/\s/g,'')===headingReference.replace(/\s/g,'')))lines.unshift(headingReference);
 const seen=new Set<string>();let preamble=true;
 return lines.filter(line=>{
  if(!line)return true;
  if(preamble&&/^[가-힣]+\s*\d+\s*(?:장|편|:)/u.test(line)){
   const key=line.replace(/\s/g,'');if(seen.has(key))return false;seen.add(key);
  }else preamble=false;
  return true;
 }).join('\n');
}
export function samjiScriptureReference(source:string){
 const lines=source.replace(/\r\n?/g,'\n').split('\n');let checked=0;
 for(let i=0;i<lines.length&&checked<3;i++){const line=lines[i].trim();if(!line)continue;checked++;
  const label=line.replace(/^성경(?:봉독|통독|본문)\s*[:：]?\s*/,'');const ref=parseWordReference(label);
  if(ref)return {index:i,label,ref};
 }
 return null;
}
function compact(text:string){return text.replace(/\s/gu,'');}
/** Use the Bible's spacing only when every non-whitespace character matches. */
export function scriptureSpacing(source:string,canonical:string){
 const value=compact(source),positions:number[]=[];let flat='';
 for(let i=0;i<canonical.length;i++)if(!/\s/u.test(canonical[i])){positions.push(i);flat+=canonical[i];}
 const at=value?flat.indexOf(value):-1;
 if(at>=0)return canonical.slice(positions[at],positions[at+value.length-1]+1).trim();
 return source.replace(/\s*\n\s*/g,' ').replace(/[\t ]+/g,' ').trim();
}
export function formatSamjiScripture(source:string,canonical:CanonicalVerse[]=[]):SamjiScriptureLayout{
 source=samjiScriptureSource(source);
 const header=samjiScriptureReference(source),paragraphs:SamjiScriptureParagraph[]=[];let current:SamjiScriptureParagraph|null=null,previous=0;
 const finish=()=>{if(current?.text.trim())paragraphs.push(current);current=null;};
 const lines=source.replace(/\r\n?/g,'\n').split('\n');
 for(let i=0;i<lines.length;i++){
  if(i===header?.index)continue;
  const line=lines[i].trim();if(!line){if(current?.number===null)finish();continue;}
  const match=/^(\d{1,3}(?:[-–]\d{1,3})?)(?:[.)])?(?:\s+(.*))?$/.exec(line);
  const range=match?.[1].split(/[-–]/).map(Number),first=range?.[0]??0,last=range?.at(-1)??0;
  const valid=!!match&&first>previous&&first>=1&&last<=176&&last>=first&&(!header||(first>=header.ref.first&&last<=header.ref.last));
  if(valid){finish();current={number:match[1],text:match[2]??''};previous=last;}
  else if(current)current.text+='\n'+line;
  else current={number:null,text:line};
 }
 finish();
 if(paragraphs.length&&paragraphs.every(p=>p.number===null)&&canonical.length&&compact(paragraphs.map(p=>p.text).join(' '))===compact(canonical.map(v=>v.text).join(' '))){
  return {reference:header?.label??'',paragraphs:canonical.map(v=>({number:v.first===v.last?String(v.first):v.first+'-'+v.last,text:v.text}))};
 }
 return {reference:header?.label??'',paragraphs:paragraphs.map(p=>{
  const numbers=p.number?.split(/[-–]/).map(Number),first=numbers?.[0]??0,last=numbers?.at(-1)??0;
  const known=p.number?canonical.filter(v=>v.first<=last&&v.last>=first).map(v=>v.text).join(' '):'';
  return {...p,text:scriptureSpacing(p.text,known)};
 })};
}
