import {expect,test} from "@playwright/test";
import {login,expectNoOverflow} from "./helpers";
test.use({serviceWorkers:"block"});
test("pale yellow is text-only, has names without counts, and actions clear selection",async({page,browser},info)=>{
 test.skip(process.env.E2E_DATABASE_READY!=="1","Disposable CI database only");test.setTimeout(120000);
 const database=new URL(process.env.DATABASE_URL!);if(process.env.CI!=="true"||!["localhost","127.0.0.1"].includes(database.hostname)||database.pathname!=="/prayer_e2e")throw Error("DISPOSABLE_CI_DATABASE_REQUIRED");
 await page.setViewportSize({width:375,height:844});await login(page);
 const url="/api/bible-reading/highlights?date=2026-12-01",verse={book:19,chapter:55,verse:23};
 const other=await browser.newContext({ignoreHTTPSErrors:true,serviceWorkers:"block",viewport:{width:375,height:844}});const viewer=await other.newPage();
 try{
  await login(viewer,"admin");
  // Old saved colors remain intact in storage and render using the approved pale yellow.
  expect((await page.request.put(url,{data:{verses:[verse],color:"purple"}})).status()).toBe(200);
  await page.goto("/scripture/reading/2026-12-01");
  const selected=page.locator("#reading-19-55-verse-23:visible"),mark=selected.locator(".scripture-verse-mark");
  await expect(selected).toHaveAttribute("data-highlight","yellow");
  expect(await mark.evaluate(el=>getComputedStyle(el).backgroundColor)).toBe("rgb(250, 245, 219)");
  await selected.click();
  const toolbar=page.getByRole("toolbar",{name:"선택한 구절 도구",exact:true}),marker=toolbar.getByRole("button",{name:"형광펜 칠하기",exact:true});
  for(const width of [320,375,430]){
   await page.setViewportSize({width,height:844});await expect(toolbar.getByRole("button")).toHaveCount(4);
   const boxes=await toolbar.getByRole("button").evaluateAll(elements=>elements.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,height:r.height};}));
   expect(Math.max(...boxes.map(b=>b.y))-Math.min(...boxes.map(b=>b.y))).toBeLessThan(1);
   expect(boxes.every(b=>b.x>=0&&b.right<=width&&b.height>=44)).toBe(true);await expectNoOverflow(page);
  }
  await expect(page.getByRole("group",{name:"형광펜 색상",exact:true})).toHaveCount(0);
  await expect(marker).toBeEnabled();
  const saved=page.waitForResponse(r=>r.url().includes(url)&&r.request().method()==="PUT");await marker.click();expect((await saved).status()).toBe(200);
  await expect(selected).toHaveAttribute("aria-pressed","false");await expect(toolbar).toHaveCount(0);
  const group=page.locator(".scripture-verse-group").filter({has:selected}),names=group.locator(".reading-highlight-names");
  await expect(names).toHaveText("성도검증");
  const tone=await mark.evaluate(el=>getComputedStyle(el).backgroundColor);
  expect((await viewer.request.put(url,{data:{verses:[verse],color:"green"}})).status()).toBe(200);
  await page.reload();await expect(names).toContainText("관리검증");await expect(names).toContainText("성도검증");
  expect(await mark.evaluate(el=>getComputedStyle(el).backgroundColor)).toBe(tone);
  await expect(names).not.toContainText("명");await expect(names.locator("span")).toHaveCount(2);
  const fragments=await mark.evaluate(el=>{
   const range=document.createRange();range.selectNodeContents(el);
   return {display:getComputedStyle(el).display,padding:getComputedStyle(el).padding,boxes:[...el.getClientRects()].map(r=>r.width),text:[...range.getClientRects()].map(r=>r.width)};
  });
  expect(fragments.display).toBe("inline");expect(fragments.padding).toBe("0px");
  expect(fragments.boxes.length).toBeGreaterThan(1);expect(fragments.boxes.length).toBe(fragments.text.length);
  for(let i=0;i<fragments.boxes.length;i++)expect(Math.abs(fragments.boxes[i]-fragments.text[i])).toBeLessThan(2);
  await selected.click();await toolbar.getByRole("button",{name:"형광펜 지우기",exact:true}).click();
  await expect(selected).toHaveAttribute("aria-pressed","false");await expect(names).toHaveText("관리검증");
  await expect(selected).toHaveAttribute("data-highlight","yellow");
  await selected.click();await page.locator("#reading-19-55-verse-22:visible").click();
  await page.evaluate(()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async(text:string)=>{Reflect.set(window,"scriptureCopied",text);}}}));
  await toolbar.getByRole("button",{name:"복사하기",exact:true}).click();
  await expect(toolbar).toHaveCount(0);await expect(page.locator('.scripture-verse[aria-pressed="true"]:visible')).toHaveCount(0);
  const copied=await page.evaluate(()=>Reflect.get(window,"scriptureCopied") as string);
  expect(copied).toMatch(/\(시 55:22-23\)$/);expect((copied.match(/\(시 /g)||[]).length).toBe(1);
  await selected.click();
  await page.evaluate(()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async()=>{throw Error("clipboard unavailable");}}}));
  await toolbar.getByRole("button",{name:"복사하기",exact:true}).click();
  await expect(selected).toHaveAttribute("aria-pressed","false");await expect(toolbar).toHaveCount(0);
  await expect(page.locator(".scripture-copy-text textarea:visible")).toHaveValue(/\(시 55:23\)$/);
  await page.getByRole("button",{name:"닫기",exact:true}).click();
  await selected.click();
  await page.route("**/api/bible-reading/highlights?date=2026-12-01",route=>route.request().method()==="PUT"?route.fulfill({status:503,json:{code:"HIGHLIGHT_UNAVAILABLE"}}):route.continue());
  await marker.click();await expect(page.getByRole("status")).toHaveText("형광펜을 저장하지 못했습니다. 다시 시도해 주세요.");
  await expect(selected).toHaveAttribute("aria-pressed","true");
  await page.unrouteAll({behavior:"wait"});await toolbar.getByRole("button",{name:"선택 해제",exact:true}).click();
  await page.screenshot({path:info.outputPath("pale-yellow-shared-names.png"),fullPage:false});
  await page.goto("/scripture/bible/19/55");await expect(page.locator(".reading-highlight-names:visible")).toHaveCount(0);
 }finally{
  await page.unrouteAll({behavior:"wait"});
  for(const client of [page,viewer])await client.request.put(url,{data:{verses:[verse],color:null}});
  await other.close();
 }
});
