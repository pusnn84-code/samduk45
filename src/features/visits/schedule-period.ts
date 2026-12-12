export type SchedulePeriod = "오전" | "오후";

export function scheduleClockParts(value:string){
 const period=selectedSchedulePeriod(value);
 const clock=/^(\d{1,2}):([0-5]\d)$/.exec(value.trim());
 if(clock&&Number(clock[1])<24)return {period,hour:String(Number(clock[1])%12||12),minute:clock[2]};
 const korean=/^(오전|오후)\s*(\d{1,2})시(?:\s*([0-5]?\d)분)?$/.exec(value.trim());
 if(korean&&Number(korean[2])>=1&&Number(korean[2])<=12)return {period,hour:String(Number(korean[2])),minute:(korean[3]||'0').padStart(2,'0')};
 return {period,hour:'',minute:'00'};
}

export function scheduleClockValue(period:SchedulePeriod|'',hour:string,minute:string){
 if(!period)return '';
 if(!hour)return period;
 const h=Number(hour),m=Number(minute||'0');
 if(!Number.isInteger(h)||h<1||h>12||!Number.isInteger(m)||m<0||m>59)return period;
 return String(h%12+(period==='오후'?12:0)).padStart(2,'0')+':'+String(m).padStart(2,'0');
}

export function isSchedulePeriod(value: string): value is SchedulePeriod {
  return value === "오전" || value === "오후";
}

/** Display the period of a legacy time without rewriting its stored value. */
export function selectedSchedulePeriod(value: string): SchedulePeriod | "" {
  const text = value.trim();
  const korean = /^(오전|오후)(?:\s*\d|\s*$)/u.exec(text);
  if (korean) return korean[1] as SchedulePeriod;
  const clock = /^(\d{1,2}):([0-5]\d)$/u.exec(text);
  if (clock && Number(clock[1]) < 24) return Number(clock[1]) < 12 ? "오전" : "오후";
  return "";
}
