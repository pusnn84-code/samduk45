import {describe,it,expect} from "vitest";
import {calendarSpans,calendarWeeks,calendarVisibleSegments,calendarEntryKey} from "../../src/features/visits/calendar-spans";
import type {CalendarEntry} from "../../src/features/visits/shared-calendar-policy";
const entry=(date:string,extra:Partial<CalendarEntry>={}):CalendarEntry=>({id:date,date,title:"새해특별밤기도회",sam:null,time:"19:00",location:"예배당",kind:"ministry",status:"confirmed",...extra});
const dates=Array.from({length:31},(_,i)=>"2027-01-"+String(i+1).padStart(2,"0"));
describe("calendar spanning bars without changing event data",()=>{
 it("combines consecutive one-day ministry records but retains their original identities",()=>{
  const events=dates.slice(3,8).map(d=>entry(d)),{spans,covered}=calendarSpans(events);
  expect(spans).toHaveLength(1);expect(spans[0]).toMatchObject({start:"2027-01-04",end:"2027-01-08",entries:events});
  expect([...covered]).toEqual(events.map(calendarEntryKey));
 });
 it("allocates overlapping bars to separate lanes and continues across weeks",()=>{
  const events=[entry("2027-01-08",{id:"a",startDate:"2027-01-08",endDate:"2027-01-11"}),entry("2027-01-08",{id:"b",title:"다른 일정",startDate:"2027-01-08",endDate:"2027-01-09"})];
  const weeks=calendarWeeks(dates,calendarSpans(events).spans);
  expect(weeks[1].lanes).toBe(2);expect(weeks[1].segments.map(s=>s.lane)).toEqual([0,1]);
  expect(weeks[1].segments[0]).toMatchObject({column:6,length:2,after:true,before:false});
  expect(weeks[2].segments[0]).toMatchObject({column:1,length:2,before:true,after:false});
 });
 it("clips a cross-month range without losing its continuation",()=>{
  const weeks=calendarWeeks(dates,calendarSpans([entry("2027-01-01",{startDate:"2026-12-30",endDate:"2027-01-02"})]).spans);
  expect(weeks[0].segments[0]).toMatchObject({column:6,length:2,before:true,after:false});
 });
 it("never combines adjacent visits, weekly occurrences, gaps or different times",()=>{
  for(const events of [
   [entry(dates[3],{kind:"visit"}),entry(dates[4],{kind:"visit"})],
   [entry(dates[3],{repeat:"weekly"}),entry(dates[4],{repeat:"weekly"})],
   [entry(dates[3]),entry(dates[5])],
   [entry(dates[3]),entry(dates[4],{time:"20:00"})]
  ])expect(calendarSpans(events).spans).toEqual([]);
 });
 it("does not hide duplicate one-day events under a misleading single bar",()=>{
  const events=[entry(dates[3]),entry(dates[4]),entry(dates[4],{id:"duplicate"}),entry(dates[5])];
  expect(calendarSpans(events).covered.size).toBe(0);expect(calendarSpans(events).spans).toEqual([]);
 });
 it("retains separate sources and statuses for true overlapping ranges",()=>{
  const {spans}=calendarSpans([entry(dates[4],{id:"a",startDate:dates[4],endDate:dates[5]}),entry(dates[4],{id:"b",startDate:dates[4],endDate:dates[5],status:"requested"})]);
  expect(spans).toHaveLength(2);expect(calendarWeeks(dates,spans)[1].lanes).toBe(2);
 });
});

it("reserves the second line for +N and splits a bar only on overflowing dates",()=>{
 const entries=dates.slice(3,8).map(d=>entry(d));
 entries.push(...dates.slice(3,8).map(d=>entry(d,{id:"second-"+d,title:"두 번째 일정"})),entry(dates[5],{id:"visit",kind:"visit",title:"심방"}));
 const group=calendarSpans(entries),week=calendarWeeks(dates,group.spans)[1];
 const visible=calendarVisibleSegments(week,entries);
 expect(visible.filter(s=>s.lane===1).map(s=>s.dates)).toEqual([dates.slice(3,5),dates.slice(6,8)]);
 expect(visible.filter(s=>s.dates.includes(dates[5]))).toHaveLength(1);
 expect(visible.filter(s=>s.dates.includes(dates[4]))).toHaveLength(2);
 expect(entries.filter(e=>e.date===dates[5])).toHaveLength(3);
});
