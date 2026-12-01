import {expect,test} from "@playwright/test";
import {login,expectNoOverflow} from "./helpers";
test.use({serviceWorkers:"block"});
test("five-color palette recolors the marker, preserves selection, persists and shares the chosen reading color",async({page,browser},info)=>{
 test.skip(process.env.E2E_DATABASE_READY!=="1","Disposable CI database only");test.setTimeout(120000);
 const database=new URL(process.env.DATABASE_URL!);if(process.env.CI!=="true"||!["localhost","127.0.0.1"].includes(database.hostname)||database.pathname!=="/prayer_e2e")throw Error("DISPOSABLE_CI_DATABASE_REQUIRED");
 await page.setViewportSize({width:375,height:844});await login(page);
 const url="/api/bible-reading/highlights?date=2026-12-01",verse={book:19,chapter:55,verse:23};
 let other:Awaited<ReturnType<typeof browser.newContext>>|undefined;
 try{
  await page.goto("/scripture/reading/2026-12-01");
  const selected=page.locator("#reading-19-55-verse-23:visible");await selected.click();
  const marker=page.getByRole("button",{name:"형광펜 칠하기",exact:true}),palette=page.getByRole("group",{name:"형광펜 색상",exact:true});
  await expect(marker).toBeEnabled();
  for(const width of [320,375,430]){
   await page.setViewportSize({width,height:844});await marker.click();await expect(palette).toBeVisible();await expect(palette.getByRole("button")).toHaveCount(5);
   const bounds=await palette.boundingBox();expect(bounds!.x).toBeGreaterThanOrEqual(0);expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(width);
   expect((await palette.innerText()).trim()).toBe("");
   for(const button of await palette.getByRole("button").all()){const box=await button.boundingBox();expect(box!.width).toBeGreaterThanOrEqual(44);expect(box!.height).toBeGreaterThanOrEqual(44);}
   await page.keyboard.press("Escape");await expect(palette).toHaveCount(0);await expect(selected).toHaveAttribute("aria-pressed","true");
   await expectNoOverflow(page);
  }
  const colors=[["yellow","노랑"],["green","초록"],["blue","하늘"],["pink","분홍"],["purple","보라"]];
  const iconColors=new Set<string>();
  for(const [id,label]of colors){
   await marker.click();const response=page.waitForResponse(r=>r.url().includes("/api/bible-reading/highlights?")&&r.request().method()==="PUT");
   await page.getByRole("button",{name:label+" 형광펜",exact:true}).click();expect((await response).status()).toBe(200);
   await expect(marker).toHaveAttribute("data-color",id);await expect(selected).toHaveAttribute("data-highlight",id);await expect(selected).toHaveAttribute("aria-pressed","true");await expect(palette).toHaveCount(0);
   iconColors.add(await marker.evaluate(el=>getComputedStyle(el).color));
   expect(await selected.evaluate(el=>getComputedStyle(el).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
  }
  expect(iconColors.size).toBe(5);
  await page.screenshot({path:info.outputPath("purple-marker-selected.png")});
  await marker.click();await page.screenshot({path:info.outputPath("five-color-palette-mobile.png")});await page.keyboard.press("Escape");
  await page.reload();await expect(selected).toHaveAttribute("data-highlight","purple");
  other=await browser.newContext({ignoreHTTPSErrors:true,serviceWorkers:"block"});const viewer=await other.newPage();await login(viewer,"admin");
  const shared=(await(await viewer.request.get(url)).json()).sharedHighlights.find((r:{verse:number})=>r.verse===23);expect(shared.color).toBe("purple");expect(shared.names).toContain("성도검증");
  await viewer.goto("/scripture/reading/2026-12-01");await expect(viewer.locator("#reading-19-55-verse-23:visible")).toHaveAttribute("data-highlight","purple");
  await page.goto("/scripture/bible/19/55");await expect(page.locator("#scripture-verse-23:visible")).toHaveAttribute("data-highlight","purple");await expect(page.locator(".reading-highlight-names:visible")).toHaveCount(0);
  await page.goto("/scripture/reading/2026-12-01");await selected.click();await page.getByRole("button",{name:"형광펜 지우기",exact:true}).click();await expect(selected).not.toHaveAttribute("data-highlight");
 }finally{await page.request.put(url,{data:{verses:[verse],color:null}});await other?.close();}
});
