export type NoticeLifecycle={deadline?:string|null;completedManually?:boolean;isComplete?:boolean};
export function isNoticeDate(value:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<"1900-01-01"||value>"9999-12-31")return false;const date=new Date(value+"T00:00:00Z");return !Number.isNaN(date.valueOf())&&date.toISOString().slice(0,10)===value;}
export function noticeToday(now=new Date()){return new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format(now);}
export function isNoticeComplete(notice:NoticeLifecycle,now=new Date()){return Boolean(notice.completedManually||(notice.deadline&&isNoticeDate(notice.deadline)&&notice.deadline<noticeToday(now)));}
export function noticeDeadlineLabel(deadline?:string|null){return deadline?`${Number(deadline.slice(5,7))}월 ${Number(deadline.slice(8,10))}일 마감`:"";}
