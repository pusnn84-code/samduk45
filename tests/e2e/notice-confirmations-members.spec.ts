import {test,expect} from "@playwright/test";
import {login,expectNoOverflow} from "./helpers";
import {e2eDraftNoticeId} from "../fixtures/e2e-data";
test.use({serviceWorkers:"block"});
test("all signed-in members can see leadership confirmation status without receiving write authority",async({page,browser},info)=>{
 test.skip(process.env.E2E_DATABASE_READY!=="1","Disposable CI only");test.setTimeout(90000);
 await login(page,"admin");
 const created=await page.request.post("/api/admin/notices",{data:{title:"회원 공지 확인 현황 검증",body:"공개 확인 현황 테스트",status:"published"}});
 expect(created.status()).toBe(201);const id=(await created.json()).notice.id;
 const ctx=await browser.newContext({serviceWorkers:"block"}),member=await ctx.newPage(),anonymous=await browser.newContext();
 try{
  const endpoint="/api/notices/"+id+"/confirmations";
  const initial=await(await page.request.get(endpoint)).json();
  expect((await page.request.post(endpoint,{data:{revision:initial.revision}})).status()).toBe(200);
  await login(member);await member.setViewportSize({width:390,height:844});await member.goto("/notices/"+id);
  const board=member.getByRole("region",{name:"공지 읽음 확인",exact:true});await expect(board).toBeVisible();
  const response=await member.request.get(endpoint);expect(response.status()).toBe(200);expect(response.headers()["cache-control"]).toBe("private, no-store");
  const state=await response.json();expect(state.canConfirm).toBe(false);expect(state.ownConfirmedAt).toBeNull();expect(state.confirmed.length).toBeGreaterThan(0);
  for(const person of state.confirmed)await expect(board.getByText(person.name,{exact:true}).first()).toBeVisible();
  await expect(board.getByRole("button",{name:"확인했습니다",exact:true})).toHaveCount(0);
  expect((await member.request.post(endpoint,{data:{revision:state.revision}})).status()).toBe(403);
  await board.getByRole("button",{name:"현황 새로고침",exact:true}).click();await expect(board).toBeVisible();await expectNoOverflow(member);
  expect((await member.request.get("/api/notices/"+e2eDraftNoticeId+"/confirmations")).status()).toBe(404);
  expect((await anonymous.request.get(new URL(endpoint,page.url()).href)).status()).toBe(401);
  await member.screenshot({path:info.outputPath("member-notice-confirmations.png"),fullPage:true});
 }finally{
  await anonymous.close();await ctx.close();expect((await page.request.delete("/api/admin/notices/"+id)).status()).toBe(200);
 }
});
