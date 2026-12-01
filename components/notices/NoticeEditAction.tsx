"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {AdminNoticeEditor} from "../admin/notices/AdminNoticeEditor";
import type {MemberNoticeDetail,AdminNoticeRow} from "../../src/features/notices/types";
import "./notice-actions.css";
import {isNoticeComplete} from "../../src/features/notices/lifecycle";
export function NoticeEditAction({notice}:{notice:MemberNoticeDetail}){
 const [completing,setCompleting]=useState(false);
 const [editing,setEditing]=useState(false),[removing,setRemoving]=useState(false),[error,setError]=useState("");const router=useRouter();
 const row:AdminNoticeRow={...notice,status:"published",createdAt:notice.publishedAt,updatedAt:notice.publishedAt,readCount:0,targetActiveUsers:0};
 async function remove(){if(removing||!window.confirm("‘"+notice.title+"’ 공지를 삭제할까요?"))return;setRemoving(true);setError("");try{const response=await fetch("/api/admin/notices/"+encodeURIComponent(notice.id),{method:"DELETE"});if(!response.ok)throw Error();router.replace("/notices");router.refresh();}catch{setError("공지를 삭제하지 못했습니다. 다시 시도해 주세요.");setRemoving(false);}}
 async function complete(){if(completing)return;setCompleting(true);setError("");try{const response=await fetch("/api/admin/notices/"+encodeURIComponent(notice.id)+"/completion",{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({completedManually:!notice.completedManually})});if(!response.ok)throw Error();router.refresh();}catch{setError("완료 상태를 변경하지 못했습니다. 다시 시도해 주세요.");}finally{setCompleting(false);}}
 return <section className="notice-inline-edit">
  {!editing?<div className="notice-action-buttons"><button type="button" className="secondary-button" disabled={completing||removing||(!notice.completedManually&&isNoticeComplete(notice))} onClick={()=>void complete()}>{completing?"저장 중…":notice.completedManually?"완료 해제":isNoticeComplete(notice)?"기한으로 완료":"완료 처리"}</button><button type="button" className="primary-button" disabled={removing} onClick={()=>{setError("");setEditing(true);}}>공지 수정</button><button type="button" className="secondary-button" disabled={removing} onClick={()=>void remove()}>{removing?"삭제 중…":"공지 삭제"}</button></div>:<AdminNoticeEditor notice={row} onCancel={()=>setEditing(false)} onSaved={()=>{setEditing(false);router.refresh();}}/>}
  {error&&<p role="alert" className="error-text">{error}</p>}
 </section>;
}
