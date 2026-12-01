"use client";
import Link from "next/link";
import {useState} from "react";
import {findFuneralHymns} from "../../src/content/funeral-hymns";
export function FuneralHymnCatalog(){
 const [query,setQuery]=useState("");
 const hymns=findFuneralHymns(query);
 return <>
  <h2>장례찬송가</h2>
  <label className="scripture-search"><span>장례찬송가 검색</span><input type="search" placeholder="예: 1 또는 신랑 되신" value={query} onChange={event=>setQuery(event.target.value)}/></label>
  <p className="scripture-hint" role="status">{hymns.length}곡{!hymns.length&&" · 일치하는 악보가 없습니다."}</p>
  <ul className="scripture-hymns">{hymns.map(hymn=><li key={hymn.id}><Link prefetch={false} href={`/scripture/funeral-hymns/${hymn.id}`}><span>{hymn.label}</span><strong>{hymn.title}<small className="funeral-hymn-reference">{hymn.referenceLabel}</small></strong><span aria-hidden="true">›</span></Link></li>)}</ul>
 </>;
}
