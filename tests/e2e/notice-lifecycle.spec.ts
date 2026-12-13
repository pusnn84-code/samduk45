import {expect,test} from "@playwright/test";
import {login,expectNoOverflow} from "./helpers";
test.use({serviceWorkers:"block"});
test("deadline display, forced completion, reopening and authorization preserve notice content",async({page},info)=>{
 test.skip(process.env.E2E_DATABASE_READY!=="1","Disposable CI database required");test.setTimeout(90000);
 await page.setViewportSize({width:390,height:844});await login(page,"admin");
 const response=await page.request.post("/api/admin/notices",{data:{title:"마감 기한 검증 공지",body:"기존 내용을 유지합니다.",status:"published",deadline:"2099-12-06"}});
 expect(response.status()).toBe(201);const id=(await response.json()).notice.id,endpoint="/api/admin/notices/"+id;
 try{
  await page.goto("/notices/"+id);await expect(page.locator(".notice-detail:visible").getByText("12월 6일 마감",{exact:true})).toBeVisible();
  const before=(await(await page.request.get("/api/notices/"+id)).json()).notice;
  await page.getByRole("button",{name:"완료 처리",exact:true}).click();
  await expect(page.locator(".notice-detail .notice-complete-badge")).toHaveText("완료");
  const completed=(await(await page.request.get("/api/notices/"+id)).json()).notice;
  expect(completed.revision).toBe(before.revision);expect(completed.body).toBe(before.body);
  await page.goto("/notices");
  const row=page.getByRole("link").filter({hasText:"마감 기한 검증 공지"});await expect(row.locator(".notice-complete-badge")).toHaveText("완료");await expectNoOverflow(page);
  await row.click();await page.getByRole("button",{name:"완료 해제",exact:true}).click();await expect(page.locator(".notice-detail .notice-complete-badge")).toHaveCount(0);
  await page.getByRole("button",{name:"공지 수정",exact:true}).click();await page.getByLabel("마감 기한 (선택)").fill("2000-01-01");
  await page.getByRole("button",{name:"발행",exact:true}).click();await expect(page.locator(".notice-detail .notice-complete-badge")).toHaveText("완료");
  await expect(page.getByRole("button",{name:"기한으로 완료",exact:true})).toBeDisabled();
  await page.getByRole("button",{name:"공지 수정",exact:true}).click();await page.getByRole("button",{name:"기한 지우기",exact:true}).click();await page.getByRole("button",{name:"발행",exact:true}).click();
  await expect(page.locator(".notice-detail .notice-complete-badge")).toHaveCount(0);
  await page.screenshot({path:info.outputPath("notice-deadline-editor.png")});
  await login(page);expect((await page.request.patch(endpoint+"/completion",{data:{completedManually:true}})).status()).toBe(403);
  await page.goto("/notices/"+id);await expect(page.getByRole("button",{name:"완료 처리",exact:true})).toHaveCount(0);
 }finally{await login(page,"admin");await page.request.delete(endpoint);}
});
