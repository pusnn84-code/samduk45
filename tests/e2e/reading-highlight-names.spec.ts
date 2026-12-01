import {expect,test} from "@playwright/test";
import {login,expectNoOverflow} from "./helpers";
test.use({serviceWorkers:"block"});
test("reading highlights show all contributors inline, keep personal history separate and hide names in Bible",async({page,browser},info)=>{
 test.skip(process.env.E2E_DATABASE_READY!=="1","Disposable CI database required");test.setTimeout(90000);
 const database=new URL(process.env.DATABASE_URL!);if(process.env.CI!=="true"||!["localhost","127.0.0.1"].includes(database.hostname)||database.pathname!=="/prayer_e2e")throw Error("DISPOSABLE_CI_DATABASE_REQUIRED");
 await page.setViewportSize({width:390,height:844});
 const url="/api/bible-reading/highlights?date=2026-12-01",verse={book:19,chapter:55,verse:22};
 expect((await page.request.get(url)).status()).toBe(401);
 const other=await browser.newContext({ignoreHTTPSErrors:true,serviceWorkers:"block",viewport:{width:390,height:844}});const member=await other.newPage();
 try{
  await login(page,"admin");await login(member);
  expect((await page.request.put("/api/scripture/highlights",{data:{verses:[verse],color:"green"}})).status()).toBe(200);
  expect((await(await page.request.get(url)).json()).sharedHighlights).toEqual([]);
  expect((await member.request.put(url,{data:{verses:[{...verse,chapter:54}],color:"yellow"}})).status()).toBe(400);
  expect((await member.request.put(url,{data:{verses:[verse],color:"yellow"}})).status()).toBe(200);
  await page.goto("/scripture/reading/2026-12-01");
  const group=page.locator(".scripture-verse-group").filter({has:page.locator("#reading-19-55-verse-22:visible")});
  const names=group.locator(".reading-highlight-names:visible");
  await expect(names).toContainText("성도검증");await expect(names).not.toContainText("관리검증");
  await page.locator("#reading-19-55-verse-22:visible").click();await page.getByRole("button",{name:"형광펜 칠하기",exact:true}).click();await page.getByRole("button",{name:"노랑 형광펜",exact:true}).click();
  await expect(names).toContainText("관리검증");await expect(names).toContainText("성도검증");await expect(names.locator("button")).toHaveCount(0);
  await page.reload();await expect(names).toContainText("관리검증");
  await page.locator("#reading-19-55-verse-22:visible").click();await page.getByRole("button",{name:"형광펜 지우기",exact:true}).click();
  await expect(names).toContainText("성도검증");await expect(names).not.toContainText("관리검증");
  await expect(page.locator("#reading-19-55-verse-22:visible")).toHaveAttribute("data-highlight","yellow");
  expect((await(await member.request.get(url)).json()).sharedHighlights[0].names).toEqual(["성도검증"]);
  await page.goto("/scripture/bible/19/55");await expect(page.locator(".reading-highlight-names:visible")).toHaveCount(0);
  const own=(await(await page.request.get("/api/scripture/highlights?references=19:55")).json()).highlights;expect(own.some((r:{verse:number})=>r.verse===22)).toBe(false);
  await page.route("**/api/bible-reading/highlights?date=2026-12-01",route=>route.fulfill({json:{highlights:[],sharedHighlights:[{...verse,names:Array.from({length:18},(_,i)=>"예시성도"+(i+1))}]}}));
  await page.goto("/scripture/reading/2026-12-01");await expect(names.locator("span")).toHaveCount(18);await expectNoOverflow(page);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.screenshot({path:info.outputPath("inline-highlight-names-mobile.png"),fullPage:false});
 }finally{
  await page.unrouteAll({behavior:"wait"});
  for(const target of [page,member]){await target.request.put(url,{data:{verses:[verse],color:null}});}
  await other.close();
 }
});
