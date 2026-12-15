import {test,expect} from "@playwright/test";
import {randomUUID} from "node:crypto";
import {writeFile} from "node:fs/promises";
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
 await page.reload();await expect(page.getByRole("img",{name:/내 안에 거하라 1/})).toBeVisible();await expectNoOverflow(page);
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
 await page.getByLabel("말씀",{exact:true}).fill("수정한 나의 말씀");await page.getByRole("button",{name:"확인",exact:true}).click();await expect(page.getByRole("img",{name:/수정한 나의 말씀/})).toBeVisible();
 list=await(await page.request.get("/api/year-word?year=2026")).json();
 for(const id of ids){const c=list.cards.find((c:{id:string})=>c.id===id);expect((await page.request.delete("/api/year-word/"+id,{data:{version:c.version}})).status()).toBe(200);}
 await page.goto("/questions");await expect(page.getByRole("tab",{name:"기도제목",exact:true})).toHaveAttribute("aria-selected","true");
 await page.getByRole("tab",{name:"질문있어요",exact:true}).click();await expect(page.getByRole("heading",{name:"질문있어요",exact:true})).toBeVisible();
 await expectNoOverflow(page);await page.screenshot({path:testInfo.outputPath("prayer-question-hub.png"),fullPage:false});
 await page.goto("/questions?tab=questions");await expect(page.getByRole("tab",{name:"질문있어요",exact:true})).toHaveAttribute("aria-selected","true");
 await page.goto("/prayer-requests");await expect(page.getByRole("heading",{name:"기도요청",exact:true})).toBeVisible();
});
test("manual family cards use aliases, editable scripture and private confirmation",async({page,browser},testInfo)=>{
 test.setTimeout(90000);await page.setViewportSize({width:390,height:844});await login(page);await page.goto("/year-word");
 await expect(page.getByRole("button",{name:"사진 찍기",exact:true})).toHaveCount(0);
 await expect(page.getByRole("button",{name:"사진 올리기",exact:true})).toHaveCount(0);
 await expect(page.getByRole("group",{name:"말씀 대상별 보기"})).toHaveCount(0);
 await page.getByRole("button",{name:"＋ 말씀카드 추가",exact:true}).click();
 await expect(page.getByLabel("누구의 말씀인가요?",{exact:true})).toHaveCount(0);
 await expect(page.getByLabel("이름")).toHaveCount(0);
 await expect(page.getByLabel("누구에게 주신 말씀인가요?",{exact:true})).toHaveValue("");
 await expect(page.getByLabel("누구에게 주신 말씀인가요?",{exact:true})).toHaveAttribute("placeholder","이름을 적어주세요");
 await page.getByLabel("누구에게 주신 말씀인가요?",{exact:true}).fill("김은혜");
 const input=page.getByLabel("성경 구절",{exact:true}),word=page.getByLabel("말씀",{exact:true});
 for(const value of ["요15:4","요한복음 15장 4절","요 15장 4절"]){
  await input.fill(value);await expect(word).toHaveValue(/내 안에 거하라 나도 너희 안에 거하리라/);
 }
 await word.fill("내 안에 거하라 나도 너희 안에 거하리라");
 await input.fill("요한복음15:4");
 await expect(word).toHaveValue("내 안에 거하라 나도 너희 안에 거하리라");
 const saving=page.waitForResponse(r=>r.url().endsWith("/api/year-word")&&r.request().method()==="POST");
 await page.getByRole("button",{name:"확인",exact:true}).click();const id=(await(await saving).json()).id;
 await expect(page.getByText("김은혜",{exact:true})).toBeVisible();await expect(page.locator(".year-word-card-text")).toHaveText("내 안에 거하라 나도 너희 안에 거하리라");
 await page.reload();await expect(page.getByText("김은혜",{exact:true})).toBeVisible();
 await expect(page.locator(".year-word-card-text")).toHaveText("내 안에 거하라 나도 너희 안에 거하리라");
 await expect(page.locator(".year-word-card-reference")).toHaveText("요한복음 15:4");
 const card=(await(await page.request.get("/api/year-word?year=2026")).json()).cards.find((c:{id:string})=>c.id===id);
 expect(card).toMatchObject({relation:"other",personName:"김은혜",word:"내 안에 거하라 나도 너희 안에 거하리라"});
 expect((await page.request.get("/api/year-word/"+id+"/photo")).status()).toBe(404);
 await expect(page.getByRole("button",{name:"본인",exact:true})).toHaveCount(0);
 await expect(page.getByRole("button",{name:"지인",exact:true})).toHaveCount(0);
 await expect(page.getByRole("group",{name:"말씀 대상별 보기"})).toHaveCount(0);
 await expect(page.locator(".year-word-card")).toHaveCount(1);
 await expect(page.locator(".year-word button").last()).toHaveText("＋ 말씀카드 추가");
 await expectNoOverflow(page);await page.screenshot({path:testInfo.outputPath("family-card.png"),fullPage:false});
 const context=await browser.newContext({ignoreHTTPSErrors:true,serviceWorkers:"block"}),other=await context.newPage();
 try{await login(other,"admin");const own=await(await other.request.get("/api/year-word")).json();expect(own.cards.some((c:{id:string})=>c.id===id)).toBe(false);
 expect((await other.request.post("/api/year-word",{multipart:{card:JSON.stringify({...card,word:"changed"})}})).status()).toBe(404);
 }finally{await context.close();}
 await page.getByRole("button",{name:"말씀 1 수정",exact:true}).click();
 await expect(word).toHaveValue("내 안에 거하라 나도 너희 안에 거하리라");
 await page.getByLabel("누구에게 주신 말씀인가요?",{exact:true}).fill("아들");
 await page.getByRole("button",{name:"확인",exact:true}).click();await expect(page.locator(".year-word-person")).toHaveText("아들");
 expect((await page.request.delete("/api/year-word/"+id,{data:{version:2}})).status()).toBe(200);
});
test("late automatic results never overwrite a user's shortened scripture",async({page})=>{
 await login(page);await page.goto("/year-word");
 await page.route("**/api/year-word/passage?*",async route=>{const r=await route.fetch();await new Promise(resolve=>setTimeout(resolve,700));await route.fulfill({response:r});});
 await page.getByRole("button",{name:"＋ 말씀카드 추가",exact:true}).click();
 await page.getByLabel("누구에게 주신 말씀인가요?",{exact:true}).fill("김은혜");
 await page.getByLabel("성경 구절",{exact:true}).fill("요15:4");
 await page.getByLabel("말씀",{exact:true}).fill("내 안에 거하라");
 await expect(page.getByRole("button",{name:"확인",exact:true})).toBeEnabled();
 await expect(page.getByLabel("말씀",{exact:true})).toHaveValue("내 안에 거하라");
 await page.getByLabel("성경 구절",{exact:true}).fill("요15:99");
 await expect(page.getByRole("button",{name:"확인",exact:true})).toBeDisabled();
 await page.getByRole("button",{name:"취소",exact:true}).click();
});

