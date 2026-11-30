import type { ReportForm } from "../../src/features/pastoral/policy";

function ReadingField({label,value}:{label:string;value:string}) {
  if(!value.trim())return null;
  return <section className="pastoral-reading-card"><h4>{label}</h4><p>{value}</p></section>;
}
export function AdminReportReading({form}:{form:ReportForm}) {
  const meetings=form.meetings.filter(row=>row.when.trim()||row.place.trim()||row.attendees.trim());
  const sharing=form.sharing.filter(row=>row.member.trim()||row.content.trim());
  const news=form.news.filter(row=>row.member.trim()||row.content.trim());
  const notes=form.memberNotes??[];
  return <div className="pastoral-admin-reading">
    {form.noMeeting&&<ReadingField label="이번 기간 샘모임 없음" value={form.noMeetingReason||"기록 없음"}/>}
    {meetings.map((meeting,index)=>{
      const dateTime=/^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?$/.exec(meeting.when.trim());
      const time=dateTime?.[2];
      const hour=Number(time?.slice(0,2));
      const clock=time&&hour<24&&Number(time.slice(3))<60?`${hour>=12?"오후":"오전"} ${hour%12||12}:${time.slice(3)}`:time;
      const attendees=meeting.attendees.split(/[,，\n]+/).map(name=>name.trim()).filter(Boolean);
      return <section className="pastoral-reading-meeting" key={index} aria-label={meetings.length>1?`샘모임 ${index+1}`:"샘모임"}>
        <h3>샘모임{meetings.length>1?` ${index+1}`:""}</h3>
        <dl className="pastoral-reading-meeting-meta">
          {dateTime?<><div><dt>날짜</dt><dd>{dateTime[1].replaceAll("-",". ")}</dd></div>{dateTime[2]&&<div><dt>시간</dt><dd>{clock}</dd></div>}</>:<div className="pastoral-reading-wide"><dt>일시</dt><dd>{meeting.when||"기록 없음"}</dd></div>}
          {meeting.place&&<div className="pastoral-reading-wide"><dt>장소</dt><dd>{meeting.place}</dd></div>}
          {meeting.attendees&&<div className="pastoral-reading-wide"><dt>참석자{index===0&&form.attendeeIds?.length? <span> · {form.attendeeIds.length}명</span>:null}</dt><dd className="pastoral-reading-attendees">{attendees.map((name,i)=><span key={i}>{name}</span>)}</dd></div>}
        </dl>
      </section>;
    })}
    {notes.map((note,index)=><section className="pastoral-reading-member" key={note.rosterId||index} aria-label={`${note.member} 나눔·소식`}>
      <header><h3>{note.member||"샘원"}</h3><span>샘원 나눔·소식</span></header>
      <ReadingField label="나눔" value={note.sharing}/><ReadingField label="기도제목" value={note.prayer}/><ReadingField label="소식" value={note.news}/>
    </section>)}
    {sharing.length>0&&<section className="pastoral-reading-legacy"><h3>별도 나눔·기도제목</h3>{sharing.map((row,index)=><ReadingField key={index} label={row.member||"나눔·기도제목"} value={row.content||"기록 없음"}/>)}</section>}
    {news.length>0&&<section className="pastoral-reading-legacy"><h3>별도 샘소식</h3>{news.map((row,index)=><ReadingField key={index} label={row.member||"소식"} value={row.content||"기록 없음"}/>)}</section>}
    <ReadingField label="샘리더 기도제목" value={form.leaderPrayer}/>
    <ReadingField label="기타" value={form.other}/>
  </div>;
}
