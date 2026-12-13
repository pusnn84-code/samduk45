import schedule from '../../../data/pastoral-calendar/2027.json' with {type:'json'};

export type PastoralEvent={start:string;end:string;title:string;holiday?:boolean};
export const PASTORAL_CALENDAR_TITLE='2027년 목회월력';
export const HOLIDAY_SOURCE='https://www.kasa.go.kr/prog/plcyBrf/brief/kor/sub01_01_04/view.do?plcyBrfNo=431';
// KASA 2027 월력요항 (2026-06-29), cross-checked with KASI calendar data.
export const HOLIDAYS_2027:PastoralEvent[]=[
 ['01-01','신정'],['02-06','설 연휴'],['02-07','설날'],['02-08','설 연휴'],['02-09','대체공휴일(설날)'],
 ['03-01','삼일절'],['05-01','노동절'],['05-03','대체공휴일(노동절)'],['05-05','어린이날'],['05-13','부처님오신날'],
 ['06-06','현충일'],['07-17','제헌절'],['07-19','대체공휴일(제헌절)'],['08-15','광복절'],['08-16','대체공휴일(광복절)'],
 ['09-14','추석 연휴'],['09-15','추석'],['09-16','추석 연휴'],['10-03','개천절'],['10-04','대체공휴일(개천절)'],
 ['10-09','한글날'],['10-11','대체공휴일(한글날)'],['12-25','성탄절'],['12-27','대체공휴일(성탄절)'],
].map(([day,title])=>({start:'2027-'+day,end:'2027-'+day,title,holiday:true}));

function validDate(value:string){
 if(!/^2027-(?:0[1-9]|1[0-2])(?:-\d{2})?$/.test(value))return false;
 if(value.length===7)return true;
 const date=new Date(value+'T00:00:00Z');return !Number.isNaN(date.valueOf())&&date.toISOString().slice(0,10)===value;
}
export function calendarBody(events:PastoralEvent[]=schedule){
 return PASTORAL_CALENDAR_TITLE+'\n\n'+events.map(e=>e.start+(e.end!==e.start?'~'+e.end:'')+' | '+e.title).join('\n');
}
/** Human-editable notice text; invalid or ordinary notices keep their normal rendering. */
export function parsePastoralCalendar(body:string):PastoralEvent[]|null{
 const lines=body.replace(/\r/g,'').trim().split('\n');
 if(lines.shift()?.trim()!==PASTORAL_CALENDAR_TITLE)return null;
 const result:PastoralEvent[]=[];
 for(const line of lines){
  if(!line.trim())continue;
  const match=/^\s*(2027-\d{2}(?:-\d{2})?)(?:\s*~\s*(2027-\d{2}-\d{2}))?\s*\|\s*(.+)\s*$/.exec(line);
  if(!match)return null;
  const [,start,range,title]=match,end=range||start;
  if(!validDate(start)||!validDate(end)||end<start||start.length!==end.length)return null;
  result.push({start,end,title:title.trim()});
 }
 return result.length?result:null;
}
export function calendarMonth(events:PastoralEvent[],month:number){
 const key='2027-'+String(month).padStart(2,'0'),seen=new Set<string>();
 return [...HOLIDAYS_2027,...events].filter(e=>{
  if(e.start.slice(0,7)>key||e.end.slice(0,7)<key)return false;
  const identity=[e.start,e.end,e.title].join('|');if(seen.has(identity))return false;seen.add(identity);return true;
 }).sort((a,b)=>{
  const aKey=a.start.length===7?a.start+'-99':a.start,bKey=b.start.length===7?b.start+'-99':b.start;
  return aKey.localeCompare(bKey)||Number(!!b.holiday)-Number(!!a.holiday);
 });
}
export function calendarDateLabel(date:string,month:number){
 if(date.length===7)return '날짜 미정';
 const weekday=['주일','월','화','수','목','금','토'][new Date(date+'T00:00:00Z').getUTCDay()];
 const [m,d]=date.slice(5).split('-').map(Number);
 return (m===month?'':m+'/')+d+'('+weekday+')';
}
export function calendarDateTone(date:string){
 if(date.length!==10)return 'weekday';
 if(HOLIDAYS_2027.some(e=>e.start===date))return 'holiday';
 const day=new Date(date+'T00:00:00Z').getUTCDay();return day===0?'sunday':day===6?'saturday':'weekday';
}

/** Complete Sunday-first weeks; month-only events never get an invented day. */
export function calendarDays(month:number):(string|null)[]{
 if(!Number.isInteger(month)||month<1||month>12)return [];
 const prefix='2027-'+String(month).padStart(2,'0');
 const offset=new Date(prefix+'-01T00:00:00Z').getUTCDay();
 const count=new Date(Date.UTC(2027,month,0)).getUTCDate();
 return Array.from({length:Math.ceil((offset+count)/7)*7},(_,index)=>{
  const day=index-offset+1;return day<1||day>count?null:prefix+'-'+String(day).padStart(2,'0');
 });
}
export function calendarDayEvents(rows:PastoralEvent[],date:string){
 return rows.filter(event=>event.start.length===10&&event.start<=date&&event.end>=date);
}
