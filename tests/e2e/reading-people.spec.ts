import {test,expect} from "@playwright/test";
import {login,expectNoOverflow} from "./helpers";
import {e2eAccounts} from "../fixtures/e2e-data";
import postgres from "postgres";
import {PSALM_READING_PLAN,PREVIOUS_READING_PLAN} from "../../src/content/bible-reading-plan";
test.use({serviceWorkers:"block"});

test("completion colours and grouped people stay sorted and are visible to ordinary members",async({page,browser},testInfo)=>{
 test.setTimeout(120000);await page.setViewportSize({width:390,height:844});await login(page);
 const other=await browser.newContext({ignoreHTTPSErrors:true,serviceWorkers:"block",viewport:{width:390,height:844}}),admin=await other.newPage();
 const prior=await browser.newContext({ignoreHTTPSErrors:true,serviceWorkers:"block"}),pastOnly=await prior.newPage();
 const days=["2026-11-30","2026-12-01","2026-12-02","2026-12-03","2026-12-04","2026-12-05"],old="2026-11-28";
 const mark=async(p:typeof page,date:string,completed:boolean)=>{expect((await p.request.put("/api/bible-reading",{data:{date,completed}})).status()).toBe(200);};
 try{
  await login(admin,"admin");
  const endpoint="/api/bible-reading/participants?date=2026-12-05";
  const initial=await page.request.get(endpoint);expect(initial.status()).toBe(200);expect(initial.headers()["cache-control"]).toBe("private, no-store");
  expect((await initial.json()).participants.some((p:{name:string})=>p.name===e2eAccounts.newcomer.name)).toBe(false);
  await login(pastOnly,"newcomer");await mark(pastOnly,old,true);
  for(const p of [page,admin])for(const date of days)await mark(p,date,false);
  for(const p of [page,admin])for(const date of days.slice(0,2))await mark(p,date,true);
  let data=await(await page.request.get(endpoint+"&userId="+e2eAccounts.admin.userId)).json();
  expect(data.ownCompletedDates).toEqual(days.slice(0,2));
  expect(data.participants.find((p:{name:string})=>p.name===e2eAccounts.newcomer.name)).toMatchObject({completedDays:0});
  expect(data.participants.filter((p:{id:string})=>[e2eAccounts.admin.userId,e2eAccounts.member.userId].includes(p.id as typeof e2eAccounts.admin.userId)).map((p:{completedDays:number})=>p.completedDays)).toEqual([2,2]);
  expect(data.participants.every((p:Record<string,unknown>)=>Object.keys(p).every(key=>["id","name","samName","completedDays"].includes(key)))).toBe(true);
  await page.goto("/bible-reading?date=2026-12-02");
  const own=page.getByRole("tab",{name:"나의 통독",exact:true}),people=page.getByRole("tab",{name:"함께 읽는 사람들",exact:true});
  await expect(own).toHaveAttribute("aria-selected","true");
  const done=page.getByRole("button",{name:"12월 1일",exact:true}),notDone=page.getByRole("button",{name:"12월 3일",exact:true}),selected=page.getByRole("button",{name:"12월 2일",exact:true}),sunday=page.getByRole("button",{name:"12월 6일, 통독 일정 없음",exact:true});
  await expect(done).toHaveAttribute("data-completion","completed");await expect(notDone).toHaveAttribute("data-completion","incomplete");
  await expect(done).toHaveCSS("background-color","rgb(237, 247, 251)");await expect(notDone).toHaveCSS("background-color","rgb(255, 244, 246)");
  await expect(selected).toHaveCSS("background-color","rgb(23, 23, 23)");await expect(sunday).toBeDisabled();await expect(sunday).not.toHaveAttribute("data-completion");
  const future=page.getByRole("button",{name:"12월 7일",exact:true});await expect(future).toHaveAttribute("data-future","true");await expect(future).toHaveCSS("background-color","rgb(255, 255, 255)");
  await future.click();await expect(future).toHaveCSS("background-color","rgb(23, 23, 23)");await selected.click();
  await done.click();await expect(page.getByRole("button",{name:"12월 2일",exact:true})).toHaveCSS("background-color","rgb(255, 244, 246)");
  await people.click();await expect(people).toHaveAttribute("aria-selected","true");
  const groups=page.locator(".reading-people-group");
  await expect(groups).toHaveCount(2);await expect(groups.first()).toHaveAttribute("data-completed-days","2");
  await expect(groups.first()).toContainText(e2eAccounts.admin.name);await expect(groups.first()).toContainText(e2eAccounts.member.name);await expect(groups.last()).toHaveAttribute("data-completed-days","0");
  await expect(groups.last()).toContainText(e2eAccounts.newcomer.name);
  await expect(page.getByRole("textbox",{name:"함께 읽는 사람 이름으로 찾기",exact:true})).toHaveCount(0);
  await page.screenshot({path:testInfo.outputPath("grouped-readers.png"),fullPage:true});
  await own.click();await selected.click();
  const button=page.getByRole("button",{name:"읽기 완료 체크",exact:true});await expect(button).toBeEnabled();await button.click();
  await expect(page.getByRole("button",{name:"✓ 읽기 완료",exact:true})).toBeEnabled();
  await people.click();await expect(groups.first()).toHaveAttribute("data-completed-days","3");await expect(groups.first()).toContainText(e2eAccounts.member.name);
  await expect(groups.nth(1)).toHaveAttribute("data-completed-days","2");await expect(groups.nth(1)).toContainText(e2eAccounts.admin.name);
  await own.click();await done.click();await expect(selected).toHaveAttribute("data-completion","completed");await expect(selected).toHaveCSS("background-color","rgb(237, 247, 251)");
  await selected.click();await page.getByRole("button",{name:"✓ 읽기 완료",exact:true}).click();
  await expect(page.getByRole("button",{name:"읽기 완료 체크",exact:true})).toBeEnabled();await done.click();await expect(selected).toHaveAttribute("data-completion","incomplete");
  await expect(selected).toHaveCSS("background-color","rgb(255, 244, 246)");
  await people.click();await expect(groups).toHaveCount(2);await expect(groups.first().locator("li")).toHaveCount(2);
  for(const width of [320,390,430]){await page.setViewportSize({width,height:844});await expectNoOverflow(page);}
  await expect(page.getByRole("combobox",{name:"통독 선택",exact:true})).toHaveCount(0);
  await expect(page.getByText("2026년 통독",{exact:true})).toHaveCount(0);
  await expect(page.getByText("97일",{exact:true})).toBeVisible();await expect(groups.first()).toHaveAttribute("data-completed-days","2");
  await expect(page.getByRole("region",{name:"통독별 완독 기록"})).toContainText("아직 완독 기록이 없습니다.");
  await own.click();await done.scrollIntoViewIfNeeded();await page.screenshot({path:testInfo.outputPath("calendar-completion-colours.png"),fullPage:false});
  data=await(await admin.request.get(endpoint)).json();expect(data.ownCompletedDates).toEqual(days.slice(0,2));
  const anonymous=await browser.newContext({ignoreHTTPSErrors:true});try{expect((await anonymous.request.get(new URL(endpoint,page.url()).href)).status()).toBe(401);}finally{await anonymous.close();}
 }finally{for(const p of [page,admin])for(const date of days)await mark(p,date,false);if(!pastOnly.isClosed())await mark(pastOnly,old,false);await other.close();await prior.close();}
});

