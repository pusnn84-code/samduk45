"use client";
import {useState} from "react";
import type {FuneralHymn} from "../../src/content/funeral-hymns";
export function FuneralHymnScore({hymn}:{hymn:FuneralHymn}){
 const [zoom,setZoom]=useState(100);
 const title=`${hymn.label} · ${hymn.title}`;
 return <><h2>{title}</h2><p className="scripture-hint">{hymn.referenceLabel}</p><div className="scripture-score card">
  <div className="scripture-score-tools" role="group" aria-label="악보 확대">{[100,150,200].map(size=><button key={size} type="button" aria-pressed={zoom===size} onClick={()=>setZoom(size)}>{size===100?"화면 맞춤":size+"%"}</button>)}</div>
  <div className="scripture-score-viewport" tabIndex={0} role="region" aria-label={title+" 악보"}>
   {hymn.files.map((file,index)=>
    // eslint-disable-next-line @next/next/no-img-element
    <img key={file} src={`/api/scripture/funeral-hymn-score/${file}`} alt={`${title} 악보 ${index+1}`} style={{width:`${zoom}%`}}/>
   )}
  </div>
 </div></>;
}