test("fullscreen illustrated cards export the displayed PNG and share the chosen card",async({page},testInfo)=>{
 test.setTimeout(90000);await page.setViewportSize({width:390,height:844});await login(page);
 const ids:string[]=[randomUUID(),randomUUID()];
 for(const [i,id]of ids.entries())expect((await page.request.post("/api/year-word",{multipart:{card:JSON.stringify({id,year:2026,word:i?"강하고 담대하라":"내 안에 거하라 나도 너희 안에 거하리라",reference:i?"여호수아 1:9":"요한복음 15:4",version:0,relation:"other",personName:i?"아들":"김은혜"})}})).status()).toBe(200);
 try{
  await page.addInitScript(()=>{
   Object.defineProperty(navigator,"canShare",{configurable:true,value:()=>true});
   Object.defineProperty(navigator,"share",{configurable:true,value:async(data:{files:File[];title:string})=>{
    const bytes=new Uint8Array(await data.files[0].arrayBuffer());
    Object.assign(window,{__wordShare:{name:data.files[0].name,type:data.files[0].type,size:bytes.length,signature:Array.from(bytes.slice(0,8))}});
   }});
  });
  await page.goto("/year-word");await expect(page.locator(".year-word-card")).toHaveCount(2);
  await expect(page.getByRole("button",{name:"이미지 저장",exact:true})).toHaveCount(0);
  await expect(page.getByRole("button",{name:"공유하기",exact:true})).toHaveCount(0);
  const verses=page.locator(".year-word-verse");
  await verses.first().click();await expect(verses.first()).toHaveAttribute("aria-expanded","true");
  const dialog=page.getByRole("dialog",{name:"말씀카드",exact:true});await expect(dialog).toBeVisible();
  const save=page.getByRole("button",{name:"이미지 저장",exact:true});
  await expect(save).toBeEnabled();
  const downloadPromise=page.waitForEvent("download");await save.click();const download=await downloadPromise;
  expect(download.suggestedFilename()).toBe("올해의말씀_2026_김은혜.png");
  const stream=await download.createReadStream();const parts:Buffer[]=[];for await(const part of stream!)parts.push(Buffer.from(part));const png=Buffer.concat(parts);
  expect(Array.from(png.subarray(0,8))).toEqual([137,80,78,71,13,10,26,10]);
  const sharp=(await import("sharp")).default,meta=await sharp(png).metadata();
  expect(meta.width).toBe(1080);expect(meta.height).toBeGreaterThan(1000);expect(meta.height).toBeLessThanOrEqual(13500);
  await writeFile(testInfo.outputPath("exported-word.png"),png,{mode:0o644});
  await page.getByRole("button",{name:"공유하기",exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>Reflect.get(window,"__wordShare"))).toMatchObject({name:"올해의말씀_2026_김은혜.png",type:"image/png",signature:[137,80,78,71,13,10,26,10]});
  await page.getByRole("button",{name:"말씀카드 닫기",exact:true}).click();await expect(dialog).toHaveCount(0);
  await verses.last().click();
  await expect(verses.first()).toHaveAttribute("aria-expanded","false");await expect(verses.last()).toHaveAttribute("aria-expanded","true");
  await expect(save).toBeEnabled();
  const second=page.waitForEvent("download");await save.click();expect((await second).suggestedFilename()).toBe("올해의말씀_2026_아들.png");
  await expectNoOverflow(page);await page.screenshot({path:testInfo.outputPath("word-tap-actions.png"),fullPage:false});
  let unexpected=0;page.on("download",()=>unexpected++);
  await page.evaluate(()=>Object.defineProperty(navigator,"share",{configurable:true,value:async()=>{Object.assign(window,{__shareCancelled:true});throw new DOMException("Cancelled","AbortError");}}));
  await page.getByRole("button",{name:"공유하기",exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>Reflect.get(window,"__shareCancelled"))).toBe(true);
  await expect(page.getByRole("button",{name:"공유하기",exact:true})).toBeEnabled();expect(unexpected).toBe(0);
  await page.evaluate(()=>Object.defineProperty(navigator,"canShare",{configurable:true,value:()=>false}));
  const fallback=page.waitForEvent("download");await page.getByRole("button",{name:"공유하기",exact:true}).click();expect((await fallback).suggestedFilename()).toBe("올해의말씀_2026_아들.png");
  await page.keyboard.press("Escape");await expect(save).toHaveCount(0);await expect(verses.last()).toBeFocused();
  await expect(page.locator(".year-word button").last()).toHaveText("＋ 말씀카드 추가");
 }finally{for(const id of ids)await page.request.delete("/api/year-word/"+id,{data:{version:1}});}
});