test("complete-plan results persist across reloads and old-calendar navigation without a 2026 archive",async({page},testInfo)=>{
 const url=new URL(process.env.DATABASE_URL??"");
 if(process.env.CI!=="true"||process.env.E2E_DATABASE_READY!=="1"||!["localhost","127.0.0.1"].includes(url.hostname)||url.pathname!=="/prayer_e2e")throw Error("DISPOSABLE_CI_DATABASE_REQUIRED");
 const db=postgres(url.toString(),{ssl:"require",prepare:false,max:1});
 const adminId=e2eAccounts.admin.userId,memberId=e2eAccounts.member.userId;
 const seed=async(id:string,dates:readonly {date:string}[])=>{
  for(const day of dates)await db`insert into prayer_app.bible_reading_entries(user_id,reading_date,completed) values(${id},${day.date},true) on conflict(user_id,reading_date) do update set completed=true`;
 };
 try{
  await login(page);await seed(adminId,PSALM_READING_PLAN);await seed(memberId,PSALM_READING_PLAN.slice(0,-1));
  await seed(memberId,PREVIOUS_READING_PLAN);
  let data=await(await page.request.get("/api/bible-reading/participants?date=2026-12-05")).json();
  expect(data.completionRecords).toHaveLength(1);expect(data.completionRecords[0]).toMatchObject({title:"시편 통독",cycleStart:"2026-11-30",totalDays:97});
  expect(data.completionRecords[0].people.map((p:{id:string})=>p.id)).toEqual([adminId]);
  await seed(memberId,PSALM_READING_PLAN.slice(-1));
  await page.goto("/bible-reading?date=2026-11-28");await page.getByRole("tab",{name:"함께 읽는 사람들",exact:true}).click();
  const records=page.getByRole("region",{name:"통독별 완독 기록"});
  await expect(page.getByText("97일",{exact:true})).toBeVisible();
  await expect(records.locator("article")).toHaveCount(1);await expect(records).toContainText("100%");
  await expect(records).toContainText(e2eAccounts.member.name);await expect(records).toContainText(e2eAccounts.admin.name);
  await expect(records.locator("li")).toHaveCount(2);await expect(page.getByText("2026년 통독",{exact:true})).toHaveCount(0);
  for(const width of [320,390,430]){await page.setViewportSize({width,height:844});await expectNoOverflow(page);}
  await page.screenshot({path:testInfo.outputPath("plan-completion-records.png"),fullPage:true});
  await page.reload();await page.getByRole("tab",{name:"함께 읽는 사람들",exact:true}).click();await expect(records.locator("li")).toHaveCount(2);
  await page.getByRole("tab",{name:"나의 통독",exact:true}).click();await expect(page).toHaveURL(/date=2026-11-28/);
  data=await(await page.request.get("/api/bible-reading/participants?date=2026-11-28")).json();
  expect(data.completionRecords[0].people).toHaveLength(2);expect(data.totalDays).toBe(264);
  expect(data.participants.find((p:{id:string})=>p.id===memberId).completedDays).toBe(264);
 }finally{
  await db`update prayer_app.bible_reading_entries set completed=false where user_id in (${adminId},${memberId})`;
  await db.end();
 }
});
