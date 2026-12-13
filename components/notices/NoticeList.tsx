import {PASTORAL_CALENDAR_TITLE} from '../../src/features/notices/pastoral-calendar';
import Link from "next/link";
import {NoticeCompletion} from "./NoticeCompletion";
import {noticeDeadlineLabel} from "../../src/features/notices/lifecycle";
import "./pinned-plan.css";
import type { MemberNoticeSummary } from "../../src/features/notices/types";

function displayDate(value: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

export function NoticeList({
  notices,
}: {
  notices: MemberNoticeSummary[];
}) {
  const calendars=notices.filter(notice=>notice.title.trim()===PASTORAL_CALENDAR_TITLE);
  const ordinary=notices.filter(notice=>notice.title.trim()!==PASTORAL_CALENDAR_TITLE);
  return (
    <section className="card notice-list" aria-label="공지 목록">
      <Link className="notice-list-row notice-list-row-pinned" href="/notices/ministry-plan" prefetch={false}>
        <span className="notice-title-line"><span className="notice-pinned-badge">고정</span><strong>2027 사역안내</strong></span>
        <span className="notice-pinned-arrow" aria-hidden="true">›</span>
      </Link>
      {calendars.map(notice=><Link key={notice.id} className={"notice-list-row notice-list-row-pinned"+(notice.isUnread?" is-unread":"")} href={`/notices/${notice.id}`} prefetch={false}><span className="notice-title-line"><span className="notice-pinned-badge">고정</span><strong>{notice.title}</strong></span><span className="notice-pinned-arrow" aria-hidden="true">›</span></Link>)}
      {ordinary.map((notice) => (
        <Link
          className={notice.isUnread ? "notice-list-row is-unread" : "notice-list-row"}
          href={`/notices/${notice.id}`}
          prefetch={false}
          key={notice.id}
        >
          <span className="notice-title-line">
            <NoticeCompletion notice={notice}/>
            {notice.isUnread && <strong className="notice-new-badge">NEW</strong>}
            <strong>{notice.title}</strong>
          </span>
          <time dateTime={notice.publishedAt}>
            {displayDate(notice.publishedAt)}{notice.deadline&&" · "+noticeDeadlineLabel(notice.deadline)}
          </time>
        </Link>
      ))}
    </section>
  );
}
