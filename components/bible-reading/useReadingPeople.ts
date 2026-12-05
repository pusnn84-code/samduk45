"use client";
import {useEffect,useState} from "react";
import {readingCycle} from "../../src/content/bible-reading-plan";
import type {ReadingPeopleState} from "../../src/features/bible-reading/types";
import {fetchJson} from "../../src/lib/fetch-json";
export function useReadingPeople(date:string,version:number){
 const start=readingCycle(date)[0].date;
 const [saved,setSaved]=useState<ReadingPeopleState|null>(null),[error,setError]=useState<{cycle:string;message:string}|null>(null);
 useEffect(()=>{
  const controller=new AbortController();
  void fetchJson<ReadingPeopleState>(`/api/bible-reading/participants?date=${start}`,{cache:"no-store",signal:controller.signal}).then(data=>{
   if(!controller.signal.aborted){setSaved(data);setError(null);}
  }).catch(()=>{if(!controller.signal.aborted)setError({cycle:start,message:"통독 현황을 불러오지 못했습니다."});});
  return()=>controller.abort();
 },[start,version]);
 function markCompleted(date:string,completed:boolean){
  setSaved(current=>current?{...current,ownCompletedDates:completed?[...new Set([...current.ownCompletedDates,date])]:current.ownCompletedDates.filter(d=>d!==date)}:current);
 }
 return {data:saved?.cycleStart===start?saved:null,completedDates:saved?.ownCompletedDates??null,error:error?.cycle===start?error.message:"",markCompleted};
}
