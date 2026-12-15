"use client";
import {useEffect,useState} from 'react';
import {fetchJson} from '../../src/lib/fetch-json';
import {MinistryScheduleForm,type MinistryScheduleInitial} from './MinistryScheduleForm';
export function MinistryScheduleEditor({id,onSaved,onClose}:{id:string;onSaved:(date?:string)=>void;onClose:()=>void}){
 const [schedule,setSchedule]=useState<MinistryScheduleInitial|null>(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{const controller=new AbortController();
  void fetchJson<{schedule:MinistryScheduleInitial}>('/api/admin/ministry-schedules/'+id,{cache:'no-store',signal:controller.signal})
   .then(body=>{if(!controller.signal.aborted){setSchedule(body.schedule);setError('');}})
   .catch(()=>{if(!controller.signal.aborted)setError('수정할 목회일정을 불러오지 못했습니다.');});
  return ()=>controller.abort();
 },[id,retry]);
 if(schedule)return <MinistryScheduleForm key={id} date={schedule.startDate} initial={schedule} onSuccess={onSaved} onClose={onClose}/>;
 return <section className="card" aria-label="목회일정 수정">{error?<><p role="alert">{error}</p><button type="button" className="text-button" onClick={()=>setRetry(v=>v+1)}>다시 불러오기</button></>:<p role="status">일정을 불러오는 중입니다.</p>}<button type="button" className="text-button" onClick={onClose}>닫기</button></section>;
}
