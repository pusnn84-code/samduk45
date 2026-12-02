import type {SupplementalHymn} from "../../src/content/supplemental-hymns";
export function SupplementalHymnScore({hymn}:{hymn:SupplementalHymn}){
 const title=`${hymn.label} · ${hymn.title}`;
 return <><h2>{title}</h2><div className="scripture-score card">
  <div className="scripture-score-viewport" tabIndex={0} role="region" aria-label={title+" 악보"}>
   {hymn.files.map((file,index)=>
    // eslint-disable-next-line @next/next/no-img-element
    <img key={file} src={`/api/scripture/supplemental-hymn-score/${file}`} alt={`${title} 악보 ${index+1}`} style={{width:"100%"}}/>
   )}
  </div>
 </div></>;
}

