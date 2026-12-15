import {test,expect} from '@playwright/test';
import {randomUUID,createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import postgres from 'postgres';
import {scriptureVerseText} from '../../src/content/scripture-segments';
import {e2eAccounts} from '../fixtures/e2e-data';
import {login,expectNoOverflow} from './helpers';
test.use({serviceWorkers:'block'});
test('existing PDF scripture wraps naturally per verse without changing stored scripture, answers or revision',async({page},info)=>{
 test.skip(process.env.E2E_DATABASE_READY!=='1','Disposable CI database only');
 const url=new URL(process.env.DATABASE_URL!);if(process.env.CI!=='true'||!['localhost','127.0.0.1'].includes(url.hostname)||url.pathname!=='/prayer_e2e')throw Error('DISPOSABLE_DATABASE_REQUIRED');
 const db=postgres(url.toString(),{ssl:'require',prepare:false,max:1}),id=randomUUID(),q=randomUUID(),scriptureId=randomUUID();
 const book=JSON.parse(await readFile('data/scripture-library/bible/60.json','utf8')) as [number,number,string][][];
 const verse=(n:number)=>scriptureVerseText(book[0].find(([a,b,text])=>a<=n&&b>=n&&scriptureVerseText(text))![2]);
 const words=[18,19,20].map(verse);expect(words[1]).toContain('것이니라');
 const raw='성경봉독\n베드로전서 1장 18-20절\n성경봉독\n베드로전서 1장 18-20절\n18 '+words[0].replace('은이나 금','\n은이나 금')+'\n19 '+words[1].replace('보배로운','보배로\n운').replace('것이니라','것이니\n라')+'\n20 '+words[2].replace('나타내신','나타\n내신');
 const content=[{id:q,kind:'question',heading:'마음을 여는 시간',text:'오늘 받은 은혜는 무엇인가요?'},{id:scriptureId,kind:'scripture',heading:'성경봉독 · 베드로전서 1장 18-20절',text:raw}];
 try{
  await db`insert into prayer_app.samji_documents(id,author_user_id,issue_date,title,content,source_name,source_sha256,source_data) values(${id},${e2eAccounts.admin.userId},'2026-12-06','성경 줄바꿈 검증',${db.json(content)},'synthetic.pdf',${createHash('sha256').update(id).digest('hex')},${Buffer.from('%PDF-1.4\n%%EOF')})`;
  await login(page,'member');await page.goto('/samji');await page.locator('.samji-list-item[data-document-id="'+id+'"]').click();
  const reading=page.getByRole('region',{name:'성경 본문',exact:true});await expect(page.getByRole('heading',{name:'성경봉독',exact:true})).toHaveCount(1);await expect(reading.getByText('베드로전서 1장 18-20절',{exact:true})).toHaveCount(1);await expect(reading).not.toContainText('성경봉독');
  await expect(reading.locator('.samji-scripture-number')).toHaveText(['18','19','20']);
  for(let i=0;i<words.length;i++)expect(await reading.locator('.samji-scripture-text').nth(i).textContent()).toBe(words[i]);
  expect((await(await page.request.get('/api/samji/'+id)).json()).document.content[1].text).toBe(raw);
  const revision=(await(await page.request.get('/api/samji/'+id)).json()).document.revision;
  for(const width of [320,390,430]){await page.setViewportSize({width,height:844});await expectNoOverflow(page);}
  await page.getByRole('button',{name:'글씨 크게',exact:true}).click();await expectNoOverflow(page);await page.screenshot({path:info.outputPath('samji-scripture-natural-wrap.png'),fullPage:true});
  await page.getByRole('textbox',{name:content[0].text,exact:true}).fill('본문을 읽고 감사의 마음을 기록합니다.');await page.getByRole('button',{name:'기록 저장',exact:true}).click();await expect(page.getByRole('textbox',{name:content[0].text,exact:true})).toHaveAttribute('readonly','');
  await page.getByRole('button',{name:'확인',exact:true}).click();await page.locator('.samji-list-item[data-document-id="'+id+'"]').click();await expect(page.getByRole('textbox',{name:content[0].text,exact:true})).toHaveValue('본문을 읽고 감사의 마음을 기록합니다.');
  const result=await(await page.request.get('/api/samji/'+id)).json();expect(result.document.revision).toBe(revision);expect(result.document.content).toEqual(content);
  const trace=JSON.parse(await readFile('.next/server/app/api/samji/[id]/route.js.nft.json','utf8'));expect(trace.files.some((file:string)=>file.replaceAll('\\','/').endsWith('/data/scripture-library/bible/60.json'))).toBe(true);
 }finally{await db`delete from prayer_app.samji_records where document_id=${id}`;await db`delete from prayer_app.samji_documents where id=${id}`;await db.end();}
});

test('multiple chapter readings and PDF prose remain readable without changing saved content',async({page},info)=>{
 test.skip(process.env.E2E_DATABASE_READY!=='1','Disposable CI database only');
 const url=new URL(process.env.DATABASE_URL!);if(process.env.CI!=='true'||!['localhost','127.0.0.1'].includes(url.hostname)||url.pathname!=='/prayer_e2e')throw Error('DISPOSABLE_DATABASE_REQUIRED');
 const db=postgres(url.toString(),{ssl:'require',prepare:false,max:1}),id=randomUUID();
 const book=JSON.parse(await readFile('data/scripture-library/bible/60.json','utf8')) as [number,number,string][][];
 const verses=[[1,22],[4,8],[4,9],[4,10],[4,11]].map(([ch,n])=>({chapter:ch,n,text:scriptureVerseText(book[ch-1].find(([a,b,text])=>a<=n&&b>=n&&scriptureVerseText(text))![2])}));
 const raw='베드로전서 1장 22절, 4장 8-11절\n1:22 '+verses[0].text+'\n4:8-11\n'+verses.slice(1).map(v=>v.n+' '+v.text.replace(/ /,'\n')).join('\n');
 const content=[{id:randomUUID(),kind:'hymn',heading:'다함께 찬양',text:'',scoreImage:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jFioAAAAASUVORK5CYII='},{id:randomUUID(),kind:'text',heading:'주기도문',text:'하늘에 계신 우리 아버지여'}, {id:randomUUID(),kind:'scripture',heading:'성경봉독',text:raw},{id:randomUUID(),kind:'text',heading:'말씀 속으로',text:'“무엇보다도 마음으로 뜨겁게”\n예루살렘 성전 뜰을 반대 방향으로\n걷는 이들이 있었다.\n\n우리도 이 세상을 순례하는 하나님의\n백성이다.'}];
 try{
  await db`insert into prayer_app.samji_documents(id,author_user_id,issue_date,title,content,source_name,source_sha256,source_data) values(${id},${e2eAccounts.admin.userId},'2026-12-13','여러 본문 가독성 검증',${db.json(content)},'synthetic.pdf',${createHash('sha256').update(id).digest('hex')},${Buffer.from('%PDF-1.4\n%%EOF')})`;
  await login(page);await page.goto('/samji');await page.locator('.samji-list-item[data-document-id="'+id+'"]').click();
  const reading=page.getByRole('region',{name:'성경 본문',exact:true});
  await expect(reading.locator('.samji-scripture-reference')).toHaveText('베드로전서 1장 22절, 4장 8-11절');
  await expect(reading.locator('.samji-scripture-number')).toHaveText(['1:22','4:8','4:9','4:10','4:11']);
  await expect(reading.locator('.samji-scripture-text')).toHaveText(verses.map(v=>v.text));
  const hymn=page.locator('.samji-fold').filter({has:page.getByRole('heading',{name:'다함께 찬양',exact:true})});const prayer=page.locator('.samji-fold').filter({has:page.getByRole('heading',{name:'주기도문',exact:true})});await expect(hymn).not.toHaveAttribute('open','');await expect(prayer).not.toHaveAttribute('open','');await expect(hymn.locator('img')).not.toBeVisible();await expect(prayer.locator('.samji-prose')).not.toBeVisible();await hymn.locator('summary').click();await expect(hymn.locator('img')).toBeVisible();await hymn.locator('summary').click();await expect(hymn.locator('img')).not.toBeVisible();await prayer.locator('summary').click();await expect(prayer.locator('.samji-prose')).toBeVisible();await prayer.locator('summary').click();await expect(prayer.locator('.samji-prose')).not.toBeVisible();await expect(page.locator('.is-text:not(:has(details)) .samji-prose p')).toHaveCount(3);await expect(page.locator('.is-text:not(:has(details)) .samji-prose p').first()).toHaveText('“무엇보다도 마음으로 뜨겁게”');
  expect(await page.locator('.samji-prose p').first().evaluate(e=>getComputedStyle(e).whiteSpace)).toBe('normal');
  const ratio=await reading.evaluate(e=>{const s=getComputedStyle(e);return parseFloat(s.lineHeight)/parseFloat(s.fontSize);});expect(ratio).toBeLessThanOrEqual(1.7);
  for(const width of [320,390,430]){await page.setViewportSize({width,height:844});await expectNoOverflow(page);}
  await page.screenshot({path:info.outputPath('samji-multiple-passages-readable.png'),fullPage:true});
  const saved=await(await page.request.get('/api/samji/'+id)).json();expect(saved.document.content).toEqual(content);
 }finally{await db`delete from prayer_app.samji_records where document_id=${id}`;await db`delete from prayer_app.samji_documents where id=${id}`;await db.end();}
});
