"use client";
import {COMMUNITY_2027} from "../../src/content/community-2027";
import {AutumnComments} from "./AutumnComments";
import {AutumnPagination} from "./AutumnPagination";
import {useCallback,useEffect,useRef,useState} from "react";
import {fetchJson} from "../../src/lib/fetch-json";
import type {AutumnCard,AutumnOverview,AutumnPage,AutumnSam} from "../../src/features/autumn-light/types";
import {autumnStatusLabels} from "../../src/features/autumn-light/policy";
import {CardShareActions} from "./CardShareActions";
import {PrayerReaction} from "./PrayerReaction";
import {AutumnSamPicker,AutumnRegistration,AutumnEditor} from "./AutumnForms";
import "./autumn-light.css";

function Status({card}:{card:AutumnCard}){const labels=autumnStatusLabels(card);return labels.length?<div className="autumn-badges">{labels.map(s=><span key={s}>{s}</span>)}</div>:null;}
function PersonCard({card,onOpen,onUpdated,compact=false}:{card:AutumnCard;onOpen:(id:string)=>void;onUpdated:(card:AutumnCard)=>void;compact?:boolean}){
 return <div className="autumn-person"><article className={"autumn-person-card"+(compact?" is-compact":"")}><header><div>{compact?<button type="button" className="autumn-person-name" onClick={()=>onOpen(card.id)}>{card.name}<span aria-hidden="true">›</span></button>:<h2>{card.name}</h2>}<p className="autumn-person-meta">{card.samName} · {card.authorName}</p></div>{!compact&&card.canEdit&&<button type="button" className="text-button" onClick={()=>onOpen(card.id)}>관리</button>}</header><Status card={card}/>{!compact&&<h3>이 마음으로 함께 기도해 주세요</h3>}<p className="autumn-prayer-text">{card.prayer}</p></article><div className="autumn-card-actions"><PrayerReaction card={card} onUpdated={onUpdated}/><CardShareActions card={card}/></div><AutumnComments card={card} onUpdated={onUpdated}/></div>;
}
function Detail({id,sams,isAdmin,onClose,onUpdated}:{id:string;sams:AutumnSam[];isAdmin:boolean;onClose:()=>void;onUpdated:(card:AutumnCard)=>void}){
 const ref=useRef<HTMLDialogElement>(null);const [card,setCard]=useState<AutumnCard|null>(null),[editing,setEditing]=useState(false),[error,setError]=useState("");
 useEffect(()=>{ref.current?.showModal();const c=new AbortController();void fetchJson<{card:AutumnCard}>(`/api/autumn-light/cards/${id}`,{cache:"no-store",signal:c.signal}).then(d=>setCard(d.card)).catch(()=>{if(!c.signal.aborted)setError("기도카드를 불러오지 못했습니다.")});return()=>c.abort()},[id]);
 return <dialog ref={ref} className="autumn-detail" onCancel={e=>{e.preventDefault();onClose()}} onClose={onClose}><header className="autumn-dialog-heading"><h2>{editing?"기도카드 관리":"기도카드"}</h2><button type="button" onClick={onClose} aria-label="기도카드 닫기">×</button></header>{error&&<p role="alert" className="error-text">{error}</p>}{!card&&!error&&<p role="status">불러오는 중…</p>}{card&&(editing?<AutumnEditor card={card} sams={sams} isAdmin={isAdmin} onUpdated={updated=>{setCard(updated);setEditing(false);onUpdated(updated)}}/>:<><PersonCard card={card} onOpen={()=>setEditing(true)} onUpdated={updated=>{setCard(updated);onUpdated(updated)}}/>{card.canEdit&&<button type="button" className="text-button" onClick={()=>setEditing(true)}>수정{isAdmin?" · 현황 관리":""}</button>}</>)}</dialog>;
}
export function AutumnLight({user,initialCardId=null}:{user:{displayName:string;role:"member"|"admin"};initialCardId?:string|null}){
 const listHeading=useRef<HTMLHeadingElement>(null);
 const [overview,setOverview]=useState<AutumnOverview|null>(null),[mode,setMode]=useState<"today"|"all"|"register">("today"),[error,setError]=useState(""),[retry,setRetry]=useState(0),[openId,setOpenId]=useState<string|null>(initialCardId);
 const [village,setVillage]=useState(""),[query,setQuery]=useState(""),[q,setQ]=useState(""),[page,setPage]=useState(0),[list,setList]=useState<AutumnPage|null>(null),[listError,setListError]=useState(""),[revision,setRevision]=useState(0);
 useEffect(()=>{const controller=new AbortController();let busy=false;async function load(){if(busy||controller.signal.aborted||document.visibilityState==="hidden")return;busy=true;try{const value=await fetchJson<AutumnOverview>("/api/autumn-light",{cache:"no-store",signal:controller.signal});if(!controller.signal.aborted){setOverview(value);setError("")}}catch{if(!controller.signal.aborted)setError("기도카드를 불러오지 못했습니다.")}finally{busy=false}}
 void load();const timer=window.setInterval(()=>void load(),60000);window.addEventListener("focus",load);document.addEventListener("visibilitychange",load);return()=>{controller.abort();clearInterval(timer);window.removeEventListener("focus",load);document.removeEventListener("visibilitychange",load)}},[retry]);
 useEffect(()=>{const next=query.trim();if(next===q)return;const timer=setTimeout(()=>{setQ(next);setPage(0);setList(null)},250);return()=>clearTimeout(timer)},[query,q]);
 useEffect(()=>{if(mode!=="all")return;const controller=new AbortController();let busy=false;async function load(){if(busy||controller.signal.aborted||document.visibilityState==="hidden")return;busy=true;try{const p=new URLSearchParams({page:String(page),q});if(village)p.set("village",village);const data=await fetchJson<AutumnPage>("/api/autumn-light/cards?"+p,{cache:"no-store",signal:controller.signal});if(!controller.signal.aborted){setList(data);setListError("")}}catch{if(!controller.signal.aborted)setListError("목록을 불러오지 못했습니다.")}finally{busy=false}}
 void load();const timer=window.setInterval(()=>void load(),30000);window.addEventListener("focus",load);return()=>{controller.abort();clearInterval(timer);window.removeEventListener("focus",load)}},[mode,page,q,village,revision]);
 const updated=useCallback((card:AutumnCard)=>{setOverview(previous=>previous?{...previous,card:previous.card?.id===card.id?card:previous.card}:previous);setList(previous=>previous?{...previous,cards:previous.cards.map(c=>c.id===card.id?card:c)}:previous)},[]);
 function changePage(next:number){if(!list||next===page||next<0||next>=Math.ceil(list.total/20))return;setPage(next);setList(null);setListError("");listHeading.current?.scrollIntoView({block:"start",behavior:"smooth"});}
 function changeVillage(value:string){setVillage(value);setPage(0);setList(null)}
 return <main className="autumn-light"><header className="autumn-feature-heading"><div><p className="eyebrow">{COMMUNITY_2027.year} · {COMMUNITY_2027.motto}</p><h2>가을빛축제</h2></div><nav className="autumn-tabs" aria-label="가을빛축제 메뉴"><button type="button" aria-pressed={mode==="today"} onClick={()=>setMode("today")}>오늘의 기도</button><button type="button" aria-pressed={mode==="all"} onClick={()=>setMode("all")}>전체 기도카드</button></nav></header>
 {error&&<div role="alert"><p className="error-text">{error}</p><button type="button" className="text-button" onClick={()=>setRetry(v=>v+1)}>다시 확인</button></div>}
 {!overview&&!error&&<p role="status">기도카드를 불러오는 중입니다.</p>}
 {overview&&<>
 {mode==="today"&&<><section className="autumn-mission"><h3>한 번의 초청을 넘어,<br/>지속적인 사랑과 관계로</h3><p>이미 시작된 관계를, 기도로 이어갑니다.</p></section>{overview.card?<PersonCard card={overview.card} onOpen={setOpenId} onUpdated={updated}/>:<p className="card empty-state">아직 등록된 기도카드가 없습니다.</p>}<p className="autumn-tagline">매일 한 사람, 공동체가 함께 기도합니다.</p></>}
 {mode==="all"&&<section><div className="autumn-list-heading"><h3 ref={listHeading}>전체 기도카드{list&&<small> {list.total}</small>}</h3><button type="button" className="primary-button compact-button" onClick={()=>setMode("register")}>＋ 새 태신자 등록</button></div><label className="autumn-search"><span className="sr-only">이름·작성자 검색</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="이름 · 작성자 검색" maxLength={120}/></label><AutumnSamPicker sams={overview.sams} village={village} samId="" includeAll villageOnly onVillage={changeVillage} onSam={()=>{}}/>{listError&&<p role="alert" className="error-text">{listError}</p>}{!list&&!listError&&<p role="status">불러오는 중…</p>}<div className="autumn-list">{list?.cards.map(card=><PersonCard key={card.id} card={card} compact onOpen={setOpenId} onUpdated={updated}/>)}</div>{list?.cards.length===0&&<p className="card empty-state">해당하는 기도카드가 없습니다.</p>}{list&&<AutumnPagination page={page} total={list.total} onPageChange={changePage}/>}</section>}
 <div hidden={mode!=="register"}><button type="button" className="text-button" onClick={()=>setMode("all")}>‹ 전체 기도카드</button><AutumnRegistration sams={overview.sams} authorName={user.displayName} onRegistered={card=>{setMode("all");setVillage(String(card.village));setQuery("");setQ("");setPage(0);setList(null);setRevision(v=>v+1);setOpenId(card.id)}}/></div>
 {openId&&<Detail key={openId} id={openId} sams={overview.sams} isAdmin={user.role==="admin"} onClose={()=>setOpenId(null)} onUpdated={card=>{updated(card);setRevision(v=>v+1)}}/>}
 </>}
 </main>;
}

