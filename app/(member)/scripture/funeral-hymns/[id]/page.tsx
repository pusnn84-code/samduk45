import Link from "next/link";
import {notFound} from "next/navigation";
import {FuneralHymnScore} from "../../../../../components/scripture/FuneralHymnScore";
import {findFuneralHymn,funeralHymns} from "../../../../../src/content/funeral-hymns";
export const metadata={title:"장례찬송가 악보"};
export default async function FuneralHymnPage({params}:{params:Promise<{id:string}>}){
 const hymn=findFuneralHymn((await params).id);if(!hymn)notFound();
 const index=funeralHymns.findIndex(item=>item.id===hymn.id);
 const neighbor=(i:number)=>{const item=funeralHymns[i];return item?{href:`/scripture/funeral-hymns/${item.id}`,label:`${item.label} ${item.title}`}:null;};
 return <><Link className="scripture-back" href="/scripture/funeral-hymns">‹ 장례찬송가 목록</Link><FuneralHymnScore key={hymn.id} hymn={hymn}/><nav className="scripture-page-navigation" aria-label="장례찬송가 곡 이동">{([["previous",-1,"이전 곡","‹"],["next",1,"다음 곡","›"]] as const).map(([direction,offset,text,arrow])=>{const item=neighbor(index+offset);return item?<Link key={direction} href={item.href} className={"scripture-page-link is-"+direction} aria-label={text+" · "+item.label}><span>{direction==="previous"?arrow+" "+text:text+" "+arrow}</span><small>{item.label}</small></Link>:<button key={direction} type="button" className="scripture-page-link" disabled>{text}</button>;})}</nav></>;
}
