"use client";
import {useEffect,useState} from "react";
import type {Card} from "../../src/features/year-word/policy";
import {wordRecipient} from "../../src/features/year-word/recipient";
import {downloadWordImage,wordCardImage} from "./word-card-image";
function Icon({name}:{name:"edit"|"delete"|"save"|"share"}) {
 return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
 {name==="edit"?<path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14v6ZM12 21h9"/>:name==="delete"?<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>:name==="save"?<path d="M12 3v12m-4-4 4 4 4-4M4 17v4h16v-4"/>:<><circle cx="5" cy="12" r="3"/><circle cx="19" cy="4" r="3"/><circle cx="19" cy="20" r="3"/><path d="m8 10 8-4M8 14l8 4"/></>}
 </svg>;
}
function ImageActions({card}:{card:Card}){
 const [file,setFile]=useState<File|null>(null),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 useEffect(()=>{let active=true;void wordCardImage(card).then(value=>{if(active)setFile(value);}).catch(()=>{if(active)setMessage("이미지를 만들지 못했습니다. 다시 눌러 주세요.");});return()=>{active=false;};},[card]);
 async function share(){
  if(!file||busy)return;setBusy(true);setMessage("");
  try{
   if(navigator.share&&navigator.canShare?.({files:[file]})){
    try{await navigator.share({files:[file],title:"올해의 말씀"});return;}
    catch(e){if((e as {name?:unknown}|null)?.name==="AbortError")return;}
   }
   downloadWordImage(file);setMessage("공유를 사용할 수 없어 이미지를 저장했습니다.");
  }catch{setMessage("공유하지 못했습니다. 다시 시도해 주세요.");}finally{setBusy(false);}
 }
 return <div id={"word-image-"+card.id} className="year-word-image-actions">
  <div><button type="button" disabled={!file||busy} onClick={()=>{if(file){downloadWordImage(file);setMessage("이미지 다운로드를 시작했습니다.");}}}><Icon name="save"/>이미지 저장</button>
  <button type="button" disabled={!file||busy} onClick={()=>void share()}><Icon name="share"/>공유</button></div>
  {message?<p role="status">{message}</p>:!file?<p role="status">이미지 준비 중…</p>:null}
 </div>;
}
export function YearWordCard({card,index,expanded,busy,onToggle,onEdit,onDelete}:{card:Card;index:number;expanded:boolean;busy:boolean;onToggle:()=>void;onEdit:()=>void;onDelete:()=>void}){
 return <div className="year-word-entry"><article className="year-word-card">
  <div className="year-word-card-top"><div className="year-word-person"><span>{wordRecipient(card)}</span></div>
   <div><button type="button" className="year-word-icon" aria-label={`말씀 ${index+1} 수정`} disabled={busy} onClick={onEdit}><Icon name="edit"/></button>
   <button type="button" className="year-word-icon" aria-label={`말씀 ${index+1} 삭제`} disabled={busy} onClick={onDelete}><Icon name="delete"/></button></div>
  </div>
  <button type="button" className="year-word-verse" aria-expanded={expanded} aria-controls={"word-image-"+card.id} onClick={onToggle}>
   <span className="year-word-card-text">{card.word}</span><span className="year-word-card-reference">{card.reference}</span>
  </button>
 </article>{expanded&&<ImageActions key={card.id+":"+card.version} card={card}/>}</div>;
}
