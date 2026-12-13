"use client";
import {useState} from 'react';
import {calendarMonth,calendarDays,calendarDateLabel,calendarDateTone,HOLIDAY_SOURCE,type PastoralEvent} from '../../src/features/notices/pastoral-calendar';
import './pastoral-calendar.css';

export function PastoralYearCalendar({events}:{events:PastoralEvent[]}){
 const [month,setMonth]=useState(1);
 const selectMonth=(value:number)=>setMonth(value);
 const rows=calendarMonth(events,month);
 const dates=calendarDays(month);
 const grouped=new Map<string,PastoralEvent[]>();
 for(const event of rows){const key=event.start+'|'+event.end;grouped.set(key,[...(grouped.get(key)??[]),event]);}
 return <section className="pastoral-year-calendar" aria-label="2027년 목회월력">
  <div className="pastoral-calendar-months" role="group" aria-label="월 선택">{Array.from({length:12},(_,i)=>i+1).map(m=><button type="button" key={m} aria-pressed={month===m} onClick={()=>selectMonth(m)}>{m}월</button>)}</div>
  <div className="pastoral-calendar-heading"><button type="button" aria-label="이전 월" disabled={month===1} onClick={()=>selectMonth(month-1)}>‹</button><h3 id="pastoral-month-heading" aria-live="polite">2027년 {month}월</h3><button type="button" aria-label="다음 월" disabled={month===12} onClick={()=>selectMonth(month+1)}>›</button></div>
  <table className="pastoral-calendar-grid" aria-labelledby="pastoral-month-heading">
   <thead><tr>{['일','월','화','수','목','금','토'].map((name,i)=><th key={name} scope="col" className={i===0?'is-sunday':i===6?'is-saturday':''}>{name}</th>)}</tr></thead>
   <tbody>{Array.from({length:dates.length/7},(_,week)=><tr key={week}>{dates.slice(week*7,week*7+7).map((value,column)=>{
    if(!value)return <td key={'blank-'+column} className="pastoral-calendar-blank"/>;
    return <td key={value} className={'is-'+calendarDateTone(value)} aria-label={'2027년 '+month+'월 '+calendarDateLabel(value,month).replace('(','일(')}><span className="pastoral-day-number">{Number(value.slice(8))}</span></td>;
   })}</tr>)}</tbody>
  </table>
  <section className="pastoral-calendar-plan" aria-label={month+'월 세부 계획'}><h3>{month}월 세부 계획</h3><ul className="pastoral-calendar-events">{Array.from(grouped.values()).map(group=>{const first=group[0];return <li className={group.some(e=>e.holiday)?'is-holiday':''} key={first.start+'|'+first.end}>
   <div className="pastoral-calendar-date"><span className={'is-'+calendarDateTone(first.start)}>{calendarDateLabel(first.start,month)}</span>{first.end!==first.start&&<><span aria-hidden="true">–</span><span className={'is-'+calendarDateTone(first.end)}>{calendarDateLabel(first.end,month)}</span></>}</div>
   <div className="pastoral-calendar-event-title">{group.map(event=><div key={event.title} className={event.holiday?'pastoral-holiday-title':''}>{event.title}</div>)}</div>
  </li>;})}</ul></section>
  {!rows.length&&<p>등록된 일정이 없습니다.</p>}
  <a className="pastoral-calendar-pdf" href="/api/notices/pastoral-calendar/2027/pdf" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6"/><path d="M8 13h8M8 17h6"/></svg>목회월력 PDF 원본 보기</a>
  <p className="pastoral-calendar-source">공휴일 기준: <a href={HOLIDAY_SOURCE} target="_blank" rel="noopener noreferrer">2027년 월력요항 · 우주항공청</a></p>
 </section>;
}
