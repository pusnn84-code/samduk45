"use client";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { isPhotoName } from "../../src/features/community/refinement-policy";
import type { Attachment } from "./shared";
import "./refinement.css";

function Photo({postId,file,onOpen,eager=false,openLabel}:{postId:string;file:Attachment;onOpen?:()=>void;eager?:boolean;openLabel?:string}) {
  const [failed,setFailed]=useState(false);
  // Authenticated, bounded and re-encoded by our image endpoint.
  // eslint-disable-next-line @next/next/no-img-element
  const photo=<img src={`/api/community/posts/${postId}/files/${file.slot}/image?sha=${file.sha256}`} alt={file.name} decoding="async" loading={eager?"eager":"lazy"} draggable={false} onError={()=>setFailed(true)}/>;
  return <div className="community-photo">{failed?<div className="helper-text" role="status">사진을 표시하지 못했습니다. <button type="button" className="secondary-button" onClick={()=>setFailed(false)}>사진 다시 불러오기</button></div>:
    onOpen?<button type="button" className="community-photo-open" aria-label={openLabel??`${file.name} 크게 보기`} onClick={onOpen}>{photo}</button>:photo
  }</div>;
}
function usePhotoNavigation(count:number,initial=0) {
  const [active,setActive]=useState(initial);
  const activeRef=useRef(initial);
  const track=useRef<HTMLDivElement>(null);
  const setTrack=useCallback((element:HTMLDivElement|null)=>{track.current=element;},[]);
  const trackId=useId();
  const measuredWidth=useRef(0);
  const syncWidth=useCallback((element:HTMLDivElement)=>{
    const width=element.clientWidth;
    if(width===measuredWidth.current)return false;
    measuredWidth.current=width;
    element.scrollTo({left:activeRef.current*width,behavior:"instant"});
    return true;
  },[]);
  function select(index:number) {
    const next=Math.max(0,Math.min(count-1,index));
    activeRef.current=next;setActive(next);
    track.current?.scrollTo({left:next*track.current.clientWidth,behavior:"instant"});
  }
  useEffect(()=>{
    const element=track.current;if(!element)return;
    measuredWidth.current=element.clientWidth;
    element.scrollTo({left:activeRef.current*element.clientWidth,behavior:"instant"});
    const observer=new ResizeObserver(()=>syncWidth(element));
    observer.observe(element);
    return ()=>observer.disconnect();
  },[syncWidth]);
  function scroll(element:HTMLDivElement) {
    if(!element.clientWidth||syncWidth(element))return;
    const index=Math.max(0,Math.min(count-1,Math.round(element.scrollLeft/element.clientWidth)));
    activeRef.current=index;setActive(index);
  }
  function keyDown(event:KeyboardEvent<HTMLElement>,descendants=false) {
    if((!descendants&&event.target!==event.currentTarget)||event.altKey||event.ctrlKey||event.metaKey)return;
    const next=event.key==="ArrowRight"?activeRef.current+1:event.key==="ArrowLeft"?activeRef.current-1:event.key==="Home"?0:event.key==="End"?count-1:null;
    if(next===null)return;
    event.preventDefault();event.stopPropagation();select(next);
  }
  return {active,activeRef,track,setTrack,trackId,select,scroll,keyDown};
}
type Navigation=ReturnType<typeof usePhotoNavigation>;
function Controls({photos,nav}:{photos:Attachment[];nav:Navigation}) {
  if(photos.length<2)return null;
  return <div className="community-photo-controls">
    <button type="button" className="community-photo-arrow community-photo-previous" aria-label="이전 사진" aria-controls={nav.trackId} disabled={nav.active===0} onClick={()=>nav.select(nav.active-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>
    <div className="community-photo-dots" aria-label="사진 선택">{photos.map((file,index)=><button type="button" key={file.slot} aria-label={`${index+1}번째 사진`} aria-current={index===nav.active?"true":undefined} aria-controls={nav.trackId} onClick={()=>nav.select(index)}><span/></button>)}</div>
    <button type="button" className="community-photo-arrow community-photo-next" aria-label="다음 사진" aria-controls={nav.trackId} disabled={nav.active===photos.length-1} onClick={()=>nav.select(nav.active+1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>
  </div>;
}
function Slides({postId,photos,nav,viewer=false,onOpen}:{postId:string;photos:Attachment[];nav:Navigation;viewer?:boolean;onOpen?:()=>void}) {
  const {setTrack,trackId,active,keyDown,scroll}=nav;
  return <div ref={setTrack} id={trackId} className={viewer?"community-photo-viewer-track":"community-photo-track"} tabIndex={0} aria-label={viewer?"큰 사진 넘기기":"사진 넘기기"} onKeyDown={viewer?undefined:event=>keyDown(event)} onScroll={event=>scroll(event.currentTarget)}>
    {photos.map((file,index)=><div key={`${file.slot}-${file.sha256}`} className="community-photo-slide" role="group" aria-roledescription="사진" aria-label={`${index+1} / ${photos.length}`} aria-hidden={index!==active} inert={index!==active}>
      <Photo postId={postId} file={file} onOpen={viewer?undefined:onOpen} eager={viewer&&index===active}/>
    </div>)}
  </div>;
}
function PhotoViewer({postId,photos,initial,onClose}:{postId:string;photos:Attachment[];initial:number;onClose:(index:number)=>void}) {
  const nav=usePhotoNavigation(photos.length,initial);
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const element=dialog.current;if(!element)return;
    const previous=document.body.style.overflow;
    element.showModal();document.body.style.overflow="hidden";
    return ()=>{element.close();document.body.style.overflow=previous;};
  },[]);
  return <dialog ref={dialog} className="community-photo-viewer" aria-label="사진 크게 보기" onCancel={event=>{event.preventDefault();onClose(nav.activeRef.current);}} onKeyDown={event=>nav.keyDown(event,true)}>
    <header className="community-photo-viewer-header">
      <button type="button" className="community-photo-viewer-close" aria-label="사진 닫기" onClick={()=>onClose(nav.activeRef.current)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
      <span role="status" aria-live="polite">{nav.active+1} / {photos.length}</span><span aria-hidden="true"/>
    </header>
    <Slides postId={postId} photos={photos} nav={nav} viewer/>
    <footer className="community-photo-viewer-footer"><Controls photos={photos} nav={nav}/></footer>
  </dialog>;
}
function Gallery({postId,photos}:{postId:string;photos:Attachment[]}) {
  const [viewerOpen,setViewerOpen]=useState(false);
  const cover=useRef<HTMLDivElement>(null);
  const returnFocus=useRef(false);
  useEffect(()=>{
    if(viewerOpen||!returnFocus.current)return;
    returnFocus.current=false;
    const frame=requestAnimationFrame(()=>cover.current?.querySelector<HTMLButtonElement>(".community-photo-open")?.focus({preventScroll:true}));
    return ()=>cancelAnimationFrame(frame);
  },[viewerOpen]);
  function close(){returnFocus.current=true;setViewerOpen(false);}
  return <section className="community-photos community-photo-gallery community-photo-cover" aria-label="첨부 사진">
    <div className="community-photo-window" ref={cover}>
      <Photo postId={postId} file={photos[0]} onOpen={()=>setViewerOpen(true)} openLabel={photos.length>1?`사진 ${photos.length}장 크게 보기`:"사진 크게 보기"}/>
      {photos.length>1&&<span className="community-photo-counter" aria-hidden="true"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="13" height="13" rx="2"/><path d="M8 16v5h13V8h-5"/></svg>{photos.length}장</span>}
    </div>
    {viewerOpen&&<PhotoViewer postId={postId} photos={photos} initial={0} onClose={close}/>}
  </section>;
}
export function PostPhotos({postId,files}:{postId:string;files:Attachment[]}) {
  const photos=files.filter(file=>isPhotoName(file.name));
  if(!photos.length)return null;
  return <Gallery key={photos.map(file=>`${file.slot}-${file.sha256}`).join(":")} postId={postId} photos={photos}/>;
}
