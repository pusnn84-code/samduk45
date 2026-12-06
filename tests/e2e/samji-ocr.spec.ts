import {test,expect} from '@playwright/test';
import {login,expectNoOverflow} from './helpers';
test.use({serviceWorkers:'block'});
function imagePdf(images:string[],selectableCover=false){
 const bytes=images.map(x=>Buffer.from(x.split(',')[1],'base64'));
 const stream=(value:Buffer,dict='')=>Buffer.concat([Buffer.from('<< '+dict+' /Length '+value.length+' >>\nstream\n'),value,Buffer.from('\nendstream')]);
 const objects:Buffer[]=[Buffer.from('<< /Type /Catalog /Pages 2 0 R >>'),Buffer.from('<< /Type /Pages /Kids [3 0 R 6 0 R] /Count 2 >>')];
 for(let i=0;i<2;i++){const page=3+i*3,content=page+1,image=page+2;
  objects.push(Buffer.from('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841 595] /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> /XObject << /Im0 '+image+' 0 R >> >> /Contents '+content+' 0 R >>'));
  const selectable=selectableCover&&i===0?' BT /F1 10 Tf 50 12 Td ('+'Selectable cover text without section headings. '.repeat(5)+') Tj ET':'';
  objects.push(stream(Buffer.from('q 841 0 0 595 0 0 cm /Im0 Do Q'+selectable)));
  objects.push(stream(bytes[i],'/Type /XObject /Subtype /Image /Width 1682 /Height 1190 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode'));
 }
 const chunks=[Buffer.from('%PDF-1.4\n')],offsets=[0];let size=chunks[0].length;
 objects.forEach((obj,i)=>{offsets.push(size);const part=Buffer.concat([Buffer.from((i+1)+' 0 obj\n'),obj,Buffer.from('\nendobj\n')]);chunks.push(part);size+=part.length;});
 const xref='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+size+'\n%%EOF';
 return Buffer.concat([...chunks,Buffer.from(xref)]);
}
for(const selectableCover of [false,true])test(`${selectableCover?'mixed text and image':'scanned'} fixed-layout PDF becomes editable questions and its own captured hymn score`,async({page},testInfo)=>{
 test.setTimeout(240000);await login(page,'admin');await page.goto('/samji');
 await page.evaluate(()=>document.fonts.load('400 28px "Samji Gyeonggi Batang"','마음을 여는 시간 감사 사랑 기도'));
 const images=await page.evaluate(()=>{
  const cover=document.createElement('canvas'),inside=document.createElement('canvas');
  for(const c of [cover,inside]){c.width=1682;c.height=1190;const ctx=c.getContext('2d')!;ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='black';ctx.font='28px "Samji Gyeonggi Batang"';}
  const a=cover.getContext('2d')!;a.fillText('찬송가 246장',110,150);a.fillText('나 가나안 땅 귀한 성에',110,200);
  for(let i=0;i<5;i++){a.beginPath();a.moveTo(110,260+i*25);a.lineTo(740,260+i*25);a.stroke();}
  a.fillText('함께 찬양합니다',110,450);
  const b=inside.getContext('2d')!,text=(s:string,x:number,y:number)=>b.fillText(s,1682*x,1190*y);
  text('1) 오늘 감사한 일은 무엇인가요?',.065,.14);text('2) 함께 나눌 소식은 무엇인가요?',.065,.17);
  text('찬송가 246장 나 가나안 땅 귀한 성에',.065,.305);
  text('함께 하나님께 기도합니다.',.065,.42);
  text('베드로전서 1장 3-9절',.065,.505);text('3 하나님은 우리를 사랑하십니다.',.065,.57);
  text('말씀 속으로 “사랑의 길”',.55,.105);
  text('하나님은 우리를 사랑하십니다.',.55,.17);text('우리도 서로 사랑하며 살아갑니다.',.55,.22);
  text('1) 말씀에서 배운 사랑은 무엇인가요?',.55,.685);text('2) 오늘 실천할 일은 무엇인가요?',.55,.735);
  text('1) 가족을 위해 기도합니다.',.55,.84);text('2) 이웃을 위해 기도합니다.',.55,.875);
  return [cover.toDataURL('image/jpeg',.95),inside.toDataURL('image/jpeg',.95)];
 });
 await page.getByRole('button',{name:'PDF 올리기',exact:true}).click();
 page.on('console',message=>{if(message.text().startsWith('SAMJI_READER_TEST_FAILURE'))console.log(message.text());});
 await page.evaluate(()=>{Object.defineProperty(window,'samjiPdfRead',{configurable:true,set(value){Object.defineProperty(window,'samjiPdfRead',{configurable:true,writable:true,value:async(...args:unknown[])=>{try{return await value(...args);}catch(e){console.log('SAMJI_READER_TEST_FAILURE',String(e));throw e;}}});}});});
 await page.getByLabel('PDF 선택 (3MB 이하)',{exact:true}).setInputFiles({name:'samji_261206_.pdf',mimeType:'application/pdf',buffer:imagePdf(images,selectableCover)});
 const uploader=page.locator('.samji-upload');
 await expect(uploader.locator('fieldset')).toHaveCount(11,{timeout:180000});
 await expect(uploader.getByRole('status')).toContainText('자동 입력된 내용을 확인',{timeout:15000});
 const questions=uploader.getByLabel('질문 내용',{exact:true});await expect(questions).toHaveCount(4);
 await expect(questions.nth(0)).toHaveValue(/감사/);await expect(questions.nth(2)).toHaveValue(/사랑/);
 for(let i=0;i<4;i++)expect((await questions.nth(i).inputValue()).trim().length).toBeGreaterThan(3);
 const score=uploader.getByRole('img',{name:'PDF에서 가져온 찬양 악보',exact:true});await expect(score).toBeVisible();await expect(score).toHaveAttribute('src',/^data:image\/png;base64,/);
 await expect(uploader.locator('fieldset').nth(10).getByLabel('본문',{exact:true})).toHaveValue(/하늘에 계신/);
 await uploader.getByLabel('말씀 제목',{exact:true}).fill('이미지 샘지 자동 입력 검증');
 await questions.nth(0).fill('수정한 질문도 그대로 저장되나요?');
 for(const width of [320,390,430]){await page.setViewportSize({width,height:844});await expectNoOverflow(page);}
 await page.screenshot({path:testInfo.outputPath('samji-ocr-review.png'),fullPage:true});
 const sent=page.waitForResponse(r=>r.url().endsWith('/api/samji')&&r.request().method()==='POST');
 await uploader.getByRole('button',{name:'확인한 자료 게시하기',exact:true}).click();const response=await sent;expect(response.status()).toBe(201);const id=(await response.json()).id;
 try{
  await expect(page.locator('.samji-issue-heading strong')).toHaveText('은혜의 샘');await expect(page.locator('.samji-issue-heading time')).toHaveText('2026. 12. 06');
  await expect(page.getByRole('textbox',{name:'수정한 질문도 그대로 저장되나요?',exact:true})).toBeVisible();
  await expect(page.getByRole('img',{name:'PDF에서 가져온 찬양 악보',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'악보 보기',exact:true}).click();await expect(page.getByRole('dialog',{name:'샘지 찬양 악보',exact:true})).toBeVisible();await page.getByRole('dialog').getByRole('button',{name:'닫기',exact:true}).click();
 }finally{expect((await page.request.delete('/api/samji/'+id)).status()).toBe(200);}
});
