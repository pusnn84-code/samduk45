import {test,expect} from "@playwright/test";
import {login,expectNoOverflow} from "./helpers";
import {e2eAccounts} from "../fixtures/e2e-data";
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
  await page.getByRole("textbox",{name:"함께 읽는 사람 이름으로 찾기",exact:true}).fill(e2eAccounts.member.name);await expect(groups).toHaveCount(1);await expect(groups.first().locator("li")).toHaveCount(1);
  await page.getByRole("textbox",{name:"함께 읽는 사람 이름으로 찾기",exact:true}).fill("");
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
  await page.getByLabel("통독 선택",{exact:true}).selectOption("2026-01-26");await expect(page.getByText("264일",{exact:true})).toBeVisible();await expect(groups.first()).toHaveAttribute("data-completed-days","1");await expect(groups.first()).toContainText(e2eAccounts.newcomer.name);
  await page.getByLabel("통독 선택",{exact:true}).selectOption("2026-11-30");await expect(page.getByText("97일",{exact:true})).toBeVisible();await expect(groups.first()).toHaveAttribute("data-completed-days","2");
  await own.click();await done.scrollIntoViewIfNeeded();await page.screenshot({path:testInfo.outputPath("calendar-completion-colours.png"),fullPage:false});
  data=await(await admin.request.get(endpoint)).json();expect(data.ownCompletedDates).toEqual(days.slice(0,2));
  const anonymous=await browser.newContext({ignoreHTTPSErrors:true});try{expect((await anonymous.request.get(new URL(endpoint,page.url()).href)).status()).toBe(401);}finally{await anonymous.close();}
 }finally{for(const p of [page,admin])for(const date of days)await mark(p,date,false);if(!pastOnly.isClosed())await mark(pastOnly,old,false);await other.close();await prior.close();}
});