test("own cards display the saved design; only the pastor can browse member words",async({page,browser},testInfo)=>{
 test.setTimeout(120000);await page.setViewportSize({width:390,height:844});await login(page);
 const self=(await(await page.request.get("/api/year-word")).json()).selfName;
 const ids:string[]=[randomUUID(),randomUUID()];
 for(const [i,id]of ids.entries())expect((await page.request.post("/api/year-word",{multipart:{card:JSON.stringify({id,year:2026,word:i?"강하고 담대하라":"내 안에 거하라 나도 너희 안에 거하리라",reference:i?"여호수아 1:9":"요한복음 15:4",version:0,relation:"other",personName:i?"아들":self})}})).status()).toBe(200);
 const context=await browser.newContext({ignoreHTTPSErrors:true,serviceWorkers:"block"}),admin=await context.newPage();
 try{
  expect((await page.request.get("/api/year-word/members?year=2026")).status()).toBe(403);
  await page.goto("/year-word");await expect(page.locator(".year-word-own-image")).toHaveCount(1);
  await expect(page.locator(".year-word-own-image")).toBeVisible();
  await expect(page.locator(".year-word-card-text")).toHaveText("강하고 담대하라");
  await expect(page.getByText("성도 말씀 보기",{exact:true})).toHaveCount(0);
  await page.screenshot({path:testInfo.outputPath("own-card-and-family-card.png"),fullPage:true});
  await page.getByRole("button",{name:`${self} 말씀카드 크게 보기`,exact:true}).click();
  await expect(page.getByRole("dialog")).toBeVisible();await expect(page.getByRole("button",{name:"이미지 저장",exact:true})).toBeEnabled();
  const same=await page.evaluate(()=>document.querySelector<HTMLImageElement>(".year-word-own-image")?.src===document.querySelector<HTMLImageElement>(".year-word-full-image img")?.src);expect(same).toBe(false);
  const layout=await page.evaluate(()=>{
   const own=document.querySelector<HTMLImageElement>(".year-word-own-image")!,full=document.querySelector<HTMLImageElement>(".year-word-full-image img")!;
   const pixel=(image:HTMLImageElement)=>{const c=document.createElement("canvas");c.width=1;c.height=1;const ctx=c.getContext("2d")!;ctx.drawImage(image,80,80,1,1,0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data).slice(0,3);};
   return {ownHeight:own.naturalHeight,fullHeight:full.naturalHeight,ownPixel:pixel(own),fullPixel:pixel(full)};
  });
  expect(layout.fullHeight).toBeGreaterThan(layout.ownHeight);expect(layout.fullPixel).toEqual([237,246,250]);expect(layout.ownPixel).not.toEqual(layout.fullPixel);await expect(page.locator(".year-word-common h3")).toHaveCount(1);
  await page.screenshot({path:testInfo.outputPath("fullscreen-own-card.png"),fullPage:false});
  await page.keyboard.press("Escape");
  await login(admin,"admin");const memberResponse=await admin.request.get(`/api/year-word/members?year=2026&q=${encodeURIComponent(self)}`);expect(memberResponse.status()).toBe(200);
  expect(memberResponse.headers()["cache-control"]).toBe("private, no-store");
  const all=await memberResponse.json();expect(all.cards.filter((c:{id:string})=>ids.includes(c.id))).toHaveLength(2);
  expect(all.cards.find((c:{id:string})=>c.id===ids[0])).toMatchObject({ownerName:self,personName:self});
  expect(all.cards.every((c:Record<string,unknown>)=>!("photo_data" in c)&&!("phone" in c))).toBe(true);
  await admin.goto("/year-word");await admin.locator("summary").filter({hasText:"성도 말씀 보기"}).click();
  const members=admin.getByRole("region",{name:"성도 말씀 보기",exact:true});await members.getByLabel("이름",{exact:true}).fill(self);await members.getByRole("button",{name:"검색",exact:true}).click();
  await expect(members.getByText("2개의 말씀카드",{exact:true})).toBeVisible();
  await expect(members.getByRole("button",{name:/수정|삭제/})).toHaveCount(0);
  await members.locator(".year-word-verse").first().click();await expect(admin.getByRole("dialog")).toBeVisible();await expect(admin.getByRole("button",{name:"이미지 저장",exact:true})).toBeEnabled();
  await admin.screenshot({path:testInfo.outputPath("pastor-member-word.png"),fullPage:false});
  await admin.keyboard.press("Escape");
  expect((await admin.request.post("/api/year-word",{multipart:{card:JSON.stringify({id:ids[0],year:2026,word:"forged",reference:"요 15:4",version:1})}})).status()).toBe(404);
  const anonymous=await browser.newContext({ignoreHTTPSErrors:true});try{expect((await anonymous.request.get(new URL("/api/year-word/members?year=2026",page.url()).href)).status()).toBe(401);}finally{await anonymous.close();}
 }finally{await context.close();for(const id of ids)await page.request.delete("/api/year-word/"+id,{data:{version:1}});}
});

