import {test,expect} from "@playwright/test";
import {randomUUID} from "node:crypto";
import {login,expectNoOverflow} from "./helpers";
const image=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAGUlEQVQokWP49+cjSYhhVMOf0VD6N1yTBgArGOsf7krQxwAAAABJRU5ErkJggg==","base64");
test("private yearly cards, history, merged menu and administrator common settings",async({page,browser},testInfo)=>{
 test.setTimeout(90000);
 await page.setViewportSize({width:390,height:844});await login(page);
 await expect(page.getByRole("link",{name:"올해의 말씀",exact:true})).toHaveCount(1);
 await expect(page.getByRole("link",{name:"기도제목·질문",exact:true})).toHaveCount(1);
 await expect(page.getByRole("link",{name:"기도요청",exact:true})).toHaveCount(0);
 await page.goto("/year-word");await expect(page.getByRole("heading",{name:"올해의 말씀",exact:true})).toBeVisible();
 await expect(page.getByText("new wineskin",{exact:true})).toBeVisible();
 const ids:string[]=[randomUUID(),randomUUID()];
 const upload=async(id:string,word:string,version=0)=>page.request.post("/api/year-word",{multipart:{card:JSON.stringify({id,year:2026,word,reference:"요한복음 15:4",version}),photo:{name:"card.png",mimeType:"image/png",buffer:image}}});
 for(const [i,id]of ids.entries())expect((await upload(id,"내 안에 거하라 "+(i+1))).status()).toBe(200);
 expect((await upload(ids[0],"내 안에 거하라 1")).status()).toBe(200);
 let list=await(await page.request.get("/api/year-word?year=2026")).json();
 expect(list.cards.filter((c:{id:string})=>ids.includes(c.id))).toHaveLength(2);
 expect((await page.request.get("/api/year-word/"+ids[0]+"/photo")).headers()["content-type"]).toBe("image/webp");
 expect((await page.request.put("/api/year-word/theme",{data:{year:2026,theme:"forged"}})).status()).toBe(403);
 expect((await upload(ids[0],"stale",0)).status()).toBe(409);
 await page.reload();await expect(page.getByText("내 안에 거하라 1",{exact:true})).toBeVisible();await expectNoOverflow(page);
 await page.getByRole("button",{name:"지난 말씀 보기",exact:true}).click();await expect(page.getByRole("button",{name:/2026년 ·/})).toBeVisible();
 await page.screenshot({path:testInfo.outputPath("year-word-two-cards.png"),fullPage:false});
 const context=await browser.newContext({ignoreHTTPSErrors:true,serviceWorkers:"block"}),admin=await context.newPage();
 try{
  await login(admin,"admin");
  expect((await admin.request.get("/api/year-word/"+ids[0]+"/photo")).status()).toBe(404);
  expect((await admin.request.delete("/api/year-word/"+ids[0],{data:{version:1}})).status()).toBe(409);
  expect((await admin.request.post("/api/year-word",{multipart:{card:JSON.stringify({id:ids[0],year:2026,word:"stolen",reference:"요 1:1",version:1})}})).status()).toBe(404);
  const own=await(await admin.request.get("/api/year-word?year=2026")).json();expect(own.cards.some((c:{id:string})=>ids.includes(c.id))).toBe(false);
  const current=own.themes.find((t:{year:number})=>t.year===2026);expect((await admin.request.put("/api/year-word/theme",{data:{...current,theme:current.theme+" "}})).status()).toBe(200);
 }finally{await context.close();}
 await page.getByRole("button",{name:/말씀 \d+ 수정/}).first().click();
 await page.getByLabel("말씀",{exact:true}).fill("수정한 나의 말씀");await page.getByRole("button",{name:"저장",exact:true}).click();await expect(page.getByText("수정한 나의 말씀",{exact:true})).toBeVisible();
 list=await(await page.request.get("/api/year-word?year=2026")).json();
 for(const id of ids){const c=list.cards.find((c:{id:string})=>c.id===id);expect((await page.request.delete("/api/year-word/"+id,{data:{version:c.version}})).status()).toBe(200);}
 await page.goto("/questions");await expect(page.getByRole("tab",{name:"기도제목",exact:true})).toHaveAttribute("aria-selected","true");
 await page.getByRole("tab",{name:"질문있어요",exact:true}).click();await expect(page.getByRole("heading",{name:"질문있어요",exact:true})).toBeVisible();
 await expectNoOverflow(page);await page.screenshot({path:testInfo.outputPath("prayer-question-hub.png"),fullPage:false});
 await page.goto("/questions?tab=questions");await expect(page.getByRole("tab",{name:"질문있어요",exact:true})).toHaveAttribute("aria-selected","true");
 await page.goto("/prayer-requests");await expect(page.getByRole("heading",{name:"기도요청",exact:true})).toBeVisible();
});
test("photo upload has editable recognition fields and saves a readable private card",async({page})=>{
 await login(page);
 await page.addInitScript(()=>{
  Object.assign(window,{Tesseract:{createWorker:async()=>({recognize:async()=>({data:{text:"내 안에 거하라 나도 너희 안에 거하리라\n요 15:4"}}),terminate:async()=>{}})}});
 });
 await page.goto("/year-word");
 await expect(page.getByRole("button",{name:"사진 올리기",exact:true})).toBeEnabled();
 await page.locator('input[type="file"]').setInputFiles({name:"card.png",mimeType:"image/png",buffer:image});
 await expect(page.getByLabel("말씀",{exact:true})).toHaveValue("내 안에 거하라 나도 너희 안에 거하리라");
 await expect(page.getByLabel("성경 구절",{exact:true})).toHaveValue("요 15:4");
 await page.getByLabel("성경 구절",{exact:true}).fill("요한복음 15:4");
 const saving=page.waitForResponse(r=>r.url().endsWith("/api/year-word")&&r.request().method()==="POST");
 await page.getByRole("button",{name:"저장",exact:true}).click();
 const saved=await(await saving).json();
 await expect(page.getByText("내 안에 거하라 나도 너희 안에 거하리라",{exact:true})).toBeVisible();
 await page.reload();await expect(page.getByText("내 안에 거하라 나도 너희 안에 거하리라",{exact:true})).toBeVisible();
 expect((await page.request.delete("/api/year-word/"+saved.id,{data:{version:1}})).status()).toBe(200);
});
