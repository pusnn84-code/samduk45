"use client";
import {useState} from "react";
import {PrayerRequestWorkspace} from "../prayer-requests/PrayerRequestWorkspace";
import {QuestionsWorkspace} from "./QuestionsWorkspace";
import "./prayer-question-hub.css";
export function PrayerQuestionHub({initialId,initialTab}:{initialId:string|null;initialTab:"prayer"|"questions"}) {
 const [tab,setTab]=useState(initialTab);
 const [visited,setVisited]=useState({prayer:initialTab==="prayer",questions:initialTab==="questions"});
 function select(next:"prayer"|"questions"){setVisited(v=>({...v,[next]:true}));setTab(next);}
 return <><h2>기도제목·질문</h2><div className="prayer-question-hub-tabs" role="tablist" aria-label="기도와 질문">
 {(["prayer","questions"] as const).map(t=><button key={t} type="button" role="tab" id={`hub-tab-${t}`} aria-controls={`hub-panel-${t}`} aria-selected={tab===t} className={tab===t?"button":"button secondary"} onClick={()=>select(t)}>{t==="prayer"?"기도제목":"질문있어요"}</button>)}</div>
 <div role="tabpanel" id="hub-panel-prayer" aria-labelledby="hub-tab-prayer" hidden={tab!=="prayer"}>{visited.prayer&&<PrayerRequestWorkspace/>}</div>
 <div role="tabpanel" id="hub-panel-questions" aria-labelledby="hub-tab-questions" hidden={tab!=="questions"}>{visited.questions&&<QuestionsWorkspace initialId={initialId}/>}</div></>;
}
