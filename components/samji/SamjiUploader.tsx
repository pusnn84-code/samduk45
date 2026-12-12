"use client";
import {useState,type ChangeEvent} from 'react';
import {Content,PDF_LIMIT,type SamjiBlock} from '../../src/features/samji/policy';
import {starter,starterHash,lyrics246} from '../../src/features/samji/starter';
import {parseSamjiText,normalizeSamjiContent,emptySamjiContent} from '../../src/features/samji/parse';
import {parseWordReference} from '../../src/features/year-word/reference';
import {fetchJson} from '../../src/lib/fetch-json';
import Image from 'next/image';
import type {SamjiDocument} from '../../src/features/samji/service';
declare global{interface Window{samjiPdfText?:(file:File)=>Promise<string>;samjiPdfRead?:(file:File,options?:{skipOcr?:boolean;onProgress?:(message:string)=>void})=>Promise<{text:string;scoreImage?:string;warnings?:string[]}>}}
let loader:Promise<void>|null=null;
function loadParser(){if(window.samjiPdfText)return Promise.resolve();loader??=new Promise<void>((resolve,reject)=>{const script=document.createElement('script');script.type='module';script.src='/samji-pdf-client.mjs?v=20261213-score';script.onload=()=>resolve();script.onerror=()=>{loader=null;script.remove();reject(Error('PDF_READER_UNAVAILABLE'));};document.head.append(script);});return loader;}
export function SamjiUploader({onCreated,onClose,initial}:{onCreated:(id:string)=>void;onClose:()=>void;initial?:SamjiDocument}){
 const [file,setFile]=useState<File|null>(null),[date,setDate]=useState(initial?.date??''),[title,setTitle]=useState(initial?.title??''),[content,setContent]=useState<SamjiBlock[]>(()=>initial?structuredClone(initial.content):[]),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 function change(id:string,patch:Partial<SamjiBlock>){setContent(value=>value.map(b=>b.id===id?{...b,...patch}:b));}
 async function pick(event:ChangeEvent<HTMLInputElement>){const pdf=event.target.files?.[0];if(!pdf)return;setMessage('');if(pdf.size>PDF_LIMIT||!pdf.name.toLowerCase().endsWith('.pdf')){setMessage('3MB 이하의 PDF를 선택해 주세요.');return;}setBusy(true);setFile(pdf);
  try{const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await pdf.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');
   await loadParser();if(!window.samjiPdfRead)throw Error('PDF_READER_UNAVAILABLE');
   const source=await window.samjiPdfRead(pdf,{skipOcr:hash===starterHash,onProgress:setMessage});
   const parsed=hash===starterHash?{...structuredClone(starter),content:normalizeSamjiContent(starter.content)}:parseSamjiText(source.text,pdf.name);
   const hymn=parsed.content.find(block=>block.kind==='hymn');if(hymn&&source.scoreImage)hymn.scoreImage=source.scoreImage;
   for(const block of parsed.content){if(block.kind==='scripture'&&parseWordReference(block.text.trim())){try{const passage=await fetchJson<{word:string;reference:string}>('/api/year-word/passage?reference='+encodeURIComponent(block.text.trim()));block.text=passage.reference+'\n\n'+passage.word;}catch{/* Leave the original reference available for review. */}}}
   setDate(parsed.date);setTitle(parsed.title);setContent(parsed.content);setMessage(source.warnings?.length?source.warnings.join(' '):'자동 입력된 내용을 확인하고 필요한 부분만 수정해 주세요.');
  }catch{setDate(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()));setTitle(pdf.name.replace(/\.pdf$/i,''));setContent(emptySamjiContent());setMessage('글자를 자동으로 정리하지 못했습니다. PDF를 확인해 본문과 질문을 입력해 주세요.');}finally{setBusy(false);}
 }
 async function publish(){if((!file&&!initial)||busy)return;const parsed=Content.safeParse(content);if(!parsed.success||!date||!title.trim()){setMessage('날짜·제목·질문과 찬송가 가사를 확인해 주세요.');return;}setBusy(true);setMessage('');
  try{if(initial){const result=await fetchJson<{id:string}>('/api/samji/'+initial.id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({date,title,content:parsed.data,revision:initial.revision})});onCreated(result.id);return;}if(!file)return;const form=new FormData();form.set('pdf',file);form.set('document',JSON.stringify({id:crypto.randomUUID(),date,title,content:parsed.data}));const response=await fetch('/api/samji',{method:'POST',body:form});if(!response.ok)throw Error();const result=await response.json();onCreated(result.id);}catch(e){setMessage(e instanceof Error&&e.message==='DOCUMENT_CHANGED'?'다른 화면에서 자료가 수정되었습니다. 입력 내용을 보관한 뒤 다시 열어 주세요.':e instanceof Error&&e.message==='DOCUMENT_DATE_CONFLICT'?'같은 PDF가 해당 날짜에 이미 등록되어 있습니다. 날짜를 확인해 주세요.':initial?'수정하지 못했습니다. 내용은 그대로 남아 있습니다. 다시 시도해 주세요.':'게시하지 못했습니다. 내용은 그대로 남아 있습니다. 다시 시도해 주세요.');}finally{setBusy(false);}
 }
 return <section className="card samji-upload" aria-label={initial?"샘지 수정":"샘지 PDF 올리기"}><div className="samji-heading"><h2>{initial?"샘지 수정":"샘지 PDF 올리기"}</h2><button type="button" className="text-button" disabled={busy} onClick={onClose}>닫기</button></div>
 {!initial&&<label>PDF 선택 (3MB 이하)<input type="file" accept="application/pdf,.pdf" onChange={event=>void pick(event)} disabled={busy}/></label>}
 {busy&&<p role="status">자료를 정리하고 있습니다…</p>}{message&&<p role="status">{message}</p>}
 {(file||initial)&&<><div className="samji-meta-fields"><label>자료 날짜<input type="date" required value={date} disabled={busy} onChange={e=>setDate(e.target.value)}/></label><label>말씀 제목<input maxLength={120} value={title} disabled={busy} onChange={e=>setTitle(e.target.value)}/></label></div>
 
 {content.map((b,index)=><fieldset className="samji-edit-block" key={b.id} disabled={busy}><legend>{index+1}. {b.heading||(index===1?'마음을 여는 시간 · 질문 2':index===7?'말씀 나눔 · 질문 2':'함께 기도하기 · 기도 2')}</legend><label>{b.kind==='question'?'질문 내용':b.kind==='hymn'?'찬송가 제목':'본문'}<textarea aria-label={b.kind==='question'?'질문 내용':b.kind==='hymn'?'찬송가 제목':'본문'} rows={b.kind==='question'?3:7} value={b.text} onChange={e=>change(b.id,{text:e.target.value})}/></label>
 {b.kind==='hymn'&&<>{b.scoreImage&&<Image unoptimized src={b.scoreImage} alt="PDF에서 가져온 찬양 악보" width={700} height={970} style={{width:'100%',height:'auto'}}/>}<label>찬송가 번호<input type="number" min={1} max={645} value={b.hymnNumber??''} onChange={e=>{const n=Number(e.target.value);change(b.id,{hymnNumber:n,...(!b.lyrics&&n===246?{lyrics:lyrics246}:{})});}}/></label><label>찬송가 가사<textarea aria-label="찬송가 가사" rows={12} value={b.lyrics??''} onChange={e=>change(b.id,{lyrics:e.target.value})}/></label></>}
 </fieldset>)}
 <button type="button" className="primary-button" disabled={busy} onClick={()=>void publish()}>{initial?"수정 저장":"확인한 자료 게시하기"}</button></>}
 </section>;
}


