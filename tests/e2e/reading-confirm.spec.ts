import {test,expect} from "@playwright/test";
import {login,expectNoOverflow} from "./helpers";
test.use({serviceWorkers:"block"});
const date="2026-12-04",endpoint="/api/bible-reading";

test("middle reading-complete saves the selected date before opening meditation",async({page},testInfo)=>{
 await login(page);await page.setViewportSize({width:390,height:844});
 const initial=await(await page.request.get(endpoint+"?date="+date)).json();
 try{
  expect((await page.request.put(endpoint,{data:{date,completed:false}})).status()).toBe(200);
  const before=await(await page.request.get(endpoint+"?date="+date)).json();
  const writes:{method:string;path:string;data:unknown}[]=[];
  page.on("request",r=>{const path=new URL(r.url()).pathname;if([endpoint,"/api/bible-reading/shares"].includes(path)&&r.method()!=="GET")writes.push({method:r.method(),path,data:r.postDataJSON()});});
  await page.route("**/api/bible-reading?*",async route=>{const r=await route.fetch();await new Promise(resolve=>setTimeout(resolve,400));await route.fulfill({response:r});});
  await page.goto("/scripture/reading/"+date);
  const nav=page.getByRole("navigation",{name:"성경 장 이동",exact:true}),complete=nav.getByRole("button",{name:"읽기 완료",exact:true});
  await expect(nav.getByRole("link",{name:"확인",exact:true})).toHaveCount(0);
  for(const width of [320,390,430]){
   await page.setViewportSize({width,height:844});await nav.scrollIntoViewIfNeeded();
   const previous=await nav.locator(".is-previous").boundingBox(),middle=await complete.boundingBox(),next=await nav.locator(".is-next").boundingBox();
   expect(previous!.x+previous!.width).toBeLessThan(middle!.x);expect(middle!.x+middle!.width).toBeLessThan(next!.x);
   expect(Math.abs(previous!.y-middle!.y)).toBeLessThan(2);expect(Math.abs(next!.y-middle!.y)).toBeLessThan(2);await expectNoOverflow(page);
  }
  await page.screenshot({path:testInfo.outputPath("reading-complete-between-chapters.png"),fullPage:false});
  await complete.click();
  await expect(page).toHaveURL(/\/bible-reading\?date=2026-12-04&compose=1#bible-reading-share$/);
  const input=page.getByRole("textbox",{name:"나의 묵상",exact:true});await expect(input).toBeFocused();await expect(input).toBeInViewport();
  await expect(page.getByRole("button",{name:"✓ 읽기 완료",exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"12월 4일",exact:true})).toHaveAttribute("data-completion","completed");
  const after=await(await page.request.get(endpoint+"?date="+date)).json();
  expect(after.completed).toBe(true);expect(after.progress.completedDays).toBe(before.progress.completedDays+1);expect(after.sharing).toBe(before.sharing);
  expect(writes).toEqual([{method:"PUT",path:endpoint,data:{date,completed:true}}]);
  await input.fill("말씀을 읽으며 받은 은혜를 나눕니다.");await expect(page.getByRole("button",{name:"나눔 올리기",exact:true})).toBeEnabled();
  await page.reload();await expect(page.getByRole("button",{name:"✓ 읽기 완료",exact:true})).toBeVisible();
  await page.goto("/scripture/reading/"+date);await page.getByRole("button",{name:"읽기 완료",exact:true}).click();await expect(input).toBeFocused();
  const again=await(await page.request.get(endpoint+"?date="+date)).json();expect(again.completed).toBe(true);expect(again.progress.completedDays).toBe(after.progress.completedDays);
 }finally{await page.request.put(endpoint,{data:{date,completed:initial.completed}});}
});

test("completion keeps the selected date after next chapter and is absent in ordinary Bible and hymns",async({page})=>{
 await login(page);
 const initial=await(await page.request.get(endpoint+"?date="+date)).json(),neighbor=await(await page.request.get(endpoint+"?date=2026-12-05")).json();
 try{
  await page.goto("/scripture/reading/"+date);
  const nav=page.getByRole("navigation",{name:"성경 장 이동",exact:true});
  await nav.getByRole("link",{name:/^다음 편/}).click();await expect(page).toHaveURL(/\/scripture\/bible\/19\/59\?readingDate=2026-12-04$/);
  await nav.getByRole("button",{name:"읽기 완료",exact:true}).click();
  await expect(page.getByRole("textbox",{name:"나의 묵상",exact:true})).toBeFocused();await expect(page).toHaveURL(/date=2026-12-04&compose=1#bible-reading-share$/);
  expect((await(await page.request.get(endpoint+"?date="+date)).json()).completed).toBe(true);
  expect((await(await page.request.get(endpoint+"?date=2026-12-05")).json()).completed).toBe(neighbor.completed);
  await page.goto("/scripture/bible/19/59");await expect(nav.getByRole("button",{name:"읽기 완료",exact:true})).toHaveCount(0);
  await page.goto("/scripture/hymns/18");await expect(page.getByRole("button",{name:"읽기 완료",exact:true})).toHaveCount(0);
 }finally{await page.request.put(endpoint,{data:{date,completed:initial.completed}});}
});

test("failed saves stay in the reader and allow retry without toggling completion",async({page})=>{
 await login(page);const initial=await(await page.request.get(endpoint+"?date="+date)).json();
 try{
  await page.goto("/scripture/reading/"+date);let requests=0;
  await page.route("**/api/bible-reading",async route=>{
   if(route.request().method()!=="PUT")return route.continue();
   requests++;await new Promise(resolve=>setTimeout(resolve,400));await route.fulfill({status:503,contentType:"application/json",body:'{"code":"UNAVAILABLE"}'});
  });
  const complete=page.getByRole("button",{name:"읽기 완료",exact:true});
  await complete.click();await expect(complete).toBeDisabled();await expect(page.getByRole("navigation",{name:"성경 장 이동",exact:true}).getByRole("alert")).toContainText("완료 체크를 저장하지 못했습니다");
  await expect(page).toHaveURL(/\/scripture\/reading\/2026-12-04$/);await expect(complete).toBeEnabled();expect(requests).toBe(1);
  expect((await(await page.request.get(endpoint+"?date="+date)).json()).completed).toBe(initial.completed);
  await page.unroute("**/api/bible-reading");await complete.click();await expect(page.getByRole("textbox",{name:"나의 묵상",exact:true})).toBeFocused();
 }finally{await page.unroute("**/api/bible-reading");await page.request.put(endpoint,{data:{date,completed:initial.completed}});}
});
