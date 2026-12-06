import { randomUUID,createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import postgres from "postgres";
import { expect,test } from "@playwright/test";
import { e2eAccounts } from "../fixtures/e2e-data";
import { seoulToday } from "../../src/features/pastoral/policy";
import { login,expectNoOverflow } from "./helpers";
test.use({serviceWorkers:"block"});
test("pastor reads both report types inline, keeps exports and review state, and other members remain forbidden",async({page},info)=>{
  test.skip(process.env.E2E_DATABASE_READY!=="1","Disposable CI DB only");
  const url=new URL(process.env.DATABASE_URL!);
  if(process.env.CI!=="true"||!["localhost","127.0.0.1"].includes(url.hostname)||url.pathname!=="/prayer_e2e")throw Error("DISPOSABLE_DATABASE_REQUIRED");
  const db=postgres(url.toString(),{ssl:"require",prepare:false,max:1});
  const samId=randomUUID(),candidate=randomUUID(),ids=[randomUUID(),randomUUID(),randomUUID()],today=seoulToday();
  let requestId="",created=false;
  const samName="918-"+samId.slice(0,6);
  const blank={noMeeting:false,noMeetingReason:"",meetings:[],sharing:[],news:[],memberNotes:[],leaderPrayer:"",other:""};
  const forms=[
    {...blank,entryKind:"member",memberNotes:[{rosterId:e2eAccounts.member.rosterId,member:"예시샘원",sharing:"앱 화면에서 읽는 나눔\n두 번째 줄도 그대로",prayer:"예시 기도제목",news:"예시 소식"}]},
    {...blank,entryKind:"meeting",attendeeIds:[e2eAccounts.admin.rosterId,e2eAccounts.member.rosterId],meetings:[{when:today+" 19:30",place:"예시 모임 장소",attendees:"예시리더, 예시샘원"}],leaderPrayer:"샘리더의 기도제목"},
    {...blank,meetings:[{when:"지난 토요일 저녁",place:"과거 첫 모임 장소",attendees:"가상가정"},{when:today+" 18:00",place:"과거 두 번째 모임 장소",attendees:"가상가정"}],sharing:[{member:"과거샘원",content:"이전 나눔·기도제목"}],news:[{member:"과거샘원",content:"이전 소식"}],other:"오래된 기타 기록"},
  ];
  try {
    const inserted=await db`insert into prayer_app.pastoral_requests(id,year,month,enabled) values(${candidate},${Number(today.slice(0,4))},${Number(today.slice(5,7))},false) on conflict(year,month) do nothing returning id`;
    created=!!inserted[0];
    requestId=(await db`select id from prayer_app.pastoral_requests where year=${Number(today.slice(0,4))} and month=${Number(today.slice(5,7))}`)[0].id;
    await db`insert into prayer_app.sams(id,name,leader_name) values(${samId},${samName},'예시리더')`;
    for(let i=0;i<ids.length;i++)await db`insert into prayer_app.pastoral_reports(id,request_id,sam_id,author_user_id,sam_name,village,leader_name,submitted_by,written_date,method,form,files,fingerprint,submitted_at)
      values(${ids[i]},${requestId},${samId},${e2eAccounts.admin.userId},${samName},'918','예시리더','예시리더',${today},'form',${db.json(forms[i])},'[]'::jsonb,${createHash("sha256").update(ids[i]).digest("hex")},now())`;
    await page.setViewportSize({width:360,height:800});await login(page,"admin");
    const downloads:string[]=[];page.on("request",r=>{if(/\/(txt|export)(?:\?|$)/.test(r.url()))downloads.push(r.url());});
    await page.goto("/admin/pastoral-reports");
    await expect(page.locator(".pastoral-admin-settings:visible")).not.toHaveAttribute("open");
    const row=page.locator(".pastoral-reading-list-card:visible").filter({hasText:samName}).filter({hasText:"샘원 나눔·소식"});
    await expect(row.locator("h3")).toContainText("예시샘원");await expect(row.locator("h3")).not.toContainText("예시리더");await expect(row).toContainText("미확인");await row.getByRole("button",{name:/목양지 보기/}).click();
    const detail=page.locator(".pastoral-admin-detail:visible");
    await expect(detail.locator(".pastoral-reading-pending")).toHaveText("미확인");expect((await(await page.request.get("/api/pastoral/reports/"+ids[0])).json()).report.isReviewed).toBe(false);
    for(const text of ["앱 화면에서 읽는 나눔","두 번째 줄도 그대로","예시 기도제목","예시 소식"])await expect(detail).toContainText(text);
    await expect(detail.locator(".pastoral-admin-reading table,.pastoral-admin-reading textarea,.pastoral-admin-reading input")).toHaveCount(0);expect(downloads).toEqual([]);
    await expectNoOverflow(page);await page.screenshot({path:info.outputPath("admin-report-member-360.png"),fullPage:true});
    await detail.locator(".pastoral-report-more>summary").click();
    await expect(detail.getByRole("button",{name:"목양지 수정",exact:true})).toBeVisible();
    await expect(detail.getByRole("button",{name:"목양지 삭제",exact:true})).toBeVisible();
    const downloadEvent=page.waitForEvent("download");await detail.getByRole("link",{name:"입력 내용 TXT 내려받기",exact:true}).click();
    const download=await downloadEvent;expect(download.suggestedFilename()).toMatch(/\.txt$/);
    const saved=await readFile((await download.path())!,"utf8");expect(saved).toContain("예시 기도제목");expect(saved).toContain("예시 소식");
    await detail.locator(".pastoral-report-more>summary").click();
    await detail.getByRole("button",{name:"목록으로",exact:true}).click();await expect(row.locator(".pastoral-reading-pending")).toHaveText("미확인");await row.getByRole("button",{name:/목양지 보기/}).click();await detail.getByRole("button",{name:"확인",exact:true}).click();await expect(detail.locator(".pastoral-reading-reviewed")).toHaveText("확인");await detail.getByRole("button",{name:"목록으로",exact:true}).click();
    await expect(page.locator(".pastoral-reading-list-card:visible").filter({hasText:samName}).filter({hasText:"샘원 나눔·소식"}).locator(".pastoral-reading-reviewed")).toBeVisible();
    await page.locator(".pastoral-reading-list-card:visible").filter({hasText:samName}).filter({hasText:"샘모임 기록"}).getByRole("button",{name:/목양지 보기/}).click();
    for(const text of ["오후 7:30","예시 모임 장소","예시리더","예시샘원","2명","샘리더의 기도제목"])await expect(detail).toContainText(text);
    await expectNoOverflow(page);await page.screenshot({path:info.outputPath("admin-report-meeting-360.png"),fullPage:true});
    await page.goto("/admin/pastoral-reports?id="+ids[2]);
    for(const text of ["지난 토요일 저녁","과거 첫 모임 장소","과거 두 번째 모임 장소","이전 나눔·기도제목","이전 소식","오래된 기타 기록"])await expect(detail).toContainText(text);
    await page.setViewportSize({width:1280,height:900});await expectNoOverflow(page);
    await login(page,"member");
    expect((await page.request.get("/api/pastoral/reports/"+ids[0])).status()).toBe(403);
    expect((await page.request.get("/api/admin/pastoral/reports")).status()).toBe(403);
  }finally{
    for(const id of ids)await db`delete from prayer_app.pastoral_reports where id=${id}`;
    await db`delete from prayer_app.sams where id=${samId}`;
    if(created&&requestId)await db`delete from prayer_app.pastoral_requests where id=${requestId} and not exists(select 1 from prayer_app.pastoral_reports where request_id=${requestId})`;
    await db.end();
  }
});

