"use client";
import {useEffect,useRef,useState} from "react";
import {RELATIONS,type Card,type Relation,type Theme} from "../../src/features/year-word/policy";
import {parseWordReference} from "../../src/features/year-word/reference";
type Passage={key:string;word:string;reference:string};
export function YearWordEditor({card,themes,busy,onSave,onCancel}:{card:Card;themes:Theme[];busy:boolean;onSave:(card:Card)=>Promise<void>;onCancel:()=>void}){
 const [draft,setDraft]=useState(card),[passage,setPassage]=useState<Passage|null>(null),[message,setMessage]=useState("");
 const [loading,setLoading]=useState(false);
 const wordRevision=useRef(0),autofill=useRef(card.version===0);
 const reference=parseWordReference(draft.reference),key=reference?.key??"";
 useEffect(()=>{
  if(!key)return;
  const controller=new AbortController(),revision=wordRevision.current;
  const timer=setTimeout(()=>{
   setLoading(true);setMessage("");
   void fetch("/api/year-word/passage?reference="+encodeURIComponent(draft.reference),{signal:controller.signal,cache:"no-store"}).then(async r=>{
    if(!r.ok)throw Error(r.status===400||r.status===404?"구절을 확인해 주세요.":"말씀을 불러오지 못했습니다. 잠시 후 다시 입력해 주세요.");
    return await r.json() as Passage;
   }).then(result=>{
    if(controller.signal.aborted)return;
    setPassage(result);
    if(autofill.current&&revision===wordRevision.current){setDraft(d=>({...d,word:result.word}));autofill.current=false;}
   }).catch(e=>{if(!controller.signal.aborted)setMessage((e as Error).message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  },400);
  return()=>{clearTimeout(timer);controller.abort();};
 },[key,draft.reference]);
 function changeReference(value:string){
  if(parseWordReference(value)?.key!==key){wordRevision.current++;autofill.current=true;setPassage(null);setMessage("");setLoading(false);}
  setDraft(d=>({...d,reference:value}));
 }
 const ready=Boolean(key&&passage?.key===key);
 const legacy=card.version>0&&draft.reference===card.reference;
 const canSave=(ready||legacy)&&draft.word.trim()&&draft.reference.trim()&&(draft.relation!=="other"||draft.personName.trim());
 return <form className="year-word-editor" onSubmit={e=>{e.preventDefault();if(canSave)void onSave({...draft,word:draft.word.trim(),reference:ready?passage!.reference:draft.reference.trim()});}}>
  <h3>{card.version?"말씀 수정":"말씀카드 추가"}</h3>
  <label htmlFor="year-word-year">연도</label><select id="year-word-year" disabled={busy||card.version>0} value={draft.year} onChange={e=>setDraft({...draft,year:Number(e.target.value)})}>{themes.map(t=><option key={t.year} value={t.year}>{t.year}년</option>)}</select>
  <label htmlFor="year-word-relation">누구의 말씀인가요?</label><select id="year-word-relation" disabled={busy} value={draft.relation} onChange={e=>setDraft({...draft,relation:e.target.value as Relation})}>{RELATIONS.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
  <label htmlFor="year-word-person">이름 <small>{draft.relation==="other"?"":"선택"}</small></label><input id="year-word-person" maxLength={80} required={draft.relation==="other"} disabled={busy} value={draft.personName} onChange={e=>setDraft({...draft,personName:e.target.value})}/>
  <label htmlFor="year-word-reference">성경 구절</label><input id="year-word-reference" required maxLength={100} disabled={busy} placeholder="예: 요15:4" value={draft.reference} onChange={e=>changeReference(e.target.value)}/>
  <p className="year-word-reference-help">요15:4 · 요한복음 15장 4절 · 요 15장 4절</p>
  <p className="year-word-lookup-status" role="status">{!key&&draft.reference.trim()&&!legacy?"성경 이름과 장·절을 확인해 주세요.":message|| (key&&(!ready||loading)?"말씀을 불러오는 중…":ready?passage!.reference:"")}</p>
  <label htmlFor="year-word-text">말씀</label><textarea id="year-word-text" required maxLength={5000} rows={6} disabled={busy} value={draft.word} onChange={e=>{wordRevision.current++;autofill.current=false;setDraft({...draft,word:e.target.value});}}/>
  <div className="year-word-actions"><button type="button" className="button secondary" disabled={busy} onClick={onCancel}>취소</button><button className="button" disabled={busy||!canSave}>{busy?"저장 중…":"확인"}</button></div>
 </form>;
}
