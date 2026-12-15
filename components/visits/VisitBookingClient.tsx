"use client";
import { useState } from "react";
import type { VisitDateAvailability } from "../../src/features/visits/types";
import { displayTime, entryTitle, type CalendarEntry } from "../../src/features/visits/shared-calendar-policy";
import { fetchJson } from "../../src/lib/fetch-json";
import { VisitCalendar } from "./VisitCalendar";
import { VisitRequestPanel } from "./VisitRequestPanel";
import { MinistryScheduleForm } from "./MinistryScheduleForm";
import { MinistryScheduleEditor } from "./MinistryScheduleEditor";
import { VisitEditForm } from "./VisitEditForm";
import { AdminVisitQuickDetails } from "./AdminVisitQuickDetails";
import "./schedule-fields.css";
import "./visit-quick-actions.css";

const isRepeating=(entry:CalendarEntry)=>entry.repeat==="weekly"||entry.repeat==="biweekly";
const statusNames={confirmed:"확정",requested:"대기",unavailable:"불가",completed:"완료"};
export function VisitBookingClient({requesterName,isAdmin=false,onSelectVisit,onChanged,initialDate=null,initialVisitId=null}:{requesterName:string;isAdmin?:boolean;initialDate?:string|null;initialVisitId?:string|null;onSelectVisit?:(id:string)=>void;onChanged?:()=>void}) {
 const [selectedDate,setSelectedDate]=useState<string|null>(initialDate);
 const [refreshKey,setRefreshKey]=useState(0);
 const [availability,setAvailability]=useState<VisitDateAvailability[]>([]);
 const [entries,setEntries]=useState<CalendarEntry[]>([]);
 const [form,setForm]=useState<"visit"|"ministry"|null>(null);
 const [editingId,setEditingId]=useState<string|null>(null);
 const [editingMinistry,setEditingMinistry]=useState<{id:string;entryId:string}|null>(null);
 const [detailId,setDetailId]=useState<string|null>(null);
 const [notice,setNotice]=useState("");
 const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 const available=availability.find(day=>day.date===selectedDate)?.available===true;
 function select(date:string){if(busy)return;setSelectedDate(date);setForm(null);setEditingId(null);setEditingMinistry(null);setDetailId(null);setError("");setNotice("");}
 function changed(){setRefreshKey(value=>value+1);setForm(null);setEditingId(null);setEditingMinistry(null);onChanged?.();}
 async function confirm(entry:CalendarEntry){
  if(!isAdmin||entry.kind!=="visit"||entry.status!=="requested"||busy||editingId||editingMinistry||form)return;
  setBusy(true);setError("");setNotice("");
  try{
   await fetchJson('/api/admin/visits/'+entry.id+'/confirm',{method:'POST'});
   setEntries(current=>current.map(item=>item.kind==='visit'&&item.id===entry.id?{...item,status:'confirmed'}:item));
   changed();setNotice('심방이 확정되었습니다.');
  }catch{setError('심방을 확정하지 못했습니다. 최신 신청 상태를 확인한 뒤 다시 시도해 주세요.');setRefreshKey(value=>value+1);}
  finally{setBusy(false);}
 }
 async function remove(entry:CalendarEntry) {
  if(busy||!isAdmin)return;
  const label=entry.kind==="visit"?"심방일정":"목회일정";
  const message=isRepeating(entry)?`“${entryTitle(entry)}” 반복 목회일정 전체를 삭제할까요?`:`${entry.startDate??entry.date} ${entryTitle(entry)} ${label}을 삭제할까요?`;
  if(!window.confirm(message))return;
  setBusy(true);setError("");
  try{
   if(entry.kind==="visit")await fetchJson("/api/admin/visits/"+entry.id,{method:"DELETE"});
   else {
    if(!entry.seriesId)throw new Error("MISSING_SCHEDULE_ID");
    await fetchJson("/api/admin/ministry-schedules",{method:"DELETE",headers:{"content-type":"application/json"},body:JSON.stringify({id:entry.seriesId})});
   }
   setEntries(current=>current.filter(item=>entry.kind==="visit"?item.id!==entry.id:item.seriesId!==entry.seriesId));
   changed();
  }
  catch{setError("일정을 삭제하지 못했습니다. 다시 시도해 주세요.");}finally{setBusy(false);}
 }
 async function changeStatus(entry:CalendarEntry){
  if(busy||!entry.seriesId)return;setBusy(true);setError("");
  try{await fetchJson("/api/admin/ministry-schedules",{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({id:entry.seriesId,status:entry.status==="requested"?"confirmed":"requested"})});changed();}
  catch{setError("일정 상태를 변경하지 못했습니다. 다시 시도해 주세요.");}finally{setBusy(false);}
 }
 return <div className="visit-shared-layout">
  <VisitCalendar selectedDate={selectedDate} onSelect={select} onAvailabilityChange={setAvailability} onEntriesChange={setEntries} refreshKey={refreshKey}/>
  {selectedDate&&<section className="visit-date-details" aria-label="선택한 날짜의 일정">
   <h3>{new Intl.DateTimeFormat("ko-KR",{month:"long",day:"numeric",weekday:"long",timeZone:"Asia/Seoul"}).format(new Date(selectedDate+"T00:00:00+09:00"))}</h3>
   {entries.filter(entry=>entry.date===selectedDate).map(entry=><article className="visit-event-card" key={entry.id} data-notification-target={entry.id===initialVisitId||undefined}>
    <div className="visit-event-heading"><h4>{entryTitle(entry)}</h4><i role="img" aria-label={statusNames[entry.status]} title={statusNames[entry.status]} className={`visit-status-dot is-${entry.status}`}/></div>
    <p>{displayTime(entry.time,entry.allDay)}{entry.kind==="visit"?" · 심방":isRepeating(entry)?" · "+(entry.repeat==="biweekly"?"격주 ":"매주 ")+new Intl.DateTimeFormat("ko-KR",{weekday:"long",timeZone:"Asia/Seoul"}).format(new Date(entry.startDate+"T00:00:00+09:00")):""}{isRepeating(entry)&&entry.repeatUntil?" · "+entry.repeatUntil.replaceAll("-", ". ")+"까지":""}</p>
    {entry.startDate&&entry.endDate&&entry.endDate!==entry.startDate&&<p className="schedule-date-range">{entry.startDate} ~ {entry.endDate}</p>}
    {entry.location&&<p>{entry.location}</p>}
    <div className="visit-register-actions visit-event-actions">
    {isAdmin&&entry.kind==='visit'&&<button className="text-button" type="button" disabled={busy||editingMinistry!==null} aria-expanded={detailId===entry.id} aria-controls={'visit-detail-'+entry.id} onClick={()=>setDetailId(current=>current===entry.id?null:entry.id)}>{detailId===entry.id?'상세닫기':'상세보기'}</button>}
    {isAdmin&&entry.kind==='visit'&&entry.status==='requested'&&<button className="visit-quick-confirm" type="button" disabled={busy||editingId!==null||editingMinistry!==null||form!==null} onClick={()=>void confirm(entry)}>확정</button>}
    {entry.kind==="visit"&&(isAdmin||entry.canEdit)&&<button className="text-button" type="button" disabled={busy||editingMinistry!==null} onClick={()=>{setForm(null);if(isAdmin&&onSelectVisit)onSelectVisit(entry.id);else setEditingId(entry.id);}}>{isAdmin&&onSelectVisit?"신청 관리":"수정"}</button>}
    {isAdmin&&entry.kind==="ministry"&&entry.seriesId&&<button type="button" className="text-button" disabled={busy||editingId!==null||editingMinistry!==null} onClick={()=>{setForm(null);setEditingId(null);setEditingMinistry({id:entry.seriesId!,entryId:entry.id});}}>{isRepeating(entry)?"반복 전체 수정":"수정"}</button>}
    {isAdmin&&entry.kind==="ministry"&&<button type="button" className="text-button" disabled={busy||editingMinistry!==null} onClick={()=>void changeStatus(entry)}>{entry.status==="requested"?"확정으로 변경":"대기로 변경"}{isRepeating(entry)?" (반복 전체)":""}</button>}
    {isAdmin&&<button type="button" className="text-button danger-button" disabled={busy||editingId!==null||editingMinistry!==null} onClick={()=>void remove(entry)}>{isRepeating(entry)?"반복 전체 삭제":"삭제"}</button>}
    </div>
    {isAdmin&&entry.kind==='visit'&&detailId===entry.id&&<AdminVisitQuickDetails key={entry.id} entry={entry} refreshKey={refreshKey}/>}
    {entry.kind==='visit'&&editingId===entry.id&&<VisitEditForm key={editingId} visitId={editingId} isAdmin={isAdmin} onSaved={date=>{if(date)setSelectedDate(date);changed();}} onClose={()=>{setEditingId(null);setRefreshKey(value=>value+1);}}/>}
    {isAdmin&&entry.kind==='ministry'&&editingMinistry?.entryId===entry.id&&<MinistryScheduleEditor key={editingMinistry.id} id={editingMinistry.id} onSaved={date=>{if(date)setSelectedDate(date);changed();setNotice('목회일정을 수정했습니다.');}} onClose={()=>setEditingMinistry(null)}/>}
   </article>)}
   {!entries.some(entry=>entry.date===selectedDate)&&<p className="helper-text">등록된 일정이 없습니다.</p>}
   {error&&<p role="alert" className="error-text">{error}</p>}
   {notice&&<p role="status" className="visit-action-notice">{notice}</p>}
   <div className="visit-register-actions">
    {(available||isAdmin)&&<button type="button" className="visit-form-switch" disabled={busy||editingId!==null||editingMinistry!==null} aria-pressed={form==="visit"} onClick={()=>setForm(form==="visit"?null:"visit")}>{form==="visit"&&<span className="visit-form-check" aria-hidden="true">✓</span>}{isAdmin?"심방 확정 등록":"심방 신청"}</button>}
    {isAdmin&&<button type="button" className="visit-form-switch" disabled={busy||editingId!==null||editingMinistry!==null} aria-pressed={form==="ministry"} onClick={()=>setForm(form==="ministry"?null:"ministry")}>{form==="ministry"&&<span className="visit-form-check" aria-hidden="true">✓</span>}목회일정 등록</button>}
   </div>
   {form==="visit"&&<VisitRequestPanel key={selectedDate} visitDate={selectedDate} requesterName={requesterName} isAdmin={isAdmin} dateAvailable={available||isAdmin} onClose={()=>setForm(null)} onSuccess={changed} onDateUnavailable={()=>setRefreshKey(value=>value+1)}/>}
   {form==="ministry"&&isAdmin&&<MinistryScheduleForm key={selectedDate} date={selectedDate} onSuccess={changed} onClose={()=>setForm(null)}/>}
  </section>}
 </div>;
}


