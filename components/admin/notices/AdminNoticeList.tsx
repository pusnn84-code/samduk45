"use client";

import Link from "next/link";
import {NoticeCompletion} from "../../notices/NoticeCompletion";
import {noticeDeadlineLabel} from "../../../src/features/notices/lifecycle";
import type { AdminNoticeRow, NoticeStatus } from "../../../src/features/notices/types";

export function AdminNoticeList({
  notices,
  filter,
  onFilterChange,
  onEdit,
  onDelete,
}: {
  notices: AdminNoticeRow[];
  filter: "all" | NoticeStatus;
  onFilterChange: (value: "all" | NoticeStatus) => void;
  onEdit: (notice: AdminNoticeRow) => void;
  onDelete: (notice: AdminNoticeRow) => void;
}) {
  const filtered =
    filter === "all"
      ? notices
      : notices.filter((notice) => notice.status === filter);

  return (
    <section className="card admin-section">
      <div className="section-heading">
        <h2>공지 목록</h2>
        <select
          value={filter}
          onChange={(event) =>
            onFilterChange(event.target.value as "all" | NoticeStatus)
          }
          aria-label="공지 상태 필터"
        >
          <option value="all">전체</option>
          <option value="draft">임시저장</option>
          <option value="published">발행됨</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <p className="helper-text">해당 상태의 공지가 없습니다.</p>
      ) : (
        <div className="admin-notice-list">
          {filtered.map((notice) => (
            <article className="admin-notice-row" key={notice.id}>
              <div>
                <div className="admin-notice-title-line">
                  <strong>{notice.title}</strong><NoticeCompletion notice={notice}/>
                  <span className={notice.status === "published" ? "status-pill is-success" : "status-pill"}>
                    {notice.status === "published" ? "발행됨" : "임시저장"}
                  </span>
                </div>
                {notice.deadline&&<p className="helper-text">{noticeDeadlineLabel(notice.deadline)}</p>}
                <p className="helper-text">
                  {notice.status === "published"
                    ? "전체 사용자 열람 " + notice.readCount + " / " + notice.targetActiveUsers
                    : "아직 사용자에게 공개되지 않았습니다."}
                </p>
              </div>
              <div className="header-actions">
                {notice.status === "published" && <Link className="text-button" href={`/notices/${notice.id}`}>보기 · 확인 현황</Link>}
                <button className="text-button" type="button" onClick={() => onEdit(notice)}>
                  수정
                </button>
                <button className="text-button danger-button" type="button" onClick={() => onDelete(notice)}>
                  삭제
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
