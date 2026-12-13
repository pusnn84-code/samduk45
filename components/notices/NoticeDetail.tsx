import {PastoralYearCalendar} from './PastoralYearCalendar';
import {parsePastoralCalendar} from '../../src/features/notices/pastoral-calendar';
import Link from "next/link";
import {NoticeCompletion} from "./NoticeCompletion";
import {noticeDeadlineLabel} from "../../src/features/notices/lifecycle";
import type { MemberNoticeDetail } from "../../src/features/notices/types";

function displayDate(value: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(value));
}

export function NoticeDetail({ notice, children }: { notice: MemberNoticeDetail; children?: React.ReactNode }) {
  const calendar=parsePastoralCalendar(notice.body);
  return (
    <article className="card notice-detail">
      <div className="notice-detail-heading">
        <div>
          <p className="eyebrow">공지 <NoticeCompletion notice={notice}/></p>
          <h2>{notice.title}</h2>
          <time dateTime={notice.publishedAt}>{displayDate(notice.publishedAt)}</time>
          {notice.deadline&&<p className="helper-text">{noticeDeadlineLabel(notice.deadline)}</p>}
        </div>
        <Link href="/notices" className="text-link">목록으로</Link>
      </div>
      <div className="notice-content">
        {notice.image && (
          /* The image route requires the viewer's session cookie. */
          /* eslint-disable-next-line @next/next/no-img-element */
          <img className="notice-image" src={notice.image.url} width={notice.image.width} height={notice.image.height}
            alt={`${notice.title} 첨부 이미지`} />
        )}
        {calendar?<PastoralYearCalendar events={calendar}/>:<div className="notice-body">{notice.body}</div>}
      </div>
      {children}
    </article>
  );
}
