"use client";
import Link from "next/link";
import {useState} from "react";
import {findSupplementalHymns} from "../../src/content/supplemental-hymns";
export function SupplementalHymnCatalog(){
 const [query,setQuery]=useState("");
 const hymns=findSupplementalHymns(query);
 return <>
  <h2>보조찬송가</h2>
  <label className="scripture-search"><span>보조찬송가 검색</span><input type="search" placeholder="예: 1 또는 가시관" value={query} onChange={event=>setQuery(event.target.value)}/></label>
  <p className="scripture-hint" role="status">{hymns.length}곡{!hymns.length&&" · 일치하는 악보가 없습니다."}</p>
  <ul className="scripture-hymns">{hymns.map(hymn=><li key={hymn.id}><Link prefetch={false} href={`/scripture/supplemental-hymns/${hymn.id}`}><span>{hymn.label}</span><strong>{hymn.title}</strong><span aria-hidden="true">›</span></Link></li>)}</ul>
 </>;
}

