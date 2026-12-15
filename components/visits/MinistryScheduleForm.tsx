"use client";
import {useState,type FormEvent} from "react";
import {fetchJson} from "../../src/lib/fetch-json";
import {dateDistance,validDate} from "../../src/features/visits/schedule-range";
import {ScheduleDates,ScheduleTime,ScheduleStatus} from "./ScheduleFields";
export type MinistryScheduleInitial={id:string;title:string;startDate:string;eventEndDate:string|null;endDate:string|null;time:string;allDay:boolean;location:string;repeat:"none"|"weekly"|"biweekly";status:"requested"|"confirmed"};
export function MinistryScheduleForm({date,onSuccess,onClose,initial}:{date:string;onSuccess:(date?:string)=>void;onClose:()=>void;initial?:MinistryScheduleInitial}){
 const [status,setStatus]=useState<"requested"|"confirmed">(initial?.status??"confirmed");
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[start,setStart]=useState(initial?.startDate??date),[end,setEnd]=useState(initial?.eventEndDate??initial?.startDate??date),[time,setTime]=useState(initial?.time??"14:00"),[allDay,setAllDay]=useState(initial?.allDay??false),[repeat,setRepeat]=useState(initial?.repeat??"none"),[until,setUntil]=useState(initial?.endDate??""),[multiDay,setMultiDay]=useState(Boolean(initial?.eventEndDate&&initial.eventEndDate!==initial.startDate));
 function changeRepeat(next:MinistryScheduleInitial["repeat"]){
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
  try{await fetchJson(initial?"/api/admin/ministry-schedules/"+initial.id:"/api/admin/ministry-schedules",{method:initial?"PATCH":"POST",headers:{"content-type":"application/json"},body:JSON.stringify({title:values.title,location:values.location,startDate:start,eventEndDate:eventEnd,allDay,time:allDay?"":time,repeat,endDate:repeat!=="none"?(until||null):null,status})});onSuccess(initial&&start===initial.startDate?undefined:start);}
  catch{setError("일정을 저장하지 못했습니다. 입력 내용은 유지됩니다. 잠시 후 다시 시도해 주세요.");}finally{setBusy(false);}
 }
 return <form onSubmit={submit} className="card admin-form visit-ministry-form" aria-label={initial?"목회일정 수정":"목회일정 등록"}><h3>{initial?"목회일정 수정":"목회일정 등록"}</h3>{initial&&initial.repeat!=="none"&&<p className="helper-text">반복 일정 전체에 적용됩니다.</p>}
 <label>일정 제목<input name="title" defaultValue={initial?.title??""} required maxLength={120} placeholder="예: 목요전도대" disabled={busy}/></label>
 <ScheduleStatus value={status} onChange={setStatus} disabled={busy}/>
 <label>반복<select aria-label="반복" value={repeat} onChange={event=>changeRepeat(event.target.value as MinistryScheduleInitial["repeat"])} disabled={busy}><option value="none">반복 안 함</option><option value="weekly">매주 같은 요일</option><option value="biweekly">격주 (2주마다)</option></select></label>
 <ScheduleDates start={start} end={end} onStart={setStart} onEnd={setEnd} disabled={busy} showEnd={repeat==="none"||multiDay} endLabel={repeat==="none"?"종료일":"한 회 일정 종료일"}/>
 {repeat!=="none"&&<>
  <label className="schedule-multi-day"><input type="checkbox" checked={multiDay} disabled={busy} onChange={event=>{setMultiDay(event.target.checked);if(!event.target.checked)setEnd(start);setError("");}}/>한 번의 일정이 여러 날 진행</label>
  <label>반복 종료일 (선택)<input aria-label="반복 종료일" type="date" min={start} value={until} onChange={event=>{setUntil(event.target.value);setError("");}} disabled={busy}/><small className="helper-text">이 날짜까지 반복합니다. 비워 두면 계속 반복합니다.</small></label>
 </>}
 <ScheduleTime required label="시간" value={time} onChange={setTime} allDay={allDay} onAllDay={setAllDay} disabled={busy}/>
 <label>장소<input name="location" defaultValue={initial?.location??""} maxLength={500} disabled={busy}/></label>
 {error&&<p role="alert" className="error-text">{error}</p>}
 <div className="visit-register-actions"><button className="primary-button" disabled={busy}>{busy?"저장 중…":initial?"수정 내용 저장":status==="confirmed"?"확정 일정 등록":"대기 일정 등록"}</button><button className="text-button" type="button" onClick={onClose} disabled={busy}>닫기</button></div></form>;
}
