import type {CalendarEntry} from "./shared-calendar-policy";
export const calendarEntryKey=(entry:CalendarEntry)=>entry.kind+":"+entry.id+":"+entry.date;
export type CalendarSpan={key:string;entry:CalendarEntry;start:string;end:string;entries:CalendarEntry[]};
export type CalendarSegment={span:CalendarSpan;column:number;length:number;lane:number;dates:string[];before:boolean;after:boolean};
export type CalendarWeek={dates:(string|null)[];segments:CalendarSegment[];lanes:number};
const next=(date:string)=>new Date(Date.parse(date+"T00:00:00Z")+86400000).toISOString().slice(0,10);
export function calendarSpans(entries:CalendarEntry[]){
 const spans:CalendarSpan[]=[],covered=new Set<string>(),ranges=new Map<string,CalendarEntry[]>(),singles=new Map<string,CalendarEntry[]>();
 for(const e of entries){
  const start=e.startDate??e.date,end=e.endDate??e.date;
  if(start<end){const key=JSON.stringify([e.kind,e.seriesId??e.id,start,end,e.status,e.time,e.location]);ranges.set(key,[...(ranges.get(key)??[]),e]);}
  else if(e.kind==="ministry"&&(!e.repeat||e.repeat==="none")){
   const key=JSON.stringify([e.title,e.sam,e.time,!!e.allDay,e.location,e.status]);singles.set(key,[...(singles.get(key)??[]),e]);
  }
 }
 const add=(group:CalendarEntry[],start:string,end:string)=>{const entry=group[0];spans.push({key:calendarEntryKey(entry),entry,start,end,entries:group});for(const e of group)covered.add(calendarEntryKey(e));};
 for(const group of ranges.values())add(group,group[0].startDate??group[0].date,group[0].endDate??group[0].date);
 for(const group of singles.values()){
  const byDate=new Map<string,CalendarEntry[]>();for(const e of group)byDate.set(e.date,[...(byDate.get(e.date)??[]),e]);
  let run:CalendarEntry[]=[];
  const flush=()=>{if(run.length>1)add(run,run[0].date,run[run.length-1].date);run=[];};
  for(const [date,items] of [...byDate].sort(([a],[b])=>a.localeCompare(b))){
   if(items.length!==1){flush();continue;}
   if(run.length&&next(run[run.length-1].date)!==date)flush();
   run.push(items[0]);
  }flush();
 }
 return {spans,covered};
}
export function calendarWeeks(dates:string[],spans:CalendarSpan[]):CalendarWeek[]{
 if(!dates.length)return [];
 const cells:(string|null)[]=Array(new Date(dates[0]+"T00:00:00Z").getUTCDay()).fill(null);cells.push(...dates);while(cells.length%7)cells.push(null);
 const weeks:CalendarWeek[]=[];
 for(let i=0;i<cells.length;i+=7){
  const week:CalendarWeek={dates:cells.slice(i,i+7),segments:[],lanes:0};
  const segments=spans.flatMap(span=>{
   const visible=week.dates.filter((d):d is string=>!!d&&d>=span.start&&d<=span.end);if(!visible.length)return [];
   return [{span,column:week.dates.indexOf(visible[0])+1,length:visible.length,lane:0,dates:visible,before:span.start<visible[0],after:span.end>visible[visible.length-1]}];
  }).sort((a,b)=>a.column-b.column||b.length-a.length||a.span.key.localeCompare(b.span.key));
  const ends:number[]=[];
  for(const segment of segments){let lane=ends.findIndex(end=>end<segment.column);if(lane<0)lane=ends.length;ends[lane]=segment.column+segment.length-1;segment.lane=lane;week.segments.push(segment);}
  week.lanes=ends.length;weeks.push(week);
 }
 return weeks;
}

/** Reserve the second line for the overflow count on busy days. */
export function calendarVisibleSegments(week:CalendarWeek,entries:CalendarEntry[]):CalendarSegment[]{
 const counts=new Map<string,number>();for(const entry of entries)counts.set(entry.date,(counts.get(entry.date)??0)+1);
 return week.segments.flatMap(segment=>{
  if(segment.lane>1)return [];
  const runs:string[][]=[];let run:string[]=[];
  for(const date of segment.dates){
   if(segment.lane===0||(counts.get(date)??0)<=2)run.push(date);
   else if(run.length){runs.push(run);run=[];}
  }if(run.length)runs.push(run);
  return runs.map(dates=>({...segment,dates,column:week.dates.indexOf(dates[0])+1,length:dates.length,before:segment.span.start<dates[0],after:segment.span.end>dates[dates.length-1]}));
 });
}
