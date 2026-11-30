import { randomUUID,createHash } from "node:crypto";
import sharp from "sharp";
import { expect,test } from "@playwright/test";
import { login,expectNoOverflow } from "./helpers";
test.use({serviceWorkers:"block"});
test("fixed photo frames preserve layout and open a full-screen viewer without zoom controls",async({page},info)=>{
  test.skip(process.env.E2E_DATABASE_READY!=="1","Disposable CI database required");
  test.setTimeout(120000);
  const database=new URL(process.env.DATABASE_URL!);
  if(process.env.CI!=="true"||!["localhost","127.0.0.1"].includes(database.hostname)||database.pathname!=="/prayer_e2e")throw Error("DISPOSABLE_CI_DATABASE_REQUIRED");
  await page.setViewportSize({width:360,height:800});await login(page);
  const images=await Promise.all([[640,360],[480,640],[500,500],[1024,256],[300,1600]].map(async([width,height],index)=>{
    const bytes=await sharp({create:{width,height,channels:3,background:["#b5d9e3","#d4c8b8","#b8cec0","#d9c7d2","#c3ccdf"][index]}}).png().toBuffer();
    return {bytes,name:`sizing-${index}.png`,size:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")};
  }));
  const folders=(await(await page.request.get("/api/community/folders")).json()).folders;
  const id=randomUUID(),base="/api/community/posts/"+id;
  try{
    expect((await page.request.post("/api/community/posts",{data:{id,folderId:folders.find((f:{textOnly?:boolean})=>!f.textOnly).id,title:"가상 사진 비율",body:"서로 다른 크기의 사진 보기",files:images.map(({name,size,sha256})=>({name,size,sha256}))}})).status()).toBe(201);
    for(const [slot,image] of images.entries())expect((await page.request.put(`${base}/files/${slot}/chunks/0`,{data:image.bytes,headers:{"content-type":"application/octet-stream"}})).ok()).toBe(true);
    expect((await page.request.post(base+"/publish")).ok()).toBe(true);
    await page.goto("/community?post="+id);
    const gallery=page.locator(".community-photo-gallery:visible");
    await expect(gallery).toHaveCount(1);
    const dot=(n:number)=>gallery.getByRole("button",{name:`${n}번째 사진`,exact:true});
    async function fits(){
      await expect.poll(async()=>gallery.evaluate(el=>{
        const track=el.querySelector(".community-photo-track")!;
        const image=el.querySelector('.community-photo-slide[aria-hidden="false"] img') as HTMLImageElement;
        if(!image?.complete||!image.naturalWidth||!image.naturalHeight)return 999;
        const bounds=track.getBoundingClientRect();
        const expected=Math.min(bounds.width*3/4,innerHeight*.78,900);
        return Math.abs(bounds.height-expected);
      })).toBeLessThan(2);
      expect(await gallery.locator('.community-photo-slide[aria-hidden="false"] img').evaluate(el=>getComputedStyle(el).objectFit)).toBe("contain");
      expect(await gallery.evaluate(el=>el.querySelector(".community-photo-controls")!.getBoundingClientRect().top>=el.querySelector(".community-photo-window")!.getBoundingClientRect().bottom-1)).toBe(true);
      await expectNoOverflow(page);
    }
    for(let i=0;i<images.length;i++){await dot(i+1).click();await fits();await expect(dot(i+1)).toHaveAttribute("aria-current","true");}
    await dot(2).click();await fits();
    await page.setViewportSize({width:900,height:900});await fits();
    await expect(dot(2)).toHaveAttribute("aria-current","true");
    await gallery.getByRole("button",{name:"다음 사진",exact:true}).click();await fits();
    await expect(dot(3)).toHaveAttribute("aria-current","true");
    await page.setViewportSize({width:360,height:800});await fits();
    await expect(dot(3)).toHaveAttribute("aria-current","true");
    await page.reload();await fits();
    // Browsers may restore the previous horizontal scroll position on reload.
    await expect.poll(()=>gallery.evaluate(el=>{
      const track=el.querySelector(".community-photo-track") as HTMLElement;
      const selected=Array.from(el.querySelectorAll(".community-photo-dots button")).findIndex(button=>button.getAttribute("aria-current")==="true");
      return selected===Math.round(track.scrollLeft/track.clientWidth);
    })).toBe(true);
    await dot(1).click();await fits();
    await page.screenshot({path:info.outputPath("fixed-frame-landscape.png"),fullPage:true});
    await dot(2).click();await fits();await page.screenshot({path:info.outputPath("fixed-frame-portrait.png"),fullPage:true});
    console.log("PHOTO_VIEWER_BEFORE_OPEN",await gallery.evaluate(el=>({buttons:Array.from(el.querySelectorAll("button")).map(b=>({label:b.getAttribute("aria-label"),current:b.getAttribute("aria-current")})),slides:Array.from(el.querySelectorAll(".community-photo-slide")).map(s=>({hidden:s.getAttribute("aria-hidden"),inert:s.hasAttribute("inert")}))})));
    await expect(dot(2)).toHaveAttribute("aria-current","true");
    const opener=gallery.getByRole("button",{name:"sizing-1.png 크게 보기",exact:true});
    await opener.click();
    const viewer=page.getByRole("dialog",{name:"사진 크게 보기"});
    await expect(viewer).toBeVisible();
    await expect(viewer.getByRole("status")).toHaveText("2 / 5");
    await expect(viewer.getByRole("button",{name:/확대|축소|\\+|−/})).toHaveCount(0);
    await expect.poll(()=>viewer.locator('.community-photo-slide[aria-hidden="false"] img').evaluate(el=>(el as HTMLImageElement).complete&&(el as HTMLImageElement).naturalWidth>0)).toBe(true);
    expect(await page.evaluate(()=>document.body.style.overflow)).toBe("hidden");
    await viewer.getByRole("button",{name:"다음 사진",exact:true}).click();
    await expect(viewer.getByRole("status")).toHaveText("3 / 5");
    await page.keyboard.press("ArrowRight");
    await expect(viewer.getByRole("status")).toHaveText("4 / 5");
    await page.screenshot({path:info.outputPath("full-screen-photo-viewer.png"),fullPage:true});
    await viewer.getByRole("button",{name:"사진 닫기",exact:true}).click();
    await expect(viewer).toHaveCount(0);
    await expect(dot(4)).toHaveAttribute("aria-current","true");
    await expect(gallery.getByRole("button",{name:"sizing-3.png 크게 보기",exact:true})).toBeFocused();
    expect(await page.evaluate(()=>document.body.style.overflow)).not.toBe("hidden");
    await gallery.getByRole("button",{name:"sizing-3.png 크게 보기",exact:true}).click();
    await expect(viewer).toBeVisible();
    await page.keyboard.press("Escape");await expect(viewer).toHaveCount(0);
    await fits();
    await page.goto("/community");
    const feed=page.locator(".doran-post:visible").filter({has:page.locator(`img[src*="/posts/${id}/"]`)}).locator(".community-photo-gallery");
    await feed.getByRole("button",{name:"4번째 사진",exact:true}).click();
    await expect.poll(()=>feed.evaluate(el=>{
      const track=el.querySelector(".community-photo-track")!.getBoundingClientRect();
      return Math.abs(track.width/track.height-4/3);
    })).toBeLessThan(.05);
    await expectNoOverflow(page);
  }finally{await page.request.delete(base);}
});
