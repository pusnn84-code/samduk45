"use client";
import {useEffect,useRef,useState} from "react";
import type {Card,Theme,YearWordData} from "../../src/features/year-word/policy";
import {preparePhoto} from "./photo";
import "./year-word.css";
type Draft=Card&{photo:File|null};
function Icon({name}:{name:"upload"|"edit"|"delete"}){return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{name==="upload"?<><path d="M12 16V3m-4 4 4-4 4 4M4 15v6h16v-6"/></>:name==="edit"?<><path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14v6ZM12 21h9"/></>:<><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/></>}</svg>;}
const errorText=(code:string)=>code==="CONFLICT"?"다른 화면에서 변경되었습니다. 새로고침 후 다시 확인해 주세요.":code==="TOO_MANY_REQUESTS"?"잠시 후 다시 저장해 주세요.":code==="YEAR_NOT_READY"?"이 연도의 공통 말씀이 아직 등록되지 않았습니다.":"저장하지 못했습니다. 입력 내용과 연결을 확인해 주세요.";
async function response<T>(request:Promise<Response>):Promise<T>{const r=await request,data=await r.json();if(!r.ok)throw Error(errorText(data.code));return data;}
export function YearWordWorkspace(){
 const [data,setData]=useState<YearWordData|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[history,setHistory]=useState(false);
 const [draft,setDraft]=useState<Draft|null>(null),[preview,setPreview]=useState(""),[ocr,setOcr]=useState(""),[theme,setTheme]=useState<Theme|null>(null);
 const upload=useRef<HTMLInputElement>(null),recognition=useRef<AbortController|null>(null),revision=useRef(0),requestNumber=useRef(0);
 async function load(year?:number){const n=++requestNumber.current;try{const result=await response<YearWordData>(fetch("/api/year-word"+(year?"?year="+year:""),{cache:"no-store"}));if(n===requestNumber.current){setData(result);setError("");}}catch(e){if(n===requestNumber.current)setError((e as Error).message);}}
 useEffect(()=>{let active=true;void response<YearWordData>(fetch("/api/year-word",{cache:"no-store"})).then(result=>{if(active)setData(result);}).catch(e=>{if(active)setError((e as Error).message);});return()=>{active=false;recognition.current?.abort();};},[]);
 useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview);},[preview]);
 function close(){recognition.current?.abort();revision.current++;setDraft(null);setOcr("");setPreview("");}
 async function choose(file:File){
  if(!data)return;setBusy(true);setError("");recognition.current?.abort();
  const token=++revision.current;
  try{const photo=await preparePhoto(file);if(token!==revision.current)return;
   setPreview(URL.createObjectURL(photo));setDraft({id:crypto.randomUUID(),year:data.year,word:"",reference:"",version:0,photo});setOcr("사진의 말씀을 읽고 있습니다…");
   const controller=new AbortController();recognition.current=controller;
   void import("./ocr").then(m=>m.recognizePhoto(photo,controller.signal)).then(result=>{
    if(token===revision.current&&!controller.signal.aborted){setDraft(d=>d?{...d,word:d.word||result.word,reference:d.reference||result.reference}:d);setOcr("말씀과 성경 구절을 확인해 주세요.");}
   }).catch(()=>{if(token===revision.current&&!controller.signal.aborted)setOcr("말씀과 성경 구절을 아래에 입력해 주세요.");});
  }catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 async function save(event:React.FormEvent){event.preventDefault();if(!draft)return;recognition.current?.abort();revision.current++;setBusy(true);setError("");
  try{const form=new FormData();const {photo,...card}=draft;form.set("card",JSON.stringify(card));if(photo)form.set("photo",photo);
   await response(fetch("/api/year-word",{method:"POST",body:form}));close();await load(draft.year);
  }catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 async function remove(card:Card){if(!window.confirm("이 말씀카드를 삭제할까요?"))return;setBusy(true);try{await response(fetch("/api/year-word/"+card.id,{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({version:card.version})}));await load(card.year);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 const common=data?.themes.find(t=>t.year===data.year);
 return <section className="year-word"><header className="year-word-heading"><h2>올해의 말씀</h2><button type="button" className="year-word-upload" disabled={busy||!common} onClick={()=>upload.current?.click()}><Icon name="upload"/><span>사진 올리기</span></button><input ref={upload} hidden type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void choose(f);}}/></header>
 {error&&<p role="alert">{error} <button type="button" onClick={()=>void load(data?.year)}>다시 불러오기</button></p>}
 {!data&&!error&&<p role="status">말씀을 불러오는 중…</p>}
 {data&&<><div className="year-word-year">{data.year}년</div>
 {common?<article className="year-word-common"><small>{data.year} 목회표어</small><h3>{common.theme} {common.english&&<span lang="en">{common.english}</span>}</h3><p>{common.word}</p><small>{common.reference}</small></article>:<p>아직 이 연도의 공통 말씀이 등록되지 않았습니다.</p>}
 {draft?<form className="year-word-editor" onSubmit={save}><h3>{draft.version?"말씀 수정":"말씀카드 등록"}</h3>{preview&&<img src={preview} alt="선택한 말씀카드" width="600" height="400"/>}{ocr&&<p role="status">{ocr}</p>}
 <label>말씀<textarea aria-label="말씀" required maxLength={5000} rows={4} value={draft.word} onChange={e=>setDraft({...draft,word:e.target.value})}/></label>
 <label>성경 구절<input aria-label="성경 구절" required maxLength={100} placeholder="예: 요한복음 15:4" value={draft.reference} onChange={e=>setDraft({...draft,reference:e.target.value})}/></label>
 <div className="year-word-actions"><button type="button" className="button secondary" disabled={busy} onClick={close}>취소</button><button className="button" disabled={busy||!draft.word.trim()||!draft.reference.trim()}>{busy?"저장 중…":"저장"}</button></div></form>:
 <>{data.cards.length?data.cards.map((card,i)=><article className="year-word-card" key={card.id}><div className="year-word-card-top"><small>{data.cards.length>1?i+1:"올해의 말씀"}</small><div><button type="button" className="year-word-icon" aria-label={`말씀 ${i+1} 수정`} disabled={busy} onClick={()=>{setDraft({...card,photo:null});setError("");}}><Icon name="edit"/></button><button type="button" className="year-word-icon" aria-label={`말씀 ${i+1} 삭제`} disabled={busy} onClick={()=>void remove(card)}><Icon name="delete"/></button></div></div><p>{card.word}</p><footer>{card.reference}</footer></article>):<div className="year-word-empty"><Icon name="upload"/><h3>아직 말씀카드 사진이 없어요</h3><p>올해 받은 말씀카드를 사진으로 남겨 주세요.</p><ol><li>말씀이 적힌 면을 밝은 곳에서 찍어 주세요.</li><li>위의 ‘사진 올리기’를 눌러 사진을 선택하세요.</li><li>말씀과 성경 구절을 확인하고 저장하세요.</li></ol></div>}
 <button type="button" className="button secondary year-word-history" aria-expanded={history} onClick={()=>setHistory(!history)}>지난 말씀 보기</button>
 {history&&<div className="year-word-years">{[...new Set([...data.history.map(h=>h.year),...data.themes.map(t=>t.year)])].sort((a,b)=>b-a).map(y=><button type="button" key={y} aria-pressed={y===data.year} onClick={()=>void load(y)}>{y}년{data.history.find(h=>h.year===y)?.count?` · ${data.history.find(h=>h.year===y)!.count}장`:""}</button>)}</div>}</>}
 {data.admin&&<details className="year-word-admin"><summary>공통 말씀 관리</summary><label>연도<input type="number" min="2000" max="2100" value={theme?.year??data.year} onChange={e=>{const year=Number(e.target.value);setTheme(data.themes.find(t=>t.year===year)??{year,theme:"",english:"",word:"",reference:"",version:0});}}/></label>
 <button type="button" className="button secondary" onClick={()=>setTheme(theme??common??{year:data.year,theme:"",english:"",word:"",reference:"",version:0})}>공통 말씀 편집</button>
 {theme&&<form onSubmit={async e=>{e.preventDefault();setBusy(true);setError("");try{await response(fetch("/api/year-word/theme",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(theme)}));const year=theme.year;setTheme(null);await load(year);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}}>
 <label>목회표어<input required maxLength={100} value={theme.theme} onChange={e=>setTheme({...theme,theme:e.target.value})}/></label><label>영문 표기<input maxLength={100} value={theme.english} onChange={e=>setTheme({...theme,english:e.target.value})}/></label><label>공통 말씀<textarea required maxLength={3000} value={theme.word} onChange={e=>setTheme({...theme,word:e.target.value})}/></label><label>성경 구절<input required maxLength={100} value={theme.reference} onChange={e=>setTheme({...theme,reference:e.target.value})}/></label><button type="submit" className="button" disabled={busy}>저장</button></form>}</details>}
 </>}
 </section>;
}
