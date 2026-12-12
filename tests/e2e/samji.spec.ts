import {test,expect} from '@playwright/test';
import {login,expectNoOverflow} from './helpers';
import postgres from 'postgres';
function textPdf(){const stream='BT /F1 16 Tf 40 550 Td (Hello Samji PDF) Tj ET';const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 600] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`];let data='%PDF-1.4\n';const offsets=[0];for(let i=0;i<objects.length;i++){offsets.push(Buffer.byteLength(data));data+=`${i+1} 0 obj\n${objects[i]}\nendobj\n`;}const start=Buffer.byteLength(data);data+='xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;return Buffer.from(data);}
test('PDF review, inline answers, private notes, optimistic saves, score display and Q&A-only copy',async({page,browser})=>{
 test.skip(process.env.E2E_DATABASE_READY!=='1','Disposable local CI database only');test.setTimeout(150000);
 const db=postgres(process.env.DATABASE_URL!,{ssl:'require',prepare:false,max:1}),memberContext=await browser.newContext(),otherContext=await browser.newContext();let id='';
 try{
  await page.setViewportSize({width:390,height:844});await login(page,'admin');await page.goto('/');
  const nav=page.getByRole('navigation',{name:'메뉴 선택',exact:true});await expect(nav.getByRole('link',{name:'은혜의 샘지',exact:true})).toBeInViewport();
  expect(await nav.getByRole('link').count()).toBe(12);for(const link of await nav.getByRole('link').all())await expect(link).toBeInViewport();await expectNoOverflow(page);
  await page.setViewportSize({width:320,height:568});for(const link of await nav.getByRole('link').all())await expect(link).toBeInViewport();await expectNoOverflow(page);await page.setViewportSize({width:390,height:844});
  await page.goto('/samji');await page.getByRole('button',{name:'PDF 올리기',exact:true}).click();
  await page.getByLabel('PDF 선택 (3MB 이하)',{exact:true}).setInputFiles({name:'samji_261122_.pdf',mimeType:'application/pdf',buffer:textPdf()});
  const uploader=page.locator('.samji-upload');try{await expect(uploader.locator('fieldset').nth(5).getByLabel('본문',{exact:true})).toHaveValue('Hello Samji PDF',{timeout:45000});}catch(e){console.log('SAMJI_BROWSER_STATE',await page.locator('body').innerText());throw e;}
  await uploader.getByLabel('말씀 제목',{exact:true}).fill('샘지 기능 검증');await uploader.getByLabel('질문 내용',{exact:true}).nth(0).fill('오늘 감사한 일은 무엇인가요?');
  await expect(uploader.locator('fieldset')).toHaveCount(11);await expect(uploader.getByRole('button',{name:/추가|항목 삭제|위로|아래로/})).toHaveCount(0);
  await uploader.getByLabel('질문 내용',{exact:true}).nth(1).fill('함께 나눌 소식은 무엇인가요?');await uploader.getByLabel('질문 내용',{exact:true}).nth(2).fill('오늘 실천하고 싶은 일은 무엇인가요?');await uploader.getByLabel('질문 내용',{exact:true}).nth(3).fill('어떤 기도를 드릴까요?');
  await uploader.getByLabel('찬송가 번호',{exact:true}).fill('246');
  await uploader.getByLabel('찬송가 제목',{exact:true}).fill('나 가나안 땅 귀한 성에');
  const sent=page.waitForResponse(r=>r.url().endsWith('/api/samji')&&r.request().method()==='POST');await uploader.getByRole('button',{name:'확인한 자료 게시하기',exact:true}).click();const response=await sent;expect(response.status()).toBe(201);id=(await response.json()).id;
  await expect(page.getByRole('heading',{name:'샘지 기능 검증',exact:true})).toBeVisible();await expect(page.locator('.samji-hymn h4,.samji-lyrics')).toHaveCount(0);await expect(page.locator('.samji-hymn').getByRole('img',{name:'찬양 악보',exact:true}).first()).toBeVisible();await expect(page.locator('.samji-hymn')).not.toContainText('나 가나안 땅 귀한 성에');
  await page.getByRole('button',{name:'찬양 악보 크게 보기 1',exact:true}).click();const dialog=page.getByRole('dialog',{name:'246장 찬송가 악보',exact:true});await expect(dialog).toBeVisible();
  await expect.poll(async()=>await dialog.locator('img').first().evaluate((e:HTMLImageElement)=>e.naturalWidth)).toBeGreaterThan(0);await dialog.getByRole('button',{name:'닫기',exact:true}).click();
  const member=await memberContext.newPage();await member.setViewportSize({width:390,height:844});await login(member);await member.goto('/samji');
  const dateRow=member.locator('.samji-list-item[data-document-id="'+id+'"]');await expect(dateRow.getByRole('heading',{name:'2026. 11. 22',exact:true})).toBeVisible();await expect(dateRow).not.toContainText('샘지 기능 검증');await member.locator('.samji-list-item[data-document-id="'+id+'"]').click();
  const q1=member.getByLabel('오늘 감사한 일은 무엇인가요?',{exact:true}),q2=member.getByLabel('오늘 실천하고 싶은 일은 무엇인가요?',{exact:true});
  await q1.fill('오늘의 첫 감사 답변');await q2.fill('오늘의 두 번째 적용 답변');await member.getByLabel('나눔 메모 1',{exact:true}).fill('공유하면 안 되는 개인 메모');
  expect(await member.getByLabel('이름·제목',{exact:true}).count()).toBe(0);
  const saved=member.waitForResponse(r=>r.url().endsWith('/record')&&r.request().method()==='PUT');await member.getByRole('button',{name:'기록 저장',exact:true}).click();expect((await saved).status()).toBe(200);await expect(q1).toHaveAttribute('readonly','');await expect(member.getByLabel('나눔 메모 1',{exact:true})).toHaveAttribute('readonly','');await expect(member.getByRole('button',{name:'수정',exact:true})).toBeEnabled();await expect(member.getByRole('button',{name:'+ 메모 추가',exact:true})).toHaveCount(0);
  const own=await(await member.request.get('/api/samji/'+id)).json();expect(own.record.notes[0].text).toBe('공유하면 안 되는 개인 메모');expect(own.record.version).toBe(1);
  const admin=await(await page.request.get('/api/samji/'+id)).json();expect(admin.record.answers).toEqual({});expect(admin.record.notes).toEqual([]);
  const other=await otherContext.newPage();await login(other,'newcomer');expect((await(await other.request.get('/api/samji/'+id)).json()).record.answers).toEqual({});
  expect((await member.request.post('/api/samji',{data:{}})).status()).toBe(403);
  expect((await member.request.put('/api/samji/'+id+'/record',{data:{version:1,answers:own.record.answers,notes:[],ownerUserId:'other'}})).status()).toBe(400);
  expect((await member.request.put('/api/samji/'+id+'/record',{data:{version:0,answers:{},notes:[]}})).status()).toBe(409);
  await member.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async(value:string)=>{Reflect.set(window,'samjiCopiedText',value);}}}));
  await member.getByRole('button',{name:'공유하기',exact:true}).click();const copied=await member.evaluate(()=>Reflect.get(window,'samjiCopiedText'));
  expect(copied).toContain('오늘 감사한 일은 무엇인가요?');expect(copied).toContain('오늘의 두 번째 적용 답변');expect(copied).not.toContain('개인 메모');expect(copied).not.toContain('후렴');expect(copied).not.toContain('샘지 기능 검증');
  await member.getByRole('button',{name:'확인',exact:true}).click();await expect(member.getByRole('button',{name:'내 기록',exact:true})).toHaveCount(0);await member.locator('.samji-list-item[data-document-id="'+id+'"]').click();await expect(q1).toHaveValue('오늘의 첫 감사 답변');await expect(q1).toHaveAttribute('readonly','');await expect(q2).toHaveAttribute('readonly','');await member.getByRole('button',{name:'수정',exact:true}).click();await expect(q1).toBeEditable();await expect(member.getByLabel('나눔 메모 1',{exact:true})).toBeEditable();
  await q1.fill('');await member.getByRole('button',{name:'공유하기',exact:true}).click();expect(await member.evaluate(()=>Reflect.get(window,'samjiCopiedText'))).not.toContain('오늘 감사한 일은 무엇인가요?');
  await member.getByRole('button',{name:'기록 저장',exact:true}).click();await expect(q1).toHaveValue('');await expect(q1).toHaveAttribute('readonly','');await expect(member.getByRole('button',{name:'수정',exact:true})).toBeEnabled();await expectNoOverflow(member);await member.screenshot({path:'test-results/samji-inline-answers.png',fullPage:true});
  await expect(member.getByRole('button',{name:'샘지 삭제',exact:true})).toHaveCount(0);expect((await member.request.delete('/api/samji/'+id)).status()).toBe(403);
  await expect(page.locator('.samji-issue-heading strong')).toHaveText('은혜의 샘');await expect(page.locator('.samji-issue-heading time')).toHaveText('2026. 11. 22');
  const before=(await(await member.request.get('/api/samji/'+id)).json()).record;
  const replacement={...admin.document,title:'다시 올린 샘지 수정 반영',content:admin.document.content.map((b:Record<string,unknown>,i:number)=>({...b,id:crypto.randomUUID(),...(i===0?{text:'새로 정리한 첫 번째 질문입니다.'}:{})}))};delete replacement.sourceName;delete replacement.revision;
  const repost=await page.request.post('/api/samji',{multipart:{pdf:{name:'samji_261122_.pdf',mimeType:'application/pdf',buffer:textPdf()},document:JSON.stringify(replacement)}});expect(repost.status()).toBe(201);expect((await repost.json()).id).toBe(id);
  const after=await(await member.request.get('/api/samji/'+id)).json();expect(after.document.title).toBe(replacement.title);expect(after.document.content[0].text).toBe('새로 정리한 첫 번째 질문입니다.');expect(after.document.content.filter((b:{kind:string})=>b.kind==='question').map((b:{id:string})=>b.id)).toEqual(admin.document.content.filter((b:{kind:string})=>b.kind==='question').map((b:{id:string})=>b.id));expect(after.record).toEqual(before);
  const fewer={...replacement,content:replacement.content.filter((_:unknown,i:number)=>i!==7)};expect((await page.request.post('/api/samji',{multipart:{pdf:{name:'samji_261122_.pdf',mimeType:'application/pdf',buffer:textPdf()},document:JSON.stringify(fewer)}})).status()).toBe(409);
  await page.goto('/samji');await expect(page.getByRole('button',{name:'샘지 수정: '+replacement.title,exact:true})).toBeVisible();await page.getByRole('button',{name:'샘지 수정: '+replacement.title,exact:true}).click();
  const editor=page.getByRole('region',{name:'샘지 수정',exact:true});await expect(editor.getByLabel('말씀 제목',{exact:true})).toHaveValue(replacement.title);await expect(editor.getByLabel('자료 날짜',{exact:true})).toHaveValue('2026-11-22');await expect(editor.locator('input[type=file]')).toHaveCount(0);
  await editor.getByLabel('말씀 제목',{exact:true}).fill('목록에서 수정한 제목');await editor.getByLabel('자료 날짜',{exact:true}).fill('2026-12-07');await editor.getByLabel('질문 내용',{exact:true}).nth(0).fill('수정 화면에서 바꾼 질문입니다.');await editor.locator('fieldset').nth(5).getByLabel('본문',{exact:true}).fill('수정 화면에서 바꾼 말씀 해설입니다.');
  const patched=page.waitForResponse(r=>r.url().endsWith('/api/samji/'+id)&&r.request().method()==='PATCH');await editor.getByRole('button',{name:'수정 저장',exact:true}).click();expect((await patched).status()).toBe(200);
  await expect(page.getByRole('heading',{name:'목록에서 수정한 제목',exact:true})).toBeVisible();await expect(page.locator('.samji-issue-heading time')).toHaveText('2026. 12. 07');await expect(page.getByText('수정 화면에서 바꾼 말씀 해설입니다.',{exact:true})).toBeVisible();
  const edited=await(await member.request.get('/api/samji/'+id)).json();expect(edited.record).toEqual(before);expect(edited.document.content[0].id).toBe(after.document.content[0].id);expect(edited.document.revision).not.toBe(after.document.revision);
  const updateBody={date:edited.document.date,title:edited.document.title,content:edited.document.content,revision:after.document.revision};expect((await page.request.patch('/api/samji/'+id,{data:updateBody})).status()).toBe(409);expect((await member.request.patch('/api/samji/'+id,{data:{...updateBody,revision:edited.document.revision}})).status()).toBe(403);
  const forged=structuredClone(edited.document.content);forged[0].id=crypto.randomUUID();expect((await page.request.patch('/api/samji/'+id,{data:{...updateBody,revision:edited.document.revision,content:forged}})).status()).toBe(400);
  await page.goto('/samji');await expect(page.getByRole('button',{name:'샘지 삭제: 목록에서 수정한 제목',exact:true})).toBeVisible();await expect(member.locator('.samji-list-delete')).toHaveCount(0);
  for(const width of [320,390,430]){await page.setViewportSize({width,height:844});await expectNoOverflow(page);}
  page.once('dialog',d=>void d.accept());const deletion=page.waitForResponse(r=>r.url().endsWith('/api/samji/'+id)&&r.request().method()==='DELETE');await page.getByRole('button',{name:'샘지 삭제: 목록에서 수정한 제목',exact:true}).click();expect((await deletion).status()).toBe(200);
  expect((await member.request.get('/api/samji/'+id)).status()).toBe(404);expect((await member.request.get('/api/samji/'+id+'/pdf')).status()).toBe(404);
  expect((await db`select count(*)::int as n from prayer_app.samji_records where document_id=${id}::uuid`)[0].n).toBeGreaterThan(0);
 }finally{if(id){await db`delete from prayer_app.samji_records where document_id=${id}::uuid`;await db`delete from prayer_app.samji_documents where id=${id}::uuid`;}await memberContext.close();await otherContext.close();await db.end();}
});




