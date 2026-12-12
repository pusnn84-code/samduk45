import {test,expect} from '@playwright/test';
import postgres from 'postgres';
import {randomUUID} from 'node:crypto';
import {noisySamjiPdf} from '../fixtures/samji-noisy-pdf.mjs';
import {login,expectNoOverflow} from './helpers';
test.use({serviceWorkers:'block'});
test('a large score is compressed, questions stay intact on score failure, and the JPEG document can be saved',async({page},info)=>{
 test.skip(process.env.E2E_DATABASE_READY!=='1','Disposable CI database only');test.setTimeout(120000);
 const url=new URL(process.env.DATABASE_URL!);if(process.env.CI!=='true'||!['localhost','127.0.0.1'].includes(url.hostname)||url.pathname!=='/prayer_e2e')throw Error('DISPOSABLE_DATABASE_REQUIRED');
 const db=postgres(url.toString(),{ssl:'require',prepare:false,max:1});let id:string|undefined;
 const fixture=noisySamjiPdf();expect(fixture.length).toBeLessThan(3*1024*1024);
 try{
  await login(page,'admin');await page.setViewportSize({width:390,height:844});await page.goto('/samji');await page.getByRole('button',{name:'PDF 올리기',exact:true}).click();
  const uploader=page.getByRole('region',{name:'샘지 PDF 올리기',exact:true});
  await uploader.locator('input[type="file"]').setInputFiles({name:'synthetic-'+randomUUID()+'.pdf',mimeType:'application/pdf',buffer:fixture});
  await expect(uploader.getByText('자동 입력된 내용을 확인하고 필요한 부분만 수정해 주세요.',{exact:true})).toBeVisible({timeout:60000});
  await expect(uploader.getByLabel('자료 날짜',{exact:true})).toHaveValue('2026-12-13');await expect(uploader.getByLabel('말씀 제목',{exact:true})).toHaveValue('합성 말씀 제목');
  const questions=uploader.getByLabel('질문 내용',{exact:true});await expect(questions).toHaveCount(4);await expect(questions.nth(0)).toHaveValue('합성 질문 하나?');await expect(questions.nth(3)).toHaveValue('합성 나눔 둘?');
  const image=uploader.getByRole('img',{name:'PDF에서 가져온 찬양 악보',exact:true});await expect(image).toBeVisible();const src=await image.getAttribute('src');expect(src).toMatch(/^data:image\/jpeg;base64,/);expect(src!.length).toBeLessThanOrEqual(500000);
  const failed=await page.evaluate(async()=>{
   const input=document.querySelector<HTMLInputElement>('input[type="file"]');if(!input?.files?.[0]||!window.samjiPdfRead)throw Error('MISSING_FIXTURE');
   const previous=HTMLCanvasElement.prototype.toDataURL;
   try{HTMLCanvasElement.prototype.toDataURL=()=>{throw Error('SYNTHETIC_ENCODER_FAILURE');};const result=await window.samjiPdfRead(input.files[0]);return {text:result.text,score:!!result.scoreImage,warnings:result.warnings};}
   finally{HTMLCanvasElement.prototype.toDataURL=previous;}
  });
  expect(failed.text).toContain('합성 질문 하나?');expect(failed.score).toBe(false);expect(failed.warnings).toHaveLength(1);
  await expectNoOverflow(page);await page.screenshot({path:info.outputPath('samji-score-import-mobile.png'),fullPage:true});
  const sent=page.waitForResponse(r=>r.url().endsWith('/api/samji')&&r.request().method()==='POST');await uploader.getByRole('button',{name:'확인한 자료 게시하기',exact:true}).click();const response=await sent;expect(response.status()).toBe(201);id=(await response.json()).id;
  await expect(page.getByRole('heading',{name:'은혜의 샘지',exact:true})).toBeVisible();
  const result=await(await page.request.get('/api/samji/'+id)).json();expect(result.document.content.filter((block:{kind:string})=>block.kind==='question')).toHaveLength(4);expect(result.document.content.find((block:{kind:string})=>block.kind==='hymn').scoreImage).toMatch(/^data:image\/jpeg;base64,/);
 }finally{if(id){await db`delete from prayer_app.samji_records where document_id=${id}::uuid`;await db`delete from prayer_app.samji_documents where id=${id}::uuid`;}await db.end();}
});
