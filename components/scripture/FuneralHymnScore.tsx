import type {FuneralHymn} from "../../src/content/funeral-hymns";
export function FuneralHymnScore({hymn}:{hymn:FuneralHymn}){
 const title=`${hymn.label} · ${hymn.title}`;
 return <><h2>{title}</h2><p className="scripture-hint">{hymn.referenceLabel}</p><div className="scripture-score card">
  <div className="scripture-score-viewport" tabIndex={0} role="region" aria-label={title+" 악보"}>
   {hymn.files.map((file,index)=>
    // eslint-disable-next-line @next/next/no-img-element
    <img key={file} src={`/api/scripture/funeral-hymn-score/${file}`} alt={`${title} 악보 ${index+1}`} style={{width:"100%"}}/>
   )}
  </div>
 </div></>;
}
