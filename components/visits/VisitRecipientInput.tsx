"use client";
import { useEffect, useState } from "react";
import { fetchJson } from "../../src/lib/fetch-json";
import { matchingPeople, type RecipientPerson } from "../../src/features/visits/schedule-range";
import "./schedule-fields.css";
export function VisitRecipientInput({onChange,disabled=false,initialName=""}:{onChange?:(value:{recipientRosterId?:string;recipientName:string})=>void;disabled?:boolean;initialName?:string}){
 const [people,setPeople]=useState<RecipientPerson[]>([]),[name,setName]=useState(initialName),[state,setState]=useState<"loading"|"ready"|"error">("loading");
 useEffect(()=>{const controller=new AbortController();void fetchJson<{people:RecipientPerson[]}>("/api/visits/people",{signal:controller.signal,cache:"no-store"}).then(body=>{setPeople(body.people);setState("ready");}).catch(()=>{if(!controller.signal.aborted)setState("error");});return()=>controller.abort();},[]);
 const matches=matchingPeople(people,name),person=matches.length===1?matches[0]:undefined;
 useEffect(()=>{onChange?.({recipientName:name,...(person?{recipientRosterId:person.id}:{})});},[name,person,onChange]);
 const status=state==="loading"?"명단 확인 중입니다.":state==="error"?"명단을 불러오지 못했습니다.":!name.trim()?"":matches.length>1?"동명이인입니다. 이름의 구분 문자도 입력해 주세요.":person?"": "명단에 없는 이름입니다.";
 return <><label>심방 대상자 이름<input name="recipientName" required maxLength={120} value={name} disabled={disabled} onChange={event=>setName(event.target.value)} placeholder="심방받는 분의 이름"/></label>
 <div className="schedule-recipient-meta"><label>소속 샘<input aria-label="소속 샘" value={person?.sam??""} readOnly placeholder="이름 확인 후 자동 표시"/></label><label>샘리더<input aria-label="샘리더" value={person?.leaderName??""} readOnly placeholder="이름 확인 후 자동 표시"/></label></div>
 {status&&<p className="schedule-recipient-status" role="status">{status}</p>}</>;
}
