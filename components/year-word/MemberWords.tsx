"use client";
import {useEffect,useState} from "react";
import type {MemberWords as Data,Theme} from "../../src/features/year-word/policy";
import {YearWordCard} from "./YearWordCard";
export function MemberWords({year:initialYear,themes}:{year:number;themes:Theme[]}){
 const [year,setYear]=useState(initialYear),[page,setPage]=useState(1),[search,setSearch]=useState(""),[query,setQuery]=useState(""),[data,setData]=useState<Data|null>(null),[error,setError]=useState(""),[expanded,setExpanded]=useState<string|null>(null);
 useEffect(()=>{
  const controller=new AbortController();
  void fetch(`/api/year-word/members?year=${year}&page=${page}&q=${encodeURIComponent(query)}`,{cache:"no-store",signal:controller.signal}).then(async r=>{if(!r.ok)throw Error();return r.json() as Promise<Data>;}).then(value=>{setData(value);setError("");}).catch(e=>{if(e.name!=="AbortError")setError("성도 말씀을 불러오지 못했습니다.");});
  return()=>controller.abort();
 },[year,page,query]);
 return <section className="year-word-members" aria-label="성도 말씀 보기"><h3>성도 말씀 보기</h3>
  <form onSubmit={e=>{e.preventDefault();setPage(1);setQuery(search.trim());setExpanded(null);}}><label>연도<select value={year} onChange={e=>{setYear(Number(e.target.value));setPage(1);setExpanded(null);}}>{[...new Set([initialYear,...themes.map(t=>t.year),...(data?.years??[])])].sort((a,b)=>b-a).map(y=><option key={y} value={y}>{y}년</option>)}</select></label><label>이름<input maxLength={80} value={search} onChange={e=>setSearch(e.target.value)} placeholder="이름으로 찾기"/></label><button className="button secondary" type="submit">검색</button></form>
  {error?<p role="alert">{error}</p>:!data?<p role="status">불러오는 중…</p>:<><p>{data.total}개의 말씀카드</p>
   {data.cards.map((card,i)=><div className="year-word-member" key={card.id+":"+card.version}><h4>{card.ownerName}{card.samName&&<small>{card.samName}</small>}</h4><YearWordCard card={card} ownerName={card.ownerName} theme={themes.find(t=>t.year===card.year)} index={i} expanded={expanded===card.id} busy={false} onToggle={()=>setExpanded(current=>current===card.id?null:card.id)}/></div>)}
   {!data.cards.length&&<p>등록된 말씀이 없습니다.</p>}
   {data.pages>1&&<nav className="year-word-member-pages" aria-label="성도 말씀 페이지"><button type="button" disabled={data.page<=1} onClick={()=>{setPage(data.page-1);setExpanded(null);}}>이전</button><span>{data.page} / {data.pages}</span><button type="button" disabled={data.page>=data.pages} onClick={()=>{setPage(data.page+1);setExpanded(null);}}>다음</button></nav>}
  </>}
 </section>;
}
