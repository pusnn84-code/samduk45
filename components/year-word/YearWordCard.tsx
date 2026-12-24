"use client";
/* Blob PNGs are already rendered locally at export resolution. */
/* eslint-disable @next/next/no-img-element */
import {useEffect,useMemo,useRef,useState} from "react";
import type {Card,Theme} from "../../src/features/year-word/policy";
import {wordRecipient} from "../../src/features/year-word/recipient";
import {downloadWordImage,wordCardImage} from "./word-card-image";
function Icon({name}:{name:"edit"|"delete"|"save"|"share"}) {
 return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
 {name==="edit"?<path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14v6ZM12 21h9"/>:name==="delete"?<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>:name==="save"?<path d="M12 3v12m-4-4 4 4 4-4M4 17v4h16v-4"/>:<><circle cx="5" cy="12" r="3"/><circle cx="19" cy="4" r="3"/><circle cx="19" cy="20" r="3"/><path d="m8 10 8-4M8 14l8 4"/></>}
 </svg>;
}
function useCardImage(card:Card,theme:Theme|undefined,enabled:boolean){
 const [result,setResult]=useState<{file:File;url:string}|null>(null),[failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0);
 useEffect(()=>{
  if(!enabled)return;
  let active=true,url:string|undefined;
  void wordCardImage(card,theme).then(file=>{if(active){url=URL.createObjectURL(file);setResult({file,url});}}).catch(()=>{if(active)setFailed(true);});
  return()=>{active=false;if(url)URL.revokeObjectURL(url);};
 },[card,theme,enabled,attempt]);
 return {result,failed,retry:()=>{setFailed(false);setAttempt(n=>n+1);}};
}
function FullCard({card,theme,result,failed,retry,onClose}:{card:Card;theme?:Theme;result:{file:File;url:string}|null;failed:boolean;retry:()=>void;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 useEffect(()=>{const el=dialog.current,overflow=document.body.style.overflow;el?.showModal();document.body.style.overflow="hidden";return()=>{el?.close();document.body.style.overflow=overflow;};},[]);
 async function share(){
  if(!result||busy)return;setBusy(true);setMessage("");
  try{
   if(navigator.share&&navigator.canShare?.({files:[result.file]})){
    try{await navigator.share({files:[result.file],title:"올해의 말씀"});return;}
    catch(e){if((e as {name?:unknown}|null)?.name==="AbortError")return;}
   }
   downloadWordImage(result.file);setMessage("이미지를 저장했습니다.");
  }catch{setMessage("공유하지 못했습니다. 다시 시도해 주세요.");}finally{setBusy(false);}
 }
 return <dialog ref={dialog} className="year-word-dialog" aria-labelledby={"word-image-title-"+card.id} onCancel={e=>{e.preventDefault();onClose();}}>
  <header><h2 id={"word-image-title-"+card.id}>말씀카드</h2><button type="button" aria-label="말씀카드 닫기" onClick={onClose}><svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg></button></header>
  <div className="year-word-dialog-body">
   <div className="year-word-full-image">{result?<img src={result.url} alt={`${card.year}년 ${wordRecipient(card)}에게 주신 말씀. ${theme?.theme??""}. ${card.word} (${card.reference})`}/>:<p role="status">{failed?<>이미지를 불러오지 못했습니다. <button type="button" onClick={retry}>다시 불러오기</button></>:"말씀카드를 준비하고 있습니다…"}</p>}</div>
   <div id={"word-image-"+card.id} className="year-word-image-actions"><div>
    <button type="button" disabled={!result||busy} onClick={()=>{if(result){downloadWordImage(result.file);setMessage("이미지 다운로드를 시작했습니다.");}}}><Icon name="save"/>이미지 저장</button>
    <button type="button" disabled={!result||busy} onClick={()=>void share()}><Icon name="share"/>공유하기</button>
   </div>{message&&<p role="status">{message}</p>}</div>
  </div>
 </dialog>;
}
export function YearWordCard({card,theme,index,expanded,busy,onToggle,onEdit,onDelete,own=false,ownerName}:{card:Card;theme?:Theme;index:number;expanded:boolean;busy:boolean;onToggle:()=>void;onEdit?:()=>void;onDelete?:()=>void;own?:boolean;ownerName?:string}){
 const shown=useMemo(()=>wordRecipient(card)==="본인"&&ownerName?{...card,personName:ownerName}:card,[card,ownerName]);
 const verseButton=useRef<HTMLButtonElement>(null);
 const [activated,setActivated]=useState(own);
 const {result,failed,retry}=useCardImage(shown,theme,activated);
 const personal=useCardImage(shown,card.year===2027?theme:undefined,own);
 return <div className="year-word-entry"><article className={"year-word-card"+(own?" year-word-own-card":"")}>
  <div className="year-word-card-top"><div className="year-word-person"><span>{wordRecipient(shown)}</span></div>
   <div>{onEdit&&<button type="button" className="year-word-icon" aria-label={`말씀 ${index+1} 수정`} disabled={busy} onClick={onEdit}><Icon name="edit"/></button>}
   {onDelete&&<button type="button" className="year-word-icon" aria-label={`말씀 ${index+1} 삭제`} disabled={busy} onClick={onDelete}><Icon name="delete"/></button>}</div>
  </div>
  <button ref={verseButton} type="button" className="year-word-verse" aria-label={own?`${wordRecipient(shown)} 말씀카드 크게 보기`:undefined} aria-haspopup="dialog" aria-expanded={expanded} aria-controls={expanded?"word-image-"+card.id:undefined} onClick={()=>{setActivated(true);onToggle();}}>
   {own&&personal.result?<img className="year-word-own-image" src={personal.result.url} alt={`${card.year}년 ${wordRecipient(shown)}에게 주신 말씀. ${card.word} (${card.reference})`}/>:<><span className="year-word-card-text">{card.word}</span><span className="year-word-card-reference">{card.reference}</span></>}
  </button>
  {own&&!personal.result&&<p className="year-word-image-state" role="status">{personal.failed?<>말씀카드 이미지를 불러오지 못했습니다. <button type="button" onClick={personal.retry}>다시 불러오기</button></>:"말씀카드 준비 중…"}</p>}
 </article>{expanded&&<FullCard card={shown} theme={theme} result={result} failed={failed} retry={retry} onClose={()=>{onToggle();requestAnimationFrame(()=>verseButton.current?.focus({preventScroll:true}));}}/>}</div>;
}
