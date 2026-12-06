"use client";
import {useEffect,useState} from 'react';
import {api,jsonBody,localDateTime,message} from './client';
import type {PastoralComment} from '../../src/features/pastoral/comments';
import './report-comments.css';
type Thread={items:PastoralComment[];hasMore:boolean;unread:number;latestPastorSeq:number|null;readThrough?:number|null};
function merge(previous:PastoralComment[],incoming:PastoralComment[]){return [...new Map([...previous,...incoming].map(item=>[item.id,item])).values()].sort((a,b)=>a.seq-b.seq);}
export function ReportComments({reportId,admin}:{reportId:string;admin:boolean}){
 const [thread,setThread]=useState<Thread|null>(null),[body,setBody]=useState(''),[draftId,setDraftId]=useState(()=>crypto.randomUUID()),[busy,setBusy]=useState(false),[error,setError]=useState(''),[reload,setReload]=useState(0);
 const url='/api/pastoral/reports/'+reportId+'/comments';
 useEffect(()=>{const controller=new AbortController();let fetching=false;
  async function load(){if(fetching||controller.signal.aborted||document.visibilityState==='hidden')return;fetching=true;try{const next=await api<Thread>(url,{cache:'no-store',signal:controller.signal});if(!controller.signal.aborted){setError('');setThread(current=>({...next,items:merge(current?.items??[],next.items),hasMore:current&&current.items.length>50?current.hasMore:next.hasMore}));}}catch(e){if(!controller.signal.aborted)setError(message(e));}finally{fetching=false;}}
  void load();const timer=window.setInterval(()=>void load(),30000);const visible=()=>void load();window.addEventListener('focus',visible);document.addEventListener('visibilitychange',visible);
  return()=>{controller.abort();clearInterval(timer);window.removeEventListener('focus',visible);document.removeEventListener('visibilitychange',visible);};
 },[url,reload]);
 function updated(){setReload(v=>v+1);window.dispatchEvent(new Event('pastoral:comments-changed'));}
 async function send(){if(!body.trim()||busy)return;setBusy(true);setError('');try{await api(url,jsonBody('POST',{id:draftId,body:body.trim()}));setBody('');setDraftId(crypto.randomUUID());updated();}catch(e){setError(e instanceof Error&&e.message==='COMMENT_RATE_LIMIT'?'잠시 후 다시 남겨 주세요.':message(e));}finally{setBusy(false);}}
 async function confirm(){if(busy||!thread?.latestPastorSeq)return;setBusy(true);setError('');try{await api(url+'/read',jsonBody('POST',{upto:thread.latestPastorSeq}));updated();}catch(e){setError(message(e));}finally{setBusy(false);}}
 async function older(){if(busy||!thread?.items.length)return;setBusy(true);setError('');try{const next=await api<Thread>(url+'?before='+thread.items[0].seq,{cache:'no-store'});setThread(current=>current?{...current,items:merge(current.items,next.items),hasMore:next.hasMore}:next);}catch(e){setError(message(e));}finally{setBusy(false);}}
 const confirmed=(item:PastoralComment)=>!!item.readAt||(thread?.readThrough??0)>=item.seq;
 return <section className="pastoral-comments" aria-label="목양지 댓글"><h3>댓글</h3>
  {error&&<p className="error-text" role="alert">{error}</p>}
  {!thread&&!error&&<p role="status">댓글을 불러오는 중입니다.</p>}
  {thread&&<>{thread.hasMore&&<button type="button" className="text-button" disabled={busy} onClick={()=>void older()}>이전 댓글</button>}
   {!thread.items.length&&<p className="helper-text">아직 댓글이 없습니다.</p>}
   <div className="pastoral-comment-list">{thread.items.map(item=><article key={item.id} className={'pastoral-comment '+(item.isPastor?'from-pastor':'from-leader')}>
    <header><strong>{item.isPastor?'목사님':'샘리더'}</strong><time>{localDateTime(item.createdAt)}</time></header><p>{item.body}</p>
    {admin&&item.isPastor&&<small className={confirmed(item)?'comment-read':'comment-unread'}>{confirmed(item)?'확인':'미확인'}</small>}
   </article>)}</div>
   {!admin&&thread.unread>0&&<button type="button" className="primary-button pastoral-comment-read" disabled={busy} onClick={()=>void confirm()}>메시지 확인</button>}
  </>}
  <label className="pastoral-comment-compose"><span>{admin?'샘리더에게 남길 메시지':'목사님께 답글'}</span><textarea aria-label={admin?'샘리더에게 남길 메시지':'목사님께 답글'} value={body} maxLength={10000} rows={3} disabled={busy} onChange={e=>{setBody(e.target.value);setDraftId(crypto.randomUUID());}}/></label>
  <div className="pastoral-comment-send"><button type="button" className="primary-button" disabled={busy||!body.trim()} onClick={()=>void send()}>{busy?'처리 중…':'댓글 남기기'}</button></div>
 </section>;
}
