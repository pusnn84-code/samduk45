"use client";
import {useEffect,useRef,useState} from "react";
import {useRouter} from "next/navigation";
import {fetchJson} from "../../src/lib/fetch-json";

export function ReadingCompleteButton({date}:{date:string}){
 const router=useRouter(),locked=useRef(false),mounted=useRef(true);
 const [saving,setSaving]=useState(false),[error,setError]=useState("");
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 async function complete(){
  if(locked.current)return;
  locked.current=true;setSaving(true);setError("");
  try{
   await fetchJson("/api/bible-reading",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({date,completed:true})});
   if(mounted.current)router.push(`/bible-reading?date=${date}&compose=1#bible-reading-share`);
  }catch{
   if(mounted.current){locked.current=false;setSaving(false);setError("완료 체크를 저장하지 못했습니다. 다시 눌러 주세요.");}
  }
 }
 return <>
  <button type="button" className="scripture-page-link scripture-page-confirm" onClick={()=>void complete()} disabled={saving} aria-busy={saving}>읽기 완료</button>
  {error&&<p className="scripture-complete-error" role="alert">{error}</p>}
 </>;
}
