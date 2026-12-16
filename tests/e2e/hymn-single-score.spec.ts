import {test,expect} from "@playwright/test";
import {login,expectNoOverflow} from "./helpers";
test.use({serviceWorkers:"block"});
test("hymns show only the retained score and removed variants cannot be fetched",async({page},info)=>{
 test.skip(process.env.E2E_DATABASE_READY!=="1","Disposable CI database only");
 await login(page);await page.setViewportSize({width:390,height:844});
 for(const [number,file,removed] of [[127,"127-3",["127-1","127-2"]],[339,"339-1",["339-2"]],[539,"539-1",["539-2"]],[94,"94-3",["94-1","94-2"]]] as const){
  await page.goto("/scripture/hymns/"+number);
  const image=page.locator(".scripture-score img");
  await expect(image).toHaveCount(1);await expect(image).toHaveAttribute("src","/api/scripture/hymn-score/"+file);
  await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(100);
  await expect(page.getByRole("combobox")).toHaveCount(0);
  await expect(page.getByRole("heading",{name:new RegExp("^"+number+"장")})).toHaveCount(0);
  for(const old of removed)expect((await page.request.get("/api/scripture/hymn-score/"+old)).status()).toBe(404);
  await expectNoOverflow(page);
 }
 await page.screenshot({path:info.outputPath("single-retained-hymn-score.png"),fullPage:false});
});
