import {test,expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import postgres from 'postgres';
import {login,expectNoOverflow} from './helpers';
import {e2eAccounts} from '../fixtures/e2e-data';
test.use({serviceWorkers:'block'});
test('admin edits existing ministry and the original recurring series without creating duplicates',async({page,browser},info)=>{
 test.skip(process.env.E2E_DATABASE_READY!=='1','Disposable CI database only');test.setTimeout(150000);
 const url=new URL(process.env.DATABASE_URL!);if(process.env.CI!=='true'||!['localhost','127.0.0.1'].includes(url.hostname)||url.pathname!=='/prayer_e2e')throw Error('DISPOSABLE_DATABASE_REQUIRED');
 const db=postgres(url.toString(),{ssl:'require',prepare:false,max:1}),ids=[randomUUID(),randomUUID()],nonce=randomUUID().slice(0,8);
 const memberContext=await browser.newContext({serviceWorkers:'block'}),member=await memberContext.newPage(),anonymous=await browser.newContext();
 const endpoint=(id:string)=>'/api/admin/ministry-schedules/'+id;
 const editor=page.getByRole('form',{name:'목회일정 수정',exact:true});
 try{
  await db`insert into prayer_app.ministry_schedules(id,owner_user_id,title,start_date,event_end_date,end_date,time,all_day,repeat,status,location) values(${ids[0]}::uuid,${e2eAccounts.admin.userId}::uuid,${'반복 수정 '+nonce},'2027-03-11','2027-03-11','2027-06-24','14:00',false,'weekly','confirmed','원래 장소'),(${ids[1]}::uuid,${e2eAccounts.admin.userId}::uuid,${'종일 수정 '+nonce},'2027-03-12','2027-03-12',null,'',true,'none','confirmed','원래 장소')`;
  await page.setViewportSize({width:390,height:844});await login(page,'admin');await login(member);
  expect((await anonymous.request.get(new URL(endpoint(ids[0]),page.url()).toString())).status()).toBe(403);expect((await member.request.get(endpoint(ids[0]))).status()).toBe(403);expect((await member.request.patch(endpoint(ids[0]),{data:{title:'금지'}})).status()).toBe(403);
  await page.goto('/visits?date=2027-03-18');await expect(page.getByRole('link',{name:'목사님 심방 캘린더 · 직접 등록',exact:true})).toHaveCount(0);
  const recurring=page.locator('.visit-event-card').filter({hasText:'반복 수정 '+nonce});await recurring.getByRole('button',{name:'반복 전체 수정',exact:true}).click();
  await expect(editor.getByLabel('일정 제목',{exact:true})).toHaveValue('반복 수정 '+nonce);await expect(editor.getByLabel('시작일',{exact:true})).toHaveValue('2027-03-11');await expect(editor.getByLabel('반복 종료일',{exact:true})).toHaveValue('2027-06-24');await expect(editor.getByLabel('시간',{exact:true})).toHaveValue('오후');await expect(editor.getByLabel('시간 시',{exact:true})).toHaveValue('2');expect(Number(await editor.getByLabel('시간 분',{exact:true}).inputValue())).toBe(0);
  await editor.getByLabel('일정 제목',{exact:true}).fill('수정된 전도대 '+nonce);await editor.getByLabel('장소',{exact:true}).fill('새 장소');await editor.getByLabel('대기',{exact:true}).check();await editor.getByLabel('시간',{exact:true}).selectOption('오전');await editor.getByLabel('시간 시',{exact:true}).fill('6');await editor.getByLabel('반복 종료일',{exact:true}).fill('2027-04-08');
  for(const width of [320,390,430]){await page.setViewportSize({width,height:844});await expectNoOverflow(page);}await page.screenshot({path:info.outputPath('inline-ministry-series-edit.png'),fullPage:true});
  const failedPath='**'+endpoint(ids[0]);await page.route(failedPath,route=>route.request().method()==='PATCH'?route.fulfill({status:503,json:{code:'TEMPORARY_FAILURE'}}):route.continue());await editor.getByRole('button',{name:'수정 내용 저장',exact:true}).click();await expect(editor.getByRole('alert')).toContainText('입력 내용은 유지됩니다');await expect(editor.getByLabel('일정 제목',{exact:true})).toHaveValue('수정된 전도대 '+nonce);await page.unroute(failedPath);
  const saved=page.waitForResponse(r=>r.url().endsWith(endpoint(ids[0]))&&r.request().method()==='PATCH');await editor.getByRole('button',{name:'수정 내용 저장',exact:true}).click();expect((await saved).status()).toBe(200);await expect(editor).toHaveCount(0);
  await expect(page.getByRole('heading',{name:'3월 18일 목요일',exact:true})).toBeVisible();await expect(page.locator('.visit-event-card').filter({hasText:'수정된 전도대 '+nonce})).toContainText('오전 6:00');
  const [stored]=await db`select title,start_date::text,event_end_date::text,end_date::text,time,location,repeat,status from prayer_app.ministry_schedules where id=${ids[0]}::uuid`;
  expect(stored).toMatchObject({title:'수정된 전도대 '+nonce,start_date:'2027-03-11',event_end_date:'2027-03-11',end_date:'2027-04-08',time:'06:00',location:'새 장소',repeat:'weekly',status:'requested'});
  const entries=[];for(const month of ['2027-03','2027-04','2027-06']){const r=await member.request.get('/api/visits/calendar?month='+month);entries.push(...(await r.json()).entries.filter((e:{seriesId:string})=>e.seriesId===ids[0]));}expect(entries.map(e=>e.date).sort()).toEqual(['2027-03-11','2027-03-18','2027-03-25','2027-04-01','2027-04-08']);expect(entries.every(e=>e.status==='requested'&&e.time==='06:00')).toBe(true);
  expect((await page.request.get(endpoint(ids[0]))).headers()['cache-control']).toBe('private, no-store');
  expect((await page.request.patch(endpoint(ids[0]),{data:{title:'invalid',startDate:'2027-03-11',eventEndDate:'2027-03-18',endDate:'2027-04-08',time:'06:00',allDay:false,location:'새 장소',repeat:'weekly',status:'requested'}})).status()).toBe(400);

  await page.goto('/visits?date=2027-03-12');await page.locator('.visit-event-card').filter({hasText:'종일 수정 '+nonce}).getByRole('button',{name:'수정',exact:true}).click();await expect(editor.getByLabel('종일',{exact:true})).toBeChecked();await expect(editor.getByLabel('반복',{exact:true})).toHaveValue('none');
  await editor.getByLabel('시작일',{exact:true}).fill('2027-03-14');await editor.getByLabel('종료일',{exact:true}).fill('2027-03-15');await editor.getByLabel('일정 제목',{exact:true}).fill('이동한 수련회 '+nonce);await editor.getByRole('button',{name:'수정 내용 저장',exact:true}).click();await expect(editor).toHaveCount(0);await expect(page.locator('.visit-event-card').filter({hasText:'이동한 수련회 '+nonce})).toContainText('종일');
  expect((await db`select start_date::text,event_end_date::text,all_day,repeat from prayer_app.ministry_schedules where id=${ids[1]}::uuid`)[0]).toMatchObject({start_date:'2027-03-14',event_end_date:'2027-03-15',all_day:true,repeat:'none'});
  const [count]=await db`select count(*)::int as n from prayer_app.ministry_schedules where title like ${'%'+nonce+'%'}`;expect(count.n).toBe(2);
  await member.goto('/visits?date=2027-03-18');await expect(member.getByRole('button',{name:'반복 전체 수정',exact:true})).toHaveCount(0);
  await db`update prayer_app.ministry_schedules set is_active=false where id=${ids[1]}::uuid`;expect((await page.request.get(endpoint(ids[1]))).status()).toBe(404);expect((await page.request.patch(endpoint(ids[1]),{data:{title:'inactive',startDate:'2027-03-14',eventEndDate:'2027-03-14',allDay:true,repeat:'none',status:'confirmed'}})).status()).toBe(404);
 }finally{for(const id of ids)await db`delete from prayer_app.ministry_schedules where id=${id}::uuid`;await memberContext.close();await anonymous.close();await db.end();}
});
