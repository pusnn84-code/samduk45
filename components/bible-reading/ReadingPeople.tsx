"use client";
import {useMemo,useState} from "react";
import {BIBLE_READING_PLAN,PREVIOUS_READING_PLAN,PSALM_READING_PLAN,PSALM_READING_START,readingCycle} from "../../src/content/bible-reading-plan";
import {groupReadingPeople} from "../../src/features/bible-reading/people";
import type {ReadingPeopleState} from "../../src/features/bible-reading/types";
const label=(date:string)=>date>=PSALM_READING_START?"시편 통독":"2026년 통독";
const period=(date:string)=>`${Number(date.slice(0,4))}. ${Number(date.slice(5,7))}. ${Number(date.slice(8,10))}.`;
export function ReadingPeople({date,data,error,onCycle,onRetry}:{date:string;data:ReadingPeopleState|null;error:string;onCycle:(date:string)=>void;onRetry:()=>void}){
 const [search,setSearch]=useState("");
 const cycle=readingCycle(date),groups=useMemo(()=>groupReadingPeople(data?.participants??[],data?.totalDays??cycle.length,search),[data,cycle.length,search]);
 const count=groups.reduce((sum,g)=>sum+g.people.length,0);
 return <section className="reading-people-panel" aria-label="함께 읽는 사람들">
  <div className="reading-people-cycle"><div><label htmlFor="reading-people-cycle">통독 선택</label><select id="reading-people-cycle" value={cycle[0].date} onChange={e=>onCycle(e.target.value)}>{[PSALM_READING_PLAN,PREVIOUS_READING_PLAN].filter(c=>BIBLE_READING_PLAN.includes(c[0])).map(c=><option key={c[0].date} value={c[0].date}>{label(c[0].date)}</option>)}</select><p>{period(cycle[0].date)} ~ {period(cycle.at(-1)!.date)}</p></div><strong>{cycle.length}일</strong></div>
  <h3>함께 읽는 분들 <span>{data?`${count}명`:""}</span></h3>
  <input className="reading-people-search" aria-label="함께 읽는 사람 이름으로 찾기" value={search} maxLength={100} onChange={e=>setSearch(e.target.value)} placeholder="이름으로 찾기"/>
  {error?<p role="alert" className="bible-reading-error">{error} <button type="button" className="bible-reading-secondary" onClick={onRetry}>다시 불러오기</button></p>:!data?<p role="status" className="bible-reading-hint">통독 현황을 불러오는 중입니다.</p>:<>
   {groups.map(group=><article className="reading-people-group" key={group.completedDays} data-completed-days={group.completedDays}>
    <div className="reading-people-group-top"><div><strong>{group.completedDays} / {data.totalDays}일</strong><b>{group.percent.toFixed(1)}%</b></div><span>{group.people.length}명</span></div>
    <div className="reading-people-bar" aria-hidden="true"><i style={{width:`${Math.min(group.percent,100)}%`}}/></div>
    <ul>{group.people.map(person=><li key={person.id}><strong>{person.name}</strong>{person.samName&&<small>{person.samName}</small>}</li>)}</ul>
   </article>)}
   {!groups.length&&<p className="bible-reading-hint">{search.trim()?"찾는 이름이 없습니다.":"아직 통독 완료를 체크한 분이 없습니다."}</p>}
  </>}
 </section>;
}
