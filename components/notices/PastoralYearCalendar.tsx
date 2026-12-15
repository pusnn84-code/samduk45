"use client";
import {useRef,useState} from 'react';
import {COMMUNITY_2027} from '../../src/content/community-2027';
import {calendarMonth,calendarDays,calendarDayEvents,calendarDateLabel,calendarDateTone,HOLIDAY_SOURCE,type PastoralEvent} from '../../src/features/notices/pastoral-calendar';
import './pastoral-calendar.css';

export function PastoralYearCalendar({events}:{events:PastoralEvent[]}){
 const [month,setMonth]=useState(1);
 const [selected,setSelected]=useState<{start:string;end:string}|null>(null);
 const [selectedDay,setSelectedDay]=useState<string|null>(null);
 const plan=useRef<HTMLElement>(null);
 const calendarHeading=useRef<HTMLDivElement>(null);
 const selectMonth=(value:number)=>{setMonth(value);setSelected(null);setSelectedDay(null);};
 const selectDates=(event:PastoralEvent)=>{
  setSelectedDay(null);setSelected({start:event.start,end:event.end});
  calendarHeading.current?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 };
 const rows=calendarMonth(events,month);
 const dates=calendarDays(month);
 const dayEvents=(date:string)=>calendarDayEvents(rows,date);
 const selectDay=(date:string)=>{setSelectedDay(date);setSelected({start:date,end:date});plan.current?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};
 const holidays=new Map(rows.filter(event=>event.holiday).map(event=>[event.start,event.title]));
 const grouped=new Map<string,PastoralEvent[]>();
 for(const event of rows){const key=event.start+'|'+event.end;grouped.set(key,[...(grouped.get(key)??[]),event]);}
 return <section className="pastoral-year-calendar" aria-label="2027년 목회월력">
  <div className="pastoral-calendar-theme"><p>주제말씀 · {COMMUNITY_2027.verseRef.replace(/(\d+):(\d+)/,'$1장 $2절')}</p><blockquote>{COMMUNITY_2027.verse}</blockquote></div>
  <div className="pastoral-calendar-months" role="group" aria-label="월 선택">{Array.from({length:12},(_,i)=>i+1).map(m=><button type="button" key={m} aria-pressed={month===m} onClick={()=>selectMonth(m)}>{m}월</button>)}</div>
  <div className="pastoral-calendar-heading" ref={calendarHeading}><button type="button" aria-label="이전 월" disabled={month===1} onClick={()=>selectMonth(month-1)}>‹</button><h3 id="pastoral-month-heading" aria-live="polite">2027년 {month}월</h3><button type="button" aria-label="다음 월" disabled={month===12} onClick={()=>selectMonth(month+1)}>›</button></div>
  <table className="pastoral-calendar-grid" aria-labelledby="pastoral-month-heading">
   <thead><tr>{['일','월','화','수','목','금','토'].map((name,i)=><th key={name} scope="col" className={i===0?'is-sunday':i===6?'is-saturday':''}>{name}</th>)}</tr></thead>
   <tbody>{Array.from({length:dates.length/7},(_,week)=><tr key={week}>{dates.slice(week*7,week*7+7).map((value,column)=>{
    if(!value)return <td key={'blank-'+column} className="pastoral-calendar-blank"/>;
    const isSelected=!!selected&&selected.start<=value&&value<=selected.end;
    const holiday=holidays.get(value);
    return <td key={value} className={'is-'+calendarDateTone(value)+(isSelected?' is-selected-date':'')} aria-label={'2027년 '+month+'월 '+calendarDateLabel(value,month).replace('(','일(')+(holiday?' '+holiday:'')+(isSelected?' 선택됨':'')}><button type="button" className="pastoral-day-button" aria-pressed={isSelected} aria-label={value+" 일정 "+dayEvents(value).length+"건"} onClick={()=>selectDay(value)}><span className="pastoral-day-number">{Number(value.slice(8))}</span>{dayEvents(value).length>0&&<i className="pastoral-day-dot" aria-hidden="true"/>}{holiday&&<span className="pastoral-day-holiday" title={holiday} aria-hidden="true">{holiday.startsWith('대체공휴일')?'대체휴일':holiday}</span>}</button></td>;
   })}</tr>)}</tbody>
  </table>
  <section className="pastoral-calendar-plan" ref={plan} aria-label={month+'월 세부 계획'}><div className="pastoral-plan-heading"><h3>{selectedDay?month+'월 '+Number(selectedDay.slice(8))+'일 일정':month+'월 세부 계획'}</h3>{selectedDay&&<button type="button" onClick={()=>{setSelectedDay(null);setSelected(null);}}>월 전체 일정</button>}</div>{selectedDay&&!dayEvents(selectedDay).length&&<p>등록된 일정이 없습니다.</p>}<ul className="pastoral-calendar-events">{Array.from(grouped.values()).filter(group=>!selectedDay||group.some(event=>event.start.length===10&&event.start<=selectedDay&&selectedDay<=event.end)).map(group=>{const first=group[0];const label=<><span className={'is-'+calendarDateTone(first.start)}>{calendarDateLabel(first.start,month)}</span>{first.end!==first.start&&<><span aria-hidden="true">–</span><span className={'is-'+calendarDateTone(first.end)}>{calendarDateLabel(first.end,month)}</span></>}</>;return <li className={group.some(e=>e.holiday)?'is-holiday':''} key={first.start+'|'+first.end}>
   {first.start.length===10?<button type="button" className="pastoral-calendar-date" aria-label={calendarDateLabel(first.start,month)+(first.end!==first.start?'–'+calendarDateLabel(first.end,month):'')+' 달력에서 선택'} aria-pressed={selected?.start===first.start&&selected?.end===first.end} onClick={()=>selectDates(first)}>{label}</button>:<div className="pastoral-calendar-date">{label}</div>}
   <div className="pastoral-calendar-event-title">{group.map(event=><div key={event.title} className={event.holiday?'pastoral-holiday-title':''}>{event.title}</div>)}</div>
  </li>;})}</ul></section>
  {!rows.length&&<p>등록된 일정이 없습니다.</p>}
  <a className="pastoral-calendar-pdf" href="/api/notices/pastoral-calendar/2027/pdf" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6"/><path d="M8 13h8M8 17h6"/></svg>목회월력 PDF 원본 보기</a>
  <p className="pastoral-calendar-source">공휴일 기준: <a href={HOLIDAY_SOURCE} target="_blank" rel="noopener noreferrer">2027년 월력요항 · 우주항공청</a></p>
 </section>;
}
