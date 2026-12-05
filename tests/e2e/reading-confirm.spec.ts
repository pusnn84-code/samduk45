import {test,expect} from "@playwright/test";
import {login,expectNoOverflow} from "./helpers";
test.use({serviceWorkers:"block"});

test("middle confirmation opens the selected day's meditation input after loading",async({page},testInfo)=>{
 await login(page);await page.setViewportSize({width:390,height:844});
 const writes:string[]=[];
 page.on("request",r=>{const path=new URL(r.url()).pathname;if(["/api/bible-reading","/api/bible-reading/shares"].includes(path)&&r.method()!=="GET")writes.push(r.method()+" "+path);});
 await page.route("**/api/bible-reading?*",async route=>{const r=await route.fetch();await new Promise(resolve=>setTimeout(resolve,400));await route.fulfill({response:r});});
 await page.goto("/scripture/reading/2026-12-04");
 const nav=page.getByRole("navigation",{name:"성경 장 이동",exact:true});
 await expect(nav.getByRole("link",{name:"확인",exact:true})).toHaveAttribute("href","/bible-reading?date=2026-12-04&compose=1#bible-reading-share");
 for(const width of [320,390,430]){
  await page.setViewportSize({width,height:844});await nav.scrollIntoViewIfNeeded();
  const previous=await nav.locator(".is-previous").boundingBox(),confirm=await nav.getByRole("link",{name:"확인",exact:true}).boundingBox(),next=await nav.locator(".is-next").boundingBox();
  expect(previous!.x+previous!.width).toBeLessThan(confirm!.x);expect(confirm!.x+confirm!.width).toBeLessThan(next!.x);
  expect(Math.abs(previous!.y-confirm!.y)).toBeLessThan(2);expect(Math.abs(next!.y-confirm!.y)).toBeLessThan(2);await expectNoOverflow(page);
 }
 await page.screenshot({path:testInfo.outputPath("reading-confirm-between-chapters.png"),fullPage:false});
 await nav.getByRole("link",{name:"확인",exact:true}).click();
 await expect(page).toHaveURL(/\/bible-reading\?date=2026-12-04&compose=1#bible-reading-share$/);
 const input=page.getByRole("textbox",{name:"나의 묵상",exact:true});await expect(input).toBeFocused();await expect(input).toBeInViewport();
 await expect(page.getByRole("button",{name:"12월 4일",exact:true})).toHaveAttribute("aria-pressed","true");
 await input.fill("말씀을 읽으며 받은 은혜를 나눕니다.");await expect(page.getByRole("button",{name:"나눔 올리기",exact:true})).toBeEnabled();expect(writes).toEqual([]);
 await page.screenshot({path:testInfo.outputPath("meditation-input-focused.png"),fullPage:false});
});

test("confirmation remains available after next-chapter navigation without changing ordinary Bible or hymn menus",async({page})=>{
 await login(page);await page.goto("/scripture/reading/2026-12-04");
 const nav=page.getByRole("navigation",{name:"성경 장 이동",exact:true});
 await nav.getByRole("link",{name:/^다음 편/}).click();await expect(page).toHaveURL(/\/scripture\/bible\/19\/59\?readingDate=2026-12-04$/);
 await nav.getByRole("link",{name:"확인",exact:true}).click();
 await expect(page.getByRole("textbox",{name:"나의 묵상",exact:true})).toBeFocused();
 await expect(page).toHaveURL(/date=2026-12-04&compose=1#bible-reading-share$/);
 await page.goto("/scripture/bible/19/59");await expect(nav.getByRole("link",{name:"확인",exact:true})).toHaveCount(0);
 await page.goto("/scripture/hymns/18");await expect(page.getByRole("navigation",{name:"찬송가 장 이동",exact:true}).getByRole("link",{name:"확인",exact:true})).toHaveCount(0);
});
