"use client";
import {useEffect,useState} from "react";
import {BiblePassageReader} from "../scripture/BibleReader";
import type {ReadingPassage} from "../../src/features/bible-reading/passage";
import {fetchJson} from "../../src/lib/fetch-json";
import "../scripture/scripture.css";

export function InlineReadingPassage({date,busy,completed,onComplete}:{date:string;busy:boolean;completed:boolean;onComplete:()=>void}){
 const [passage,setPassage]=useState<ReadingPassage|null>(null),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  fetchJson<ReadingPassage>("/api/bible-reading/passage?date="+encodeURIComponent(date),{cache:"no-store",signal:controller.signal})
   .then(result=>{if(!controller.signal.aborted)setPassage(result);})
   .catch(()=>{if(!controller.signal.aborted)setError(true);});
  return()=>controller.abort();
 },[date,retry]);
 return <section id="reading-inline-passage" className="reading-inline-passage" aria-label="통독 본문">
  {error?<div role="alert"><p>본문을 불러오지 못했습니다.</p><button type="button" className="bible-reading-secondary" onClick={()=>{setError(false);setRetry(value=>value+1);}}>본문 다시 불러오기</button></div>
   :!passage?<p role="status">본문을 불러오는 중입니다.</p>
   :<><BiblePassageReader key={date} title={passage.title} chapters={passage.chapters} showChapters readingDate={date} hideTitle/>
   <div className="reading-inline-finish"><button type="button" className="bible-reading-primary" disabled={busy || completed} onClick={onComplete}>{completed ? "✓ 읽기 완료" : "읽기 완료"}</button></div></>}
 </section>;
}
