"use client";
import {useMemo} from "react";
import {readingCycle} from "../../src/content/bible-reading-plan";
import {PUBLIC_READING_CYCLES} from "../../src/features/bible-reading/reading-cycles";
import {groupReadingPeople} from "../../src/features/bible-reading/people";
import type {ReadingPeopleState} from "../../src/features/bible-reading/types";
const period=(date:string)=>`${Number(date.slice(0,4))}. ${Number(date.slice(5,7))}. ${Number(date.slice(8,10))}.`;
export function ReadingPeople({date,data,error,onRetry}:{date:string;data:ReadingPeopleState|null;error:string;onRetry:()=>void}){
 const cycle=readingCycle(date),groups=useMemo(()=>groupReadingPeople(data?.participants??[],data?.totalDays??cycle.length),[data,cycle.length]);
 const count=groups.reduce((sum,g)=>sum+g.people.length,0);
 return <section className="reading-people-panel" aria-label="함께 읽는 사람들">
  <div className="reading-people-cycle"><div><strong className="reading-people-cycle-title">{PUBLIC_READING_CYCLES.find(c=>c.plan[0].date===cycle[0].date)?.title??"성경 통독"}</strong><p>{period(cycle[0].date)} ~ {period(cycle.at(-1)!.date)}</p></div><strong>{cycle.length}일</strong></div>
  <h3>함께 읽는 분들 <span>{data?`${count}명`:""}</span></h3>
  {error?<p role="alert" className="bible-reading-error">{error} <button type="button" className="bible-reading-secondary" onClick={onRetry}>다시 불러오기</button></p>:!data?<p role="status" className="bible-reading-hint">통독 현황을 불러오는 중입니다.</p>:<>
   {groups.map(group=><article className="reading-people-group" key={group.completedDays} data-completed-days={group.completedDays}>
    <div className="reading-people-group-top"><div><strong>{group.completedDays} / {data.totalDays}일</strong><b>{group.percent.toFixed(1)}%</b></div><span>{group.people.length}명</span></div>
    <div className="reading-people-bar" aria-hidden="true"><i style={{width:`${Math.min(group.percent,100)}%`}}/></div>
    <ul>{group.people.map(person=><li key={person.id}><strong>{person.name}</strong>{person.samName&&<small>{person.samName}</small>}</li>)}</ul>
   </article>)}
   {!groups.length&&<p className="bible-reading-hint">아직 통독 완료를 체크한 분이 없습니다.</p>}
   <section className="reading-completion-records" aria-label="통독별 완독 기록">
    <h3>통독별 완독 기록</h3>
    {data.completionRecords?.length?data.completionRecords.map(record=><article className="reading-people-group reading-completion-record" key={record.cycleStart}>
     <div className="reading-people-group-top"><strong>{record.title}</strong><b>100%</b></div>
     <p>{period(record.cycleStart)} ~ {period(record.cycleEnd)} · {record.totalDays}일</p>
     <ul>{record.people.map(person=><li key={person.id}><strong>{person.name}</strong>{person.samName&&<small>{person.samName}</small>}</li>)}</ul>
    </article>):<p className="reading-completion-empty">아직 완독 기록이 없습니다.</p>}
   </section>
  </>}
 </section>;
}
