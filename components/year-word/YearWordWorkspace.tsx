"use client";
import {useEffect,useRef,useState} from "react";
import {RELATIONS,type Card,type Theme,type YearWordData} from "../../src/features/year-word/policy";
import {YearWordEditor} from "./YearWordEditor";
import "./year-word.css";

function Icon({name}:{name:"edit"|"delete"}){return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{name==="edit"?<><path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14v6ZM12 21h9"/></>:<><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/></>}</svg>;}
const errorText=(code:string)=>code==="CONFLICT"?"다른 화면에서 변경되었습니다. 새로고침 후 다시 확인해 주세요.":code==="UNAUTHORIZED"?"다시 로그인해 주세요.":code==="TOO_MANY_REQUESTS"?"잠시 후 다시 저장해 주세요.":code==="YEAR_NOT_READY"?"이 연도의 공통 말씀이 아직 등록되지 않았습니다.":"저장하지 못했습니다. 입력 내용과 연결을 확인해 주세요.";
async function response<T>(request:Promise<Response>):Promise<T>{const r=await request,data=await r.json();if(!r.ok)throw Error(errorText(data.code));return data;}
function group(card:Card){return card.relation==="self"?"self":["friend","other"].includes(card.relation)?"friend":"family";}
export function YearWordWorkspace(){
 const [data,setData]=useState<YearWordData|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[history,setHistory]=useState(false);
 const [draft,setDraft]=useState<Card|null>(null),[theme,setTheme]=useState<Theme|null>(null),[filter,setFilter]=useState("all");
 const requestNumber=useRef(0);
 async function load(year?:number){const n=++requestNumber.current;try{const result=await response<YearWordData>(fetch("/api/year-word"+(year?"?year="+year:""),{cache:"no-store"}));if(n===requestNumber.current){setData(result);setError("");}}catch(e){if(n===requestNumber.current)setError((e as Error).message);}}
 useEffect(()=>{let active=true;void response<YearWordData>(fetch("/api/year-word",{cache:"no-store"})).then(result=>{if(active)setData(result);}).catch(e=>{if(active)setError((e as Error).message);});return()=>{active=false;};},[]);
 function add(){if(!data)return;setError("");setDraft({id:crypto.randomUUID(),year:data.year,word:"",reference:"",version:0,relation:"self",personName:""});}
 async function save(card:Card){setBusy(true);setError("");
  try{const form=new FormData();form.set("card",JSON.stringify(card));await response(fetch("/api/year-word",{method:"POST",body:form}));setDraft(null);setFilter("all");await load(card.year);}
  catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 async function remove(card:Card){if(!window.confirm("이 말씀카드를 삭제할까요?"))return;setBusy(true);try{await response(fetch("/api/year-word/"+card.id,{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({version:card.version})}));await load(card.year);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 const common=data?.themes.find(t=>t.year===data.year);
 const groups=new Set<string>(data?.cards.map(group)??[]);
 const activeFilter=filter==="all"||groups.has(filter)?filter:"all";
 const shown=data?.cards.filter(card=>activeFilter==="all"||group(card)===activeFilter)??[];
 return <section className="year-word"><header className="year-word-heading"><h2>올해의 말씀</h2></header>
 {error&&<p role="alert">{error} <button type="button" onClick={()=>void load(data?.year)}>다시 불러오기</button></p>}
 {!data&&!error&&<p role="status">말씀을 불러오는 중…</p>}
 {data&&<><div className="year-word-year">{data.year}년</div>
 {common?<article className="year-word-common"><small>{data.year} 목회표어</small><h3>{common.theme} {common.english&&<span lang="en">{common.english}</span>}</h3><p>{common.word}</p><small>{common.reference}</small></article>:<p>아직 이 연도의 공통 말씀이 등록되지 않았습니다.</p>}
 {draft?<YearWordEditor key={draft.id} card={draft} themes={data.themes} busy={busy} onSave={save} onCancel={()=>{setDraft(null);setError("");}}/>:
 <><div className="year-word-add"><p>{data.cards.length?"본인과 가족·지인의 말씀을 함께 남겨 보세요.":"올해 받은 말씀카드를 추가해 주세요."}</p><button type="button" className="button" disabled={busy||!common} onClick={add}>＋ 말씀카드 추가</button></div>
 {data.cards.length>0&&<div className="year-word-filters" role="group" aria-label="말씀 대상별 보기">{[["all","전체"],["self","본인"],["family","가족"],["friend","지인"]].filter(([value])=>value==="all"||groups.has(value)).map(([value,label])=><button type="button" key={value} aria-pressed={activeFilter===value} onClick={()=>setFilter(value)}>{label}</button>)}</div>}
 {shown.map((card,i)=><article className="year-word-card" key={card.id}><div className="year-word-card-top"><div className="year-word-person"><span>{card.relation==="other"?(card.personName||"기타"):RELATIONS.find(([value])=>value===card.relation)?.[1]??"본인"}</span>{card.relation!=="other"&&card.personName&&<small>{card.personName}</small>}</div><div><button type="button" className="year-word-icon" aria-label={`말씀 ${i+1} 수정`} disabled={busy} onClick={()=>{setDraft(card);setError("");}}><Icon name="edit"/></button><button type="button" className="year-word-icon" aria-label={`말씀 ${i+1} 삭제`} disabled={busy} onClick={()=>void remove(card)}><Icon name="delete"/></button></div></div><p>{card.word}</p><footer>{card.reference}</footer></article>)}
 {!shown.length&&data.cards.length>0&&<p className="year-word-no-cards">등록된 말씀이 없습니다.</p>}
 <button type="button" className="button secondary year-word-history" aria-expanded={history} onClick={()=>setHistory(!history)}>지난 말씀 보기</button>
 {history&&<div className="year-word-years">{[...new Set([...data.history.map(h=>h.year),...data.themes.map(t=>t.year)])].sort((a,b)=>b-a).map(y=><button type="button" key={y} aria-pressed={y===data.year} onClick={()=>void load(y)}>{y}년{data.history.find(h=>h.year===y)?.count?` · ${data.history.find(h=>h.year===y)!.count}장`:""}</button>)}</div>}</>}
 {data.admin&&<details className="year-word-admin"><summary>공통 말씀 관리</summary><label>연도<input type="number" min="2000" max="2100" value={theme?.year??data.year} onChange={e=>{const year=Number(e.target.value);setTheme(data.themes.find(t=>t.year===year)??{year,theme:"",english:"",word:"",reference:"",version:0});}}/></label>
 <button type="button" className="button secondary" onClick={()=>setTheme(theme??common??{year:data.year,theme:"",english:"",word:"",reference:"",version:0})}>공통 말씀 편집</button>
 {theme&&<form onSubmit={async e=>{e.preventDefault();setBusy(true);setError("");try{await response(fetch("/api/year-word/theme",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(theme)}));const year=theme.year;setTheme(null);await load(year);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}}>
 <label>목회표어<input required maxLength={100} value={theme.theme} onChange={e=>setTheme({...theme,theme:e.target.value})}/></label><label>영문 표기<input maxLength={100} value={theme.english} onChange={e=>setTheme({...theme,english:e.target.value})}/></label><label>공통 말씀<textarea required maxLength={3000} value={theme.word} onChange={e=>setTheme({...theme,word:e.target.value})}/></label><label>성경 구절<input required maxLength={100} value={theme.reference} onChange={e=>setTheme({...theme,reference:e.target.value})}/></label><button type="submit" className="button" disabled={busy}>저장</button></form>}</details>}
 </>}
 </section>;
}
