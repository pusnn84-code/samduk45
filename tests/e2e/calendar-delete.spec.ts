import { test, expect } from "@playwright/test";
import postgres from "postgres";
import { randomUUID } from "node:crypto";
import { login, expectNoOverflow } from "./helpers";
import { e2eAccounts } from "../fixtures/e2e-data";

test("admins delete visits and ministry schedules directly from the shared calendar", async ({page,browser,browserName}) => {
  test.skip(process.env.E2E_DATABASE_READY !== "1", "Disposable database only");
  test.setTimeout(150_000);
  const url = new URL(process.env.DATABASE_URL!);
  if (process.env.CI !== "true" || !["localhost","127.0.0.1"].includes(url.hostname) || url.pathname !== "/prayer_e2e") throw new Error("DISPOSABLE_DATABASE_REQUIRED");
  const db=postgres(url.toString(),{ssl:"require",prepare:false,max:1});
  const ids:string[]=Array.from({length:5},()=>randomUUID());
  const [waiting,confirmed,multiDay,single,repeated]=ids;
  const nonce=randomUUID().slice(0,8);
  const now=new Date(), date=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),15)).toISOString().slice(0,10);
  const nextDate=date.slice(0,8)+"16", month=date.slice(0,7);
  const context=await browser.newContext(),member=await context.newPage();
  try {
    for (const [id,status,end] of [[waiting,"requested",date],[confirmed,"confirmed",date],[multiDay,"confirmed",nextDate]]) {
      await db`insert into prayer_app.visit_requests(id,requester_user_id,visit_date,end_date,visit_type,attendees,recipient_name,location,preferred_time,reason,status,calendar_sync_status)
        values(${id}::uuid,${e2eAccounts.member.userId}::uuid,${date}::date,${end}::date,'personal','',${id===waiting?`대기 ${nonce}`:id===confirmed?`확정 ${nonce}`:`연속 ${nonce}`},'테스트 장소','14:00','개인 신청 사유',${status},'synced')`;
    }
    for (const [id,repeat] of [[single,"none"],[repeated,"weekly"]]) {
      await db`insert into prayer_app.ministry_schedules(id,owner_user_id,title,start_date,time,repeat)
        values(${id}::uuid,${e2eAccounts.admin.userId}::uuid,${id===single?`세미나 ${nonce}`:`반복 ${nonce}`},${date}::date,'15:00',${repeat})`;
    }
    await login(member); await member.goto("/visits");
    await member.getByRole("button",{name:new RegExp("^"+date+" 일정")}).click();
    await expect(member.getByRole("button",{name:/^(삭제|반복 전체 삭제)$/})).toHaveCount(0);
    expect((await member.request.delete("/api/admin/visits/"+waiting)).status()).toBe(403);
    expect((await member.request.delete("/api/admin/ministry-schedules",{data:{id:single}})).status()).toBe(403);

    await page.setViewportSize({width:390,height:844});await login(page,"admin");await page.goto("/visits");
    await page.getByRole("button",{name:new RegExp("^"+date+" 일정")}).click();
    const event=(text:string)=>page.locator(".visit-event-card").filter({hasText:text});
    await expect(event(`확정 ${nonce}`).getByRole("button",{name:"삭제",exact:true})).toBeVisible();
    await expectNoOverflow(page);
    await page.screenshot({path:`test-results/calendar-delete-${browserName}.png`,fullPage:true});

    // Dismissal never sends a delete. A server failure leaves the event in place.
    page.once("dialog",dialog=>dialog.dismiss());await event(`대기 ${nonce}`).getByRole("button",{name:"삭제",exact:true}).click();
    expect((await db`select id from prayer_app.visit_requests where id=${waiting}::uuid`)).toHaveLength(1);
    await page.route("**/api/admin/visits/"+waiting,async route=>{
      if(route.request().method()==="DELETE")await route.fulfill({status:503,contentType:"application/json",body:JSON.stringify({code:"TEMPORARY_FAILURE"})});else await route.continue();
    });
    page.once("dialog",dialog=>dialog.accept());await event(`대기 ${nonce}`).getByRole("button",{name:"삭제",exact:true}).click();
    await expect(page.getByRole("region",{name:"선택한 날짜의 일정",exact:true}).getByRole("alert")).toContainText("삭제하지 못했습니다");
    await expect(event(`대기 ${nonce}`)).toBeVisible();await page.unroute("**/api/admin/visits/"+waiting);
    expect((await page.request.delete("/api/admin/visits/"+waiting,{headers:{origin:"https://foreign.invalid"}})).status()).toBe(403);
    expect((await page.request.delete("/api/admin/ministry-schedules",{data:{id:single},headers:{origin:"https://foreign.invalid"}})).status()).toBe(403);

    for(const [id,name] of [[waiting,`대기 ${nonce}`],[confirmed,`확정 ${nonce}`],[multiDay,`연속 ${nonce}`]]) {
      page.once("dialog",async dialog=>{expect(dialog.message()).toContain(name);await dialog.accept();});
      const sent=page.waitForResponse(r=>r.url().endsWith("/api/admin/visits/"+id)&&r.request().method()==="DELETE");
      await event(name).getByRole("button",{name:"삭제",exact:true}).click();expect((await sent).status()).toBe(200);
      await expect(event(name)).toHaveCount(0);
      expect((await db`select id from prayer_app.visit_requests where id=${id}::uuid`)).toHaveLength(0);
    }
    for(const [id,name,button] of [[single,`세미나 ${nonce}`,"삭제"],[repeated,`반복 ${nonce}`,"반복 전체 삭제"]]) {
      page.once("dialog",async dialog=>{expect(dialog.message()).toContain(name);if(id===repeated)expect(dialog.message()).toContain("전체");await dialog.accept();});
      const sent=page.waitForResponse(r=>r.url().endsWith("/api/admin/ministry-schedules")&&r.request().method()==="DELETE");
      await event(name).getByRole("button",{name:button,exact:true}).click();expect((await sent).status()).toBe(200);
      await expect(event(name)).toHaveCount(0);
      expect((await db`select is_active from prayer_app.ministry_schedules where id=${id}::uuid`)[0].is_active).toBe(false);
    }
    for(const checkMonth of [month,new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,1)).toISOString().slice(0,7)]) {
      const response=await member.request.get("/api/visits/calendar?month="+checkMonth);expect(response.status()).toBe(200);
      const {entries}=await response.json();
      expect(entries.filter((entry:{id:string;seriesId?:string})=>ids.includes(entry.id)||ids.includes(entry.seriesId??""))).toHaveLength(0);
    }
    await member.reload();await member.getByRole("button",{name:new RegExp("^"+date+" 일정")}).click();
    await expect(member.locator(".visit-event-card").filter({hasText:nonce})).toHaveCount(0);
  } finally {
    await db`delete from prayer_app.visit_requests where id in (${waiting}::uuid,${confirmed}::uuid,${multiDay}::uuid)`;
    await db`delete from prayer_app.ministry_schedules where id in (${single}::uuid,${repeated}::uuid)`;
    await context.close();await db.end();
  }
});
