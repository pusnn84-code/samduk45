import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AdminReportReading } from "../../components/pastoral/AdminReportReading";
import type { ReportForm } from "../../src/features/pastoral/policy";
vi.stubGlobal("React",React);
const empty:ReportForm={noMeeting:false,noMeetingReason:"",meetings:[],sharing:[],news:[],memberNotes:[],leaderPrayer:"",other:""};
const render=(form:ReportForm)=>renderToStaticMarkup(React.createElement(AdminReportReading,{form}));
describe("administrator in-app report reading",()=>{
  it("reads every submitted member field without a table, input, or download",()=>{
    const sharing="첫 줄\n둘째 줄 <script>예시</script>";
    const html=render({...empty,entryKind:"member",memberNotes:[{rosterId:"person",member:"가상샘원",sharing,prayer:"기도제목 전체",news:"소식 전체"}]});
    for(const text of ["가상샘원","첫 줄\n둘째 줄","&lt;script&gt;예시&lt;/script&gt;","기도제목 전체","소식 전체"])expect(html).toContain(text);
    expect(html).not.toMatch(/<table|<input|<textarea|<script>|download/);
  });
  it("shows meeting date, time, place and all selected attendees",()=>{
    const html=render({...empty,entryKind:"meeting",attendeeIds:["a","b"],meetings:[{when:"2026-11-29 19:30",place:"모임 장소",attendees:"김믿음, 이소망"}]});
    for(const text of ["2026. 11. 29","오후 7:30","모임 장소","김믿음","이소망","2명"])expect(html).toContain(text);
    expect(html).not.toContain("<table");
  });
  it("retains historical free-form dates, multiple meetings and legacy notes",()=>{
    const html=render({...empty,noMeeting:true,noMeetingReason:"과거 사유",meetings:[{when:"지난 토요일 저녁",place:"첫 장소",attendees:"김믿음 외 3명"},{when:"2026-11-22 18:00",place:"두 번째 장소",attendees:"이소망"}],sharing:[{member:"기존샘원",content:"기존 나눔·기도"}],news:[{member:"기존샘원",content:"기존 소식"}],leaderPrayer:"리더의 기도",other:"기타 기록"});
    for(const text of ["과거 사유","지난 토요일 저녁","첫 장소","두 번째 장소","김믿음 외 3명","기존 나눔·기도","기존 소식","리더의 기도","기타 기록"])expect(html).toContain(text);
    expect(html).not.toContain("4명");
  });
});
