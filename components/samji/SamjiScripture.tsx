import {formatSamjiScripture,type SamjiScriptureLayout} from '../../src/features/samji/scripture-layout';
export function SamjiScripture({text,layout}:{text:string;layout?:SamjiScriptureLayout}){
 const value=layout??formatSamjiScripture(text);
 return <div className="samji-scripture" role="region" aria-label="성경 본문">
  {value.reference&&<div className="samji-scripture-reference">{value.reference}</div>}
  {value.paragraphs.map((p,i)=><div className={'samji-scripture-verse'+(p.number?'':' without-number')} key={i}>
   {p.number&&<span className="samji-scripture-number">{p.number}</span>}<span className="samji-scripture-text">{p.text}</span>
  </div>)}
 </div>;
}
