import {test,expect} from "@playwright/test";
import {randomUUID} from "node:crypto";
import {login,expectNoOverflow} from "./helpers";
test.use({serviceWorkers:"block"});
test("copy icons copy another member's meditation text with feedback, preserve drafts and handle a rejected clipboard",async({page,browser},info)=>{
 test.skip(process.env.E2E_DATABASE_READY!=="1","Disposable CI only");test.setTimeout(90000);
 await login(page,"admin");
 const date="2026-12-22",ids=[randomUUID(),randomUUID()],texts=["첫 줄의 묵상 <은혜> & 사랑\n둘째 줄도 그대로 복사합니다.","또 다른 묵상입니다."];
 const ctx=await browser.newContext({serviceWorkers:"block",viewport:{width:390,height:844}}),member=await ctx.newPage();
 try{
  for(let i=0;i<ids.length;i++)expect((await page.request.post("/api/bible-reading/shares",{data:{id:ids[i],date,sharing:texts[i],sharingAnonymous:false}})).status()).toBe(200);
  await ctx.addInitScript(()=>{
   Object.assign(window,{__meditationCopies:[]});
   Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async(text:string)=>{(Reflect.get(window,"__meditationCopies") as string[]).push(text);}}});
  });
  await login(member);await member.goto("/bible-reading?date="+date);
  const post=member.locator(".bible-reading-lines>li").filter({has:member.locator("p").filter({hasText:texts[0]})}).first();
  const second=member.locator(".bible-reading-lines>li").filter({hasText:texts[1]}).first();
  const draft=member.getByRole("textbox",{name:"나의 묵상",exact:true});await draft.fill("작성 중인 내 묵상");
  await expect(post).toBeVisible();await expect(post.getByRole("button",{name:"수정",exact:true})).toHaveCount(0);await expect(post.getByRole("button",{name:"삭제",exact:true})).toHaveCount(0);
  await post.getByRole("button",{name:"복사하기",exact:true}).click();
  await expect.poll(()=>member.evaluate(()=>Reflect.get(window,"__meditationCopies"))).toEqual([texts[0]]);
  await expect(post.getByRole("button",{name:"복사 완료",exact:true})).toBeVisible();await expect(second.getByRole("button",{name:"복사하기",exact:true})).toBeVisible();
  await expect(draft).toHaveValue("작성 중인 내 묵상");await expectNoOverflow(member);
  await member.screenshot({path:info.outputPath("meditation-copy-icon-mobile.png"),fullPage:false});
  await expect(post.getByRole("button",{name:"복사하기",exact:true})).toBeVisible({timeout:5000});
  await member.evaluate(()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async()=>{throw new DOMException("Denied","NotAllowedError");}}}));
  await post.getByRole("button",{name:"복사하기",exact:true}).click();await expect(post.getByRole("alert")).toContainText("복사하지 못했습니다.");
  await expect(post.getByRole("button",{name:"복사 완료",exact:true})).toHaveCount(0);await expect(draft).toHaveValue("작성 중인 내 묵상");
  await expectNoOverflow(member);
  await member.evaluate(()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async(text:string)=>{(Reflect.get(window,"__meditationCopies") as string[]).push(text);}}}));
  await post.getByRole("button",{name:"복사하기",exact:true}).click();await expect(post.getByRole("button",{name:"복사 완료",exact:true})).toBeVisible();await expect(post.getByRole("alert")).toHaveCount(0);
 }finally{
  await ctx.close();for(const id of ids)await page.request.delete("/api/bible-reading/shares",{data:{id,date}});
 }
});
