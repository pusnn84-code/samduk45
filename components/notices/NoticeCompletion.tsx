"use client";
import "./notice-lifecycle.css";
import {useEffect,useState} from "react";
import {isNoticeComplete,type NoticeLifecycle} from "../../src/features/notices/lifecycle";
export function NoticeCompletion({notice}:{notice:NoticeLifecycle}){
 const [complete,setComplete]=useState(notice.isComplete??false);
 useEffect(()=>{const update=()=>setComplete(isNoticeComplete(notice));update();const timer=setInterval(update,30000);window.addEventListener("focus",update);document.addEventListener("visibilitychange",update);return()=>{clearInterval(timer);window.removeEventListener("focus",update);document.removeEventListener("visibilitychange",update);};},[notice]);
 return complete?<span className="notice-complete-badge">완료</span>:null;
}
