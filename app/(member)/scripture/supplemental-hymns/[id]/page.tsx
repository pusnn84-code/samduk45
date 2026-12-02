import Link from "next/link";
import {notFound} from "next/navigation";
import {SupplementalHymnScore} from "../../../../../components/scripture/SupplementalHymnScore";
import {findSupplementalHymn,supplementalHymns} from "../../../../../src/content/supplemental-hymns";
export const metadata={title:"보조찬송가 악보"};
export default async function SupplementalHymnPage({params}:{params:Promise<{id:string}>}){
 const hymn=findSupplementalHymn((await params).id);if(!hymn)notFound();
 const index=supplementalHymns.findIndex(item=>item.id===hymn.id);
 const neighbor=(i:number)=>{const item=supplementalHymns[i];return item?{href:`/scripture/supplemental-hymns/${item.id}`,label:`${item.label} ${item.title}`}:null;};
 return <><Link className="scripture-back" href="/scripture/supplemental-hymns">‹ 보조찬송가 목록</Link><SupplementalHymnScore key={hymn.id} hymn={hymn}/><nav className="scripture-page-navigation" aria-label="보조찬송가 곡 이동">{([["previous",-1,"이전 곡","‹"],["next",1,"다음 곡","›"]] as const).map(([direction,offset,text,arrow])=>{const item=neighbor(index+offset);return item?<Link key={direction} href={item.href} className={"scripture-page-link is-"+direction} aria-label={text+" · "+item.label}><span>{direction==="previous"?arrow+" "+text:text+" "+arrow}</span><small>{item.label}</small></Link>:<button key={direction} type="button" className="scripture-page-link" disabled>{text}</button>;})}</nav></>;
}

