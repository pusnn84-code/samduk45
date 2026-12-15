"use client";
import {useState,type FormEvent} from "react";
import {fetchJson} from "../../src/lib/fetch-json";
import {dateDistance,validDate} from "../../src/features/visits/schedule-range";
import {ScheduleDates,ScheduleTime,ScheduleStatus} from "./ScheduleFields";
export function MinistryScheduleForm({date,onSuccess,onClose}:{date:string;onSuccess:()=>void;onClose:()=>void}){
 const [status,setStatus]=useState<"requested"|"confirmed">("confirmed");
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[start,setStart]=useState(date),[end,setEnd]=useState(date),[time,setTime]=useState("14:00"),[allDay,setAllDay]=useState(false),[repeat,setRepeat]=useState("none"),[until,setUntil]=useState(""),[multiDay,setMultiDay]=useState(false);
 function changeRepeat(next:string){
  setError("");
  if(next!=="none"){
   const interval=next==="biweekly"?14:7;
   // A long date range entered before choosing repetition means the series end.
   if(repeat==="none"&&dateDistance(start,end)>=interval){
    if(!until)setUntil(end);
    setEnd(start);setMultiDay(false);
   }else setMultiDay(end!==start);
  }
  setRepeat(next);
 }
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy)return;
  const values=Object.fromEntries(new FormData(event.currentTarget).entries());
  const eventEnd=repeat!=="none"&&!multiDay?start:end;
  const duration=dateDistance(start,eventEnd);
  if(!validDate(start)||!validDate(eventEnd)||duration<0||duration>365){setError("한 번의 일정 종료일은 시작일과 같거나 이후 날짜로 입력해 주세요.");return;}
  if(repeat!=="none"&&until&&(!validDate(until)||until<start)){setError("반복 종료일은 시작일과 같거나 이후 날짜로 입력해 주세요.");return;}
  if(repeat!=="none"&&duration>=(repeat==="biweekly"?14:7)){setError("한 번의 일정이 다음 반복일과 겹칩니다. 한 회 일정 종료일을 앞당겨 주세요.");return;}
  setBusy(true);setError("");
  try{await fetchJson("/api/admin/ministry-schedules",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({title:values.title,location:values.location,startDate:start,eventEndDate:eventEnd,allDay,time:allDay?"":time,repeat,endDate:repeat!=="none"?(until||null):null,status})});onSuccess();}
  catch{setError("일정을 저장하지 못했습니다. 입력 내용은 유지됩니다. 잠시 후 다시 시도해 주세요.");}finally{setBusy(false);}
 }
 return <form onSubmit={submit} className="card admin-form visit-ministry-form" aria-label="목회일정 등록"><h3>목회일정 등록</h3>
 <label>일정 제목<input name="title" required maxLength={120} placeholder="예: 목요전도대" disabled={busy}/></label>
 <ScheduleStatus value={status} onChange={setStatus} disabled={busy}/>
 <label>반복<select aria-label="반복" value={repeat} onChange={event=>changeRepeat(event.target.value)} disabled={busy}><option value="none">반복 안 함</option><option value="weekly">매주 같은 요일</option><option value="biweekly">격주 (2주마다)</option></select></label>
 <ScheduleDates start={start} end={end} onStart={setStart} onEnd={setEnd} disabled={busy} showEnd={repeat==="none"||multiDay} endLabel={repeat==="none"?"종료일":"한 회 일정 종료일"}/>
 {repeat!=="none"&&<>
  <label className="schedule-multi-day"><input type="checkbox" checked={multiDay} disabled={busy} onChange={event=>{setMultiDay(event.target.checked);if(!event.target.checked)setEnd(start);setError("");}}/>한 번의 일정이 여러 날 진행</label>
  <label>반복 종료일 (선택)<input aria-label="반복 종료일" type="date" min={start} value={until} onChange={event=>{setUntil(event.target.value);setError("");}} disabled={busy}/><small className="helper-text">이 날짜까지 반복합니다. 비워 두면 계속 반복합니다.</small></label>
 </>}
 <ScheduleTime required label="시간" value={time} onChange={setTime} allDay={allDay} onAllDay={setAllDay} disabled={busy}/>
 <label>장소<input name="location" maxLength={500} disabled={busy}/></label>
 {error&&<p role="alert" className="error-text">{error}</p>}
 <div className="visit-register-actions"><button className="primary-button" disabled={busy}>{busy?"저장 중…":status==="confirmed"?"확정 일정 등록":"대기 일정 등록"}</button><button className="text-button" type="button" onClick={onClose} disabled={busy}>닫기</button></div></form>;
}
