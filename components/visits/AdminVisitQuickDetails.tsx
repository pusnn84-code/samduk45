"use client";
import {useEffect,useState} from 'react';
import type {AdminVisitRecord} from '../../src/features/visits/admin-service';
import type {CalendarEntry} from '../../src/features/visits/shared-calendar-policy';
import {displayTime} from '../../src/features/visits/shared-calendar-policy';
import {fetchJson} from '../../src/lib/fetch-json';

/** Private request fields are fetched only through the existing admin-only API. */
export function AdminVisitQuickDetails({entry,refreshKey}:{entry:CalendarEntry;refreshKey:number}){
 const [retry,setRetry]=useState(0);
 const key=`${entry.id}:${refreshKey}:${retry}`;
 const [result,setResult]=useState<{key:string;visit?:AdminVisitRecord;error?:string}|null>(null);
 useEffect(()=>{
  const controller=new AbortController();
  void fetchJson<{visit:AdminVisitRecord}>('/api/admin/visits/'+entry.id,{cache:'no-store',signal:controller.signal})
   .then(({visit})=>{if(!controller.signal.aborted)setResult({key,visit});})
   .catch(()=>{if(!controller.signal.aborted)setResult({key,error:'신청 내용을 불러오지 못했습니다.'});});
  return ()=>controller.abort();
 },[entry.id,key]);
 const current=result?.key===key?result:null;
 const visit=current?.visit;
 return <section className="visit-inline-detail" aria-label="심방 신청 상세" id={'visit-detail-'+entry.id}>
  <h5>신청 상세</h5>
  {!current&&<p role="status">신청 내용을 불러오는 중입니다.</p>}
  {current?.error&&<div role="alert"><p>{current.error}</p><button type="button" className="text-button" onClick={()=>setRetry(value=>value+1)}>다시 불러오기</button></div>}
  {visit&&<dl>
   <div><dt>대상자</dt><dd>{visit.recipientName||entry.title}</dd></div>
   <div><dt>신청자</dt><dd>{visit.requesterName}</dd></div>
   <div><dt>소속 샘</dt><dd>{visit.recipientSam||entry.sam||'미입력'}</dd></div>
   <div><dt>샘리더</dt><dd>{visit.recipientLeaderName||'미입력'}</dd></div>
   <div><dt>날짜</dt><dd>{visit.visitDate}{visit.endDate&&visit.endDate!==visit.visitDate?' ~ '+visit.endDate:''}</dd></div>
   <div><dt>시간</dt><dd>{displayTime(visit.preferredTime,visit.allDay)}</dd></div>
   <div><dt>심방 유형</dt><dd>{visit.visitType==='sam'?'샘심방':'개인심방'}</dd></div>
   <div><dt>참석자</dt><dd>{visit.attendees||'미입력'}</dd></div>
   <div><dt>장소</dt><dd>{visit.location||'미입력'}</dd></div>
   <div><dt>요청 내용</dt><dd>{visit.reason||'미입력'}</dd></div>
   <div><dt>상태</dt><dd>{visit.isUnavailable?'불가':visit.status==='requested'?'대기':visit.status==='confirmed'?'확정':visit.status==='completed'?'완료':'취소'}</dd></div>
  </dl>}
 </section>;
}
