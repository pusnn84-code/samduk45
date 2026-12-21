import {test,expect} from "@playwright/test";
import {login,expectNoOverflow} from "./helpers";
test.use({serviceWorkers:"block"});
const date="2026-12-22",endpoint="/api/bible-reading";
test("read expands the selected day's scripture in place, keeps the passage and draft open after completion",async({page,browser},info)=>{
 test.skip(process.env.E2E_DATABASE_READY!=="1","Disposable CI only");test.setTimeout(90000);
 await login(page);await page.setViewportSize({width:390,height:844});
 const initial=await(await page.request.get(endpoint+"?date="+date)).json();
 const anonymous=await browser.newContext();try{expect((await anonymous.request.get(new URL(endpoint+"/passage?date="+date,page.url()).href)).status()).toBe(401);}finally{await anonymous.close();}
 try{
  expect((await page.request.put(endpoint,{data:{date,completed:false}})).status()).toBe(200);
  await page.goto("/bible-reading?date="+date);
  const card=page.locator(".bible-reading-passage"),read=card.getByRole("button",{name:"읽기",exact:true}),panel=card.getByRole("region",{name:"통독 본문",exact:true}),draft=page.getByRole("textbox",{name:"나의 묵상",exact:true});
  await expect(read).toHaveAttribute("aria-expanded","false");await expect(panel).toHaveCount(0);
  await draft.fill("읽기 전부터 적던 묵상");await read.click();
  await expect(page).toHaveURL(/\/bible-reading\?date=2026-12-22$/);await expect(card.getByRole("button",{name:"접기",exact:true})).toHaveAttribute("aria-expanded","true");
  await expect(panel.locator("#reading-19-73-verse-1")).toBeVisible();await expect(panel.locator("#reading-19-73-verse-28")).toBeAttached();
  await expect(panel.getByRole("heading",{name:"시편 73편",exact:true})).toHaveCount(0);
  await panel.locator("#reading-19-73-verse-1").click();await expect(panel.getByRole("button",{name:"복사하기",exact:true})).toBeVisible();await expect(panel.getByRole("button",{name:"형광펜 칠하기",exact:true})).toBeVisible();
  await panel.getByRole("button",{name:"선택 해제",exact:true}).click();
  for(const width of [320,390,430]){await page.setViewportSize({width,height:844});await expectNoOverflow(page);}
  await card.getByRole("button",{name:"접기",exact:true}).click();await expect(panel).toHaveCount(0);await expect(draft).toHaveValue("읽기 전부터 적던 묵상");
  await read.click();await expect(panel.locator("#reading-19-73-verse-28")).toBeAttached();
  await page.route("**/api/bible-reading",route=>route.request().method()==="PUT"?route.fulfill({status:503,json:{code:"UNAVAILABLE"}}):route.continue());
  await panel.getByRole("button",{name:"읽기 완료",exact:true}).click();
  await expect(card.getByRole("alert")).toContainText("저장 결과를 확인하지 못했습니다.");await expect(panel).toBeVisible();await expect(draft).toHaveValue("읽기 전부터 적던 묵상");
  await page.unroute("**/api/bible-reading");
  await panel.getByRole("button",{name:"읽기 완료",exact:true}).click();
  await expect(panel.getByRole("button",{name:"✓ 읽기 완료",exact:true})).toBeDisabled();
  await expect(card.getByRole("button",{name:"접기",exact:true})).toHaveAttribute("aria-expanded","true");
  await expect(panel.locator("#reading-19-73-verse-1")).toBeVisible();
  await expect(draft).not.toBeFocused();await expect(draft).toHaveValue("읽기 전부터 적던 묵상");
  expect((await(await page.request.get(endpoint+"?date="+date)).json()).completed).toBe(true);
  await page.screenshot({path:info.outputPath("inline-reading-mobile.png"),fullPage:false});
 }finally{await page.unrouteAll({behavior:"wait"});await page.request.put(endpoint,{data:{date,completed:initial.completed}});}
});
test("inline passage failures allow retry and selecting another date replaces the passage",async({page})=>{
 test.skip(process.env.E2E_DATABASE_READY!=="1","Disposable CI only");
 await login(page);await page.goto("/bible-reading?date="+date);
 let fail=true;
 await page.route("**/api/bible-reading/passage?*",route=>fail?route.fulfill({status:503,json:{code:"UNAVAILABLE"}}):route.continue());
 const card=page.locator(".bible-reading-passage"),panel=card.getByRole("region",{name:"통독 본문",exact:true});
 await card.getByRole("button",{name:"읽기",exact:true}).click();await expect(panel.getByRole("alert")).toContainText("본문을 불러오지 못했습니다.");
 fail=false;await panel.getByRole("button",{name:"본문 다시 불러오기",exact:true}).click();await expect(panel.locator("#reading-19-73-verse-1")).toBeVisible();
 await page.getByRole("button",{name:"12월 23일",exact:true}).click();await expect(panel).toHaveCount(0);
 await card.getByRole("button",{name:"읽기",exact:true}).click();await expect(panel.locator("#reading-19-74-verse-1")).toBeVisible();await expect(panel.locator("#reading-19-73-verse-1")).toHaveCount(0);
 await expect(page).toHaveURL(/\/bible-reading\?date=2026-12-22$/);
});
