import {randomUUID,createHash} from "node:crypto";
import sharp from "sharp";
import {expect,test,type Locator} from "@playwright/test";
import {login,expectNoOverflow} from "./helpers";
test.use({serviceWorkers:"block"});
test("posts show a natural-ratio first photo and count while all navigation stays in the large viewer",async({page},info)=>{
 test.skip(process.env.E2E_DATABASE_READY!=="1","Disposable CI database required");test.setTimeout(150000);
 const database=new URL(process.env.DATABASE_URL!);if(process.env.CI!=="true"||!["localhost","127.0.0.1"].includes(database.hostname)||database.pathname!=="/prayer_e2e")throw Error("DISPOSABLE_CI_DATABASE_REQUIRED");
 await page.setViewportSize({width:360,height:800});await login(page);
 const images=await Promise.all([[640,360],[480,640],[500,500],[1024,256],[300,1600]].map(async([width,height],i)=>{
  const bytes=await sharp({create:{width,height,channels:3,background:["#b5d9e3","#d4c8b8","#b8cec0","#d9c7d2","#c3ccdf"][i]}}).png().toBuffer();
  return {bytes,name:"sizing-"+i+".png",size:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")};
 }));
 const folders=(await(await page.request.get("/api/community/folders")).json()).folders,ids:string[]=[];
 async function fits(cover:Locator){
  await expect.poll(()=>cover.locator(".community-photo-window img").evaluate(el=>{
   const image=el as HTMLImageElement;if(!image.complete||!image.naturalWidth)return 999;
   const box=image.getBoundingClientRect();return Math.abs(box.height-box.width*image.naturalHeight/image.naturalWidth);
  })).toBeLessThan(2);
  await expectNoOverflow(page);
 }
 try{
  for(const [caseIndex,order]of [[0,1,2,3,4],[1,0,2,3,4]].entries()){
   const id=randomUUID();ids.push(id);const base="/api/community/posts/"+id,files=order.map(i=>images[i]);
   expect((await page.request.post("/api/community/posts",{data:{id,folderId:folders.find((f:{textOnly?:boolean})=>!f.textOnly).id,title:"첫 사진 비율 검증 "+caseIndex,body:"서로 다른 크기의 사진",files:files.map(({name,size,sha256})=>({name,size,sha256}))}})).status()).toBe(201);
   for(const [slot,file]of files.entries())expect((await page.request.put(base+"/files/"+slot+"/chunks/0",{data:file.bytes,headers:{"content-type":"application/octet-stream"}})).ok()).toBe(true);
   expect((await page.request.post(base+"/publish")).ok()).toBe(true);
   await page.goto("/community?post="+id);
   const cover=page.locator(".community-photo-cover:visible");await expect(cover).toHaveCount(1);await expect(cover.locator("img")).toHaveCount(1);
   await expect(cover.locator(".community-photo-counter")).toHaveText("5장");await expect(cover.locator(".community-photo-track,.community-photo-controls")).toHaveCount(0);
   await expect(cover.locator("img")).toHaveAttribute("alt",files[0].name);await fits(cover);
   for(const width of [900,360]){await page.setViewportSize({width,height:800});await fits(cover);}
   const height=await cover.locator(".community-photo-window").evaluate(el=>el.getBoundingClientRect().height);
   const opener=cover.getByRole("button",{name:"사진 5장 크게 보기",exact:true});await opener.click();
   const viewer=page.getByRole("dialog",{name:"사진 크게 보기"});await expect(viewer).toBeVisible();await expect(viewer.getByRole("status")).toHaveText("1 / 5");
   await expect(viewer.getByRole("button",{name:/확대|축소|\\+|−/})).toHaveCount(0);
   for(let i=1;i<=5;i++){
    await viewer.getByRole("button",{name:i+"번째 사진",exact:true}).click();
    await expect.poll(()=>viewer.locator('.community-photo-slide[aria-hidden="false"] img').evaluate(el=>(el as HTMLImageElement).complete&&(el as HTMLImageElement).naturalWidth>0)).toBe(true);
    expect(await viewer.locator('.community-photo-slide[aria-hidden="false"] img').evaluate(el=>getComputedStyle(el).objectFit)).toBe("contain");
   }
   await page.setViewportSize({width:900,height:900});await expect(viewer.getByRole("status")).toHaveText("5 / 5");
   await page.setViewportSize({width:360,height:800});await expect(viewer.getByRole("status")).toHaveText("5 / 5");
   await viewer.getByRole("button",{name:"사진 닫기",exact:true}).click();await expect(viewer).toHaveCount(0);await expect(opener).toBeFocused();
   expect(await page.evaluate(()=>document.body.style.overflow)).not.toBe("hidden");
   await fits(cover);await expect(cover.locator("img")).toHaveAttribute("alt",files[0].name);
   expect(Math.abs(await cover.locator(".community-photo-window").evaluate(el=>el.getBoundingClientRect().height)-height)).toBeLessThan(2);
   await opener.click();await expect(viewer.getByRole("status")).toHaveText("1 / 5");await page.keyboard.press("Escape");await expect(viewer).toHaveCount(0);
   await page.screenshot({path:info.outputPath(caseIndex?"first-portrait-cover.png":"first-landscape-cover.png")});
   await page.goto("/community");
   const feed=page.locator(".doran-post:visible").filter({has:page.locator('img[src*="/posts/'+id+'/"]')}).locator(".community-photo-cover");
   await expect(feed.locator("img")).toHaveCount(1);await expect(feed.locator(".community-photo-counter")).toHaveText("5장");await expect(feed.locator(".community-photo-controls")).toHaveCount(0);await fits(feed);
   const before=page.url();await feed.getByRole("button",{name:"사진 5장 크게 보기",exact:true}).click();await expect(viewer).toBeVisible();expect(page.url()).toBe(before);await page.keyboard.press("Escape");
  }
 }finally{for(const id of ids)await page.request.delete("/api/community/posts/"+id);}
});
