"use client";
import { useEffect, useState } from "react";
import { api, localDateTime, message, methodLabel, type Summary } from "./client";
export function ReportHistory({ admin = false, refresh, onView, initialUnreviewed = false }: { admin?: boolean; initialUnreviewed?: boolean; refresh: number; onView: (id: string) => void }) {
  const [unreviewed,setUnreviewed]=useState(initialUnreviewed);
  const [page, setPage] = useState(1); const [data, setData] = useState<{ reports: Summary[]; total: number } | null>(null); const [error, setError] = useState("");
  useEffect(() => {
    const c = new AbortController(); let busy = false;
    async function load() {
      if (busy || c.signal.aborted) return;
      busy = true;
      try {
        const value = await api<{ reports: Summary[]; total: number }>(`/api/${admin ? "admin/" : ""}pastoral/reports?page=${page}${admin && unreviewed ? "&unreviewed=1" : ""}`, { cache: "no-store", signal: c.signal });
        if (!c.signal.aborted) { setData(value); setError(""); }
      } catch (e) { if (!c.signal.aborted) setError(message(e)); }
      finally { busy = false; }
    }
    void load();
    if (admin) return () => c.abort();
    const refreshVisible = () => { if (document.visibilityState !== "hidden") void load(); };
    const timer = window.setInterval(refreshVisible, 30000);
    window.addEventListener("focus", refreshVisible);window.addEventListener("pastoral:comments-changed",refreshVisible);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => { c.abort(); clearInterval(timer); window.removeEventListener("focus", refreshVisible);window.removeEventListener("pastoral:comments-changed",refreshVisible); document.removeEventListener("visibilitychange", refreshVisible); };
  }, [admin, page, refresh, unreviewed]);
  if(admin)return <section className="pastoral-history pastoral-admin-history">
    <header className="pastoral-reading-history-heading"><h2>전체 제출 내역 {data&&<small>{data.total}건</small>}</h2><label className="pastoral-reading-filter"><input type="checkbox" checked={unreviewed} onChange={e=>{setPage(1);setData(null);setUnreviewed(e.target.checked);}}/>미확인만 보기</label></header>
    {error&&<p className="error-text" role="alert">{error}</p>}
    {!data&&!error&&<p role="status">불러오는 중입니다.</p>}
    {data&&<>
      {!data.reports.length&&<p className="helper-text">제출된 목양지가 없습니다.</p>}
      <div className="pastoral-reading-list">{data.reports.map(report=><article className="pastoral-reading-list-card" key={report.id}>
        <div className="pastoral-reading-summary-top"><span className="pastoral-reading-kind">{report.entryKind==="meeting"?"샘모임 기록":report.entryKind==="member"?"샘원 나눔·소식":"목양지"}</span><span className={report.isReviewed?"pastoral-reading-reviewed":"pastoral-reading-pending"}>{report.isReviewed?"확인":"미확인"}</span></div>
        <h3>{report.samName.endsWith("샘")?report.samName:report.samName+"샘"} · {report.entryKind==="member"?(report.memberNames?.join(", ")||"샘원 나눔"):report.leaderName}</h3>
        <p>{localDateTime(report.submittedAt)}</p>{!!report.commentCount&&<span className="pastoral-message-badge">댓글 {report.commentCount}</span>}
        {report.submittedBy!==report.leaderName&&<p>제출자 {report.submittedBy}</p>}
        <div className="pastoral-reading-list-action"><button type="button" className="primary-button" onClick={()=>onView(report.id)} aria-label={`${report.samName} ${report.periodLabel} 목양지 보기`}>내용 보기 <span aria-hidden="true">›</span></button></div>
      </article>)}</div>
      <div className="pastoral-toolbar pastoral-reading-pagination"><button disabled={page<=1} type="button" onClick={()=>setPage(p=>p-1)}>이전</button><span>{page} / {Math.max(1,Math.ceil(data.total/20))}</span><button disabled={page*20>=data.total} type="button" onClick={()=>setPage(p=>p+1)}>다음</button></div>
    </>}
    <details className="pastoral-reading-archive"><summary>자료 보관</summary><a className="pastoral-txt" href="/api/admin/pastoral/export" download>전체 목양지 한 파일로 다운로드 (.txt)</a><p className="helper-text">제출된 전체 입력 내용을 최신순으로 보관합니다.</p></details>
  </section>;
  return <section className="card pastoral-history"><h2>{admin ? "전체 제출 내역" : "내가 제출한 목양지"}</h2>{admin && <><a className="pastoral-txt" href="/api/admin/pastoral/export" download>전체 목양지 한 파일로 다운로드 (.txt)</a><p className="helper-text">제출된 전체 목양지의 입력 내용을 최신순으로 묶습니다. 사진·첨부 원본은 각 게시물에서 받으세요.</p><label className="checkbox-row"><input type="checkbox" checked={unreviewed} onChange={e=>{setPage(1);setData(null);setUnreviewed(e.target.checked);}}/>미확인 목양지만 보기</label></>}{error && <p className="error-text" role="alert">{error}</p>}{!data && !error && <p role="status">불러오는 중입니다.</p>}{data && <>
    {!data.reports.length && <p className="helper-text">제출된 목양지가 없습니다.</p>}
    <div className="pastoral-report-list">{data.reports.map(report => <article key={report.id} className={admin ? undefined : "pastoral-member-report"}><div><strong>{report.samName}샘 · {report.entryKind==="member"?(report.memberNames?.join(", ")||"샘원 나눔"):report.leaderName}</strong>{!!report.unreadPastorMessages&&<span className="pastoral-message-badge is-new">새 메시지 {report.unreadPastorMessages}</span>}{!report.unreadPastorMessages&&!!report.commentCount&&<span className="pastoral-message-badge">댓글 {report.commentCount}</span>}{report.entryKind && <p>{report.entryKind === "meeting" ? "샘모임" : "샘원 나눔·소식"}</p>}<p>{report.periodLabel}{admin && <strong className={report.isReviewed?"pastoral-success":"pastoral-attention"}> · {report.isReviewed?"확인":"미확인"}</strong>}</p><small>{admin ? `제출자 ${report.submittedBy}` : `${methodLabel(report.method)} · 제출자 ${report.submittedBy} · ${localDateTime(report.submittedAt)}`}</small></div>{!admin && report.isReviewed && <span className="pastoral-receipt" role="status">접수 완료</span>}<div className="pastoral-row-actions"><button type="button" onClick={() => onView(report.id)} aria-label={`${report.samName} ${report.periodLabel} 목양지 보기`}>목양지 보기</button>{report.method === "form" && <a href={`/api/pastoral/reports/${report.id}/txt`} download>TXT 내려받기</a>}</div></article>)}</div>
    <div className="pastoral-toolbar"><button disabled={page <= 1} type="button" onClick={() => setPage(p => p - 1)}>이전</button><span>{page} / {Math.max(1, Math.ceil(data.total / 20))} 페이지 · {data.total}건</span><button disabled={page * 20 >= data.total} type="button" onClick={() => setPage(p => p + 1)}>다음</button></div>
  </>}</section>;
}

