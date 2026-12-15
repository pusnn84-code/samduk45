import {test,expect} from "@playwright/test";
import {login,expectNoOverflow} from "./helpers";
import type {CalendarEntry} from "../../src/features/visits/shared-calendar-policy";
test.use({serviceWorkers:"block"});
test("continuous bars retain overlapping and individual events on small screens",async({page},info)=>{
 test.skip(process.env.E2E_DATABASE_READY!=="1","Disposable CI database only");
 await page.setViewportSize({width:390,height:844});await login(page);
 const entry=(date:string,extra:Partial<CalendarEntry>={}):CalendarEntry=>({id:date,date,title:"새해특별밤기도회",sam:null,time:"19:00",location:"예배당",kind:"ministry",status:"confirmed",...extra});
 const entries:CalendarEntry[]=[
  ...[4,5,6,7,8].map(d=>entry("2027-01-0"+d)),
  ...[5,6].map(d=>entry("2027-01-0"+d,{id:"education-"+d,seriesId:"education",title:"교육 일정",startDate:"2027-01-05",endDate:"2027-01-06",status:"requested"})),
  ...[1,2,3].map(n=>entry("2027-01-05",{id:"visit-"+n,title:"개별 심방 "+n,kind:"visit",time:"10:00"})),
  entry("2027-01-01",{id:"cross-month",title:"연말 연속 일정",startDate:"2026-12-30",endDate:"2027-01-02"})
 ];
 await page.route("**/api/visits/availability?*",route=>{
  const month=new URL(route.request().url()).searchParams.get("month")!,[y,m]=month.split("-").map(Number);
  return route.fulfill({json:{dates:Array.from({length:new Date(Date.UTC(y,m,0)).getUTCDate()},(_,i)=>({date:month+"-"+String(i+1).padStart(2,"0"),available:true}))}});
 });
 await page.route("**/api/visits/calendar?*",route=>route.fulfill({json:{entries:entries.filter(e=>e.date.startsWith(new URL(route.request().url()).searchParams.get("month")!))}}));
 await page.goto("/visits?date=2027-01-06");
 const bar=page.locator(".visit-week-bar").filter({hasText:"새해특별밤기도회"}),other=page.locator(".visit-week-bar").filter({hasText:"교육 일정"});
 await expect(bar).toHaveCount(1);await expect(other).toHaveCount(1);
 await expect(page.locator(".visit-week-bar").filter({hasText:"연말 연속 일정"})).toHaveClass(/continues-before/);
 for(const width of [320,390,430]){
  await page.setViewportSize({width,height:844});
  const a=(await bar.boundingBox())!,b=(await other.boundingBox())!;
  expect(b.y).toBeGreaterThanOrEqual(a.y+a.height);
  const day=page.getByRole("button",{name:"2027-01-05 일정 5건",exact:true});
  await expect(day.locator(".visit-day-more")).toHaveText("+4건");
  await expect(day.locator(".visit-day-single")).toHaveCount(0);
  const more=(await day.locator(".visit-day-more").boundingBox())!;
  expect(Math.abs(more.y-b.y)).toBeLessThan(2);
  await expect(other).toHaveAttribute("data-first-date","2027-01-06");
  await expect(page.locator(".visit-day-entry-time")).toHaveCount(0);
  const sizes=await page.locator(".visit-calendar-week .visit-day,.visit-calendar-week .visit-day-spacer").evaluateAll(items=>items.map(el=>({w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height})));
  expect(Math.max(...sizes.map(s=>s.h))-Math.min(...sizes.map(s=>s.h))).toBeLessThan(1);
  expect(Math.max(...sizes.map(s=>s.w))-Math.min(...sizes.map(s=>s.w))).toBeLessThan(1);
  await expect(bar.locator(".visit-status-dot.is-confirmed")).toHaveCount(1);
  await expect(other.locator(".visit-status-dot.is-requested")).toHaveCount(1);
  await expectNoOverflow(page);
 }
 await bar.click({position:{x:(await bar.boundingBox())!.width*.3,y:11}});
 await expect(page.getByRole("button",{name:"2027-01-05 일정 5건",exact:true})).toHaveAttribute("aria-pressed","true");
 const details=page.getByRole("region",{name:"선택한 날짜의 일정",exact:true});await expect(details.locator(".visit-event-card")).toHaveCount(5);
 await page.getByRole("button",{name:"2027-01-06 일정 2건",exact:true}).locator(".visit-day-number").click();
 await page.getByRole("button",{name:"2027-01-05 일정 5건",exact:true}).locator(".visit-day-more").click();
 await expect(details.locator(".visit-event-card")).toHaveCount(5);
 await other.focus();await page.keyboard.press("Enter");await expect(page.getByRole("button",{name:"2027-01-06 일정 2건",exact:true})).toHaveAttribute("aria-pressed","true");
 await page.screenshot({path:info.outputPath("calendar-overlap-mobile.png"),fullPage:true});
 entries.push(entry("2027-01-05",{id:"third",title:"세 번째 연속 일정",startDate:"2027-01-05",endDate:"2027-01-06"}));
 await page.reload();
 await expect(page.locator(".visit-week-bar").filter({hasText:"세 번째 연속 일정"})).toHaveCount(0);
 await expect(page.getByRole("button",{name:"2027-01-05 일정 6건",exact:true}).locator(".visit-day-more")).toHaveText("+5건");
 await page.getByRole("button",{name:"다음 달",exact:true}).click();await expect(page.locator(".visit-week-bar")).toHaveCount(0);
 await page.getByRole("button",{name:"이전 달",exact:true}).click();await expect(bar).toHaveCount(1);
});