test("shield and remembrance verses use meaningful art and preserve the church logo proportions",async({page},testInfo)=>{
 test.setTimeout(90000);await page.setViewportSize({width:390,height:844});await login(page);
 const examples=[{id:randomUUID(),word:"여호와 하나님은 해요 방패이시라",reference:"시편 84:11",personName:"방패 말씀",art:"31"},{id:randomUUID(),word:"너는 하나님께서 하신 일을 기억하고 높일지니라",reference:"욥기 36:24",personName:"기억 말씀",art:"21"}];
 try{
  for(const e of examples)expect((await page.request.post("/api/year-word",{multipart:{card:JSON.stringify({id:e.id,year:2026,word:e.word,reference:e.reference,version:0,relation:"other",personName:e.personName})}})).status()).toBe(200);
  await page.goto("/year-word");
  for(const [i,e]of examples.entries()){
   const asset=page.waitForResponse(r=>new URL(r.url()).pathname===`/year-word-art/${e.art}.webp`);
   await page.locator(".year-word-verse").filter({hasText:e.word}).click();expect((await asset).ok()).toBe(true);
   const save=page.getByRole("button",{name:"이미지 저장",exact:true});await expect(save).toBeEnabled();
   const waiting=page.waitForEvent("download");await save.click();const download=await waiting,stream=await download.createReadStream(),chunks:Buffer[]=[];
   for await(const chunk of stream!)chunks.push(Buffer.from(chunk));const png=Buffer.concat(chunks);
   await writeFile(testInfo.outputPath(`meaningful-art-${e.art}.png`),png,{mode:0o644});
   const sharp=(await import("sharp")).default,meta=await sharp(png).metadata();
   const {data,info}=await sharp(png).extract({left:0,top:meta.height!-160,width:meta.width!,height:160}).removeAlpha().raw().toBuffer({resolveWithObject:true});
   let left=info.width,right=0,top=info.height,bottom=0;
   for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){const p=(y*info.width+x)*info.channels;if(data[p]<90&&data[p+1]<90&&data[p+2]<90){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}}
   const ratio=(right-left+1)/(bottom-top+1);expect(ratio).toBeGreaterThan(3.4);expect(ratio).toBeLessThan(3.9);
   if(i===0)await page.screenshot({path:testInfo.outputPath("shield-card.png"),fullPage:false});
   await page.keyboard.press("Escape");
  }
 }finally{for(const e of examples)await page.request.delete("/api/year-word/"+e.id,{data:{version:1}});}
});
