"use client";
import {useEffect,useRef,useState} from "react";
import {MeditationIcon} from "./MeditationIcon";
export function MeditationCopyButton({text}:{text:string}){
 const [state,setState]=useState<"idle"|"copied"|"error">("idle");
 const [busy,setBusy]=useState(false);
 const locked=useRef(false),mounted=useRef(true),timer=useRef<number|null>(null);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;if(timer.current!==null)window.clearTimeout(timer.current);};},[]);
 async function copy(){
  if(locked.current)return;
  locked.current=true;setBusy(true);if(timer.current!==null)window.clearTimeout(timer.current);
  try{
   await navigator.clipboard.writeText(text);
   if(mounted.current){setState("copied");timer.current=window.setTimeout(()=>setState("idle"),2000);}
  }catch{if(mounted.current)setState("error");}
  finally{locked.current=false;if(mounted.current)setBusy(false);}
 }
 const copied=state==="copied",label=copied?"복사 완료":"복사하기";
 return <span className="meditation-copy-control">
  <button type="button" className={"meditation-icon-button meditation-copy-button"+(copied?" is-copied":"")} aria-label={label} title={label} disabled={busy} onClick={()=>void copy()}><MeditationIcon name={copied?"check":"copy"}/></button>
  {copied&&<span className="meditation-copy-status" role="status">복사했습니다.</span>}
  {state==="error"&&<span className="meditation-copy-error" role="alert">복사하지 못했습니다. 다시 눌러 주세요.</span>}
 </span>;
}
