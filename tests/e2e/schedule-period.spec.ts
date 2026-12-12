import {test,expect} from '@playwright/test';
import postgres from 'postgres';
import {randomUUID} from 'node:crypto';
import {login,expectNoOverflow} from './helpers';

test('visit and ministry forms share period selection, retain all-day and preserve untouched legacy times',async({page},info)=>{
 test.skip(process.env.E2E_DATABASE_READY!=='1','Disposable CI database only');test.setTimeout(120000);
 const url=new URL(process.env.DATABASE_URL!);if(process.env.CI!=='true'||!['localhost','127.0.0.1'].includes(url.hostname)||url.pathname!=='/prayer_e2e')throw Error('DISPOSABLE_DATABASE_REQUIRED');
 const db=postgres(url.toString(),{ssl:'require',prepare:false,max:1}),visits:string[]=[],ministries:string[]=[];
 const now=new Date(),date=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,5)).toISOString().slice(0,10),nonce=randomUUID().slice(0,8);
 try{
  await login(page,'admin');await page.setViewportSize({width:390,height:844});await page.goto('/visits');
  await page.getByRole('button',{name:'다음 달',exact:true}).click();await page.getByRole('button',{name:new RegExp('^'+date+' 일정')}).click();
  await page.getByRole('button',{name:'심방 확정 등록',exact:true}).click();
  const visitForm=page.getByRole('complementary',{name:'심방 일정 기록',exact:true});
  const visitTime=visitForm.getByRole('combobox',{name:'시간',exact:true});
  await expect(visitTime.locator('option')).toHaveText(['오전·오후','오전','오후']);await expect(visitForm.locator('input[type="time"]')).toHaveCount(0);
  await visitForm.getByLabel('심방 대상자 이름',{exact:true}).fill('오전 심방 '+nonce);await visitTime.selectOption('오전');await visitForm.getByRole('spinbutton',{name:'시간 시',exact:true}).fill('9');await visitForm.getByRole('spinbutton',{name:'시간 분',exact:true}).fill('15');
  const visitSent=page.waitForResponse(r=>r.url().endsWith('/api/visits')&&r.request().method()==='POST');
  await visitForm.getByRole('button',{name:'확정 일정 저장',exact:true}).click();const visitResponse=await visitSent;expect(visitResponse.status()).toBe(201);const visitId=(await visitResponse.json()).id;visits.push(visitId);
  await expect(visitForm).toHaveCount(0);
  expect((await db`select preferred_time from prayer_app.visit_requests where id=${visitId}::uuid`)[0].preferred_time).toBe('09:15');

  await page.getByRole('button',{name:'목회일정 등록',exact:true}).click();
  const ministry=page.getByRole('form',{name:'목회일정 등록',exact:true}),ministryTime=ministry.getByRole('combobox',{name:'시간',exact:true});
  await expect(ministryTime.locator('option')).toHaveText(['오전·오후','오전','오후']);await expect(ministryTime).toHaveValue('오후');await expect(ministry.locator('input[type="time"]')).toHaveCount(0);
  await ministry.getByLabel('일정 제목',{exact:true}).fill('오후 목회 '+nonce);await ministry.getByRole('spinbutton',{name:'시간 시',exact:true}).fill('2');await ministry.getByRole('spinbutton',{name:'시간 분',exact:true}).fill('30');
  const ministrySent=page.waitForResponse(r=>r.url().endsWith('/api/admin/ministry-schedules')&&r.request().method()==='POST');
  await ministry.getByRole('button',{name:'확정 일정 등록',exact:true}).click();const ministryResponse=await ministrySent;expect(ministryResponse.status()).toBe(201);const ministryId=(await ministryResponse.json()).id;ministries.push(ministryId);
  await expect(ministry).toHaveCount(0);expect((await db`select time from prayer_app.ministry_schedules where id=${ministryId}::uuid`)[0].time).toBe('14:30');

  const visitCard=page.locator('.visit-event-card').filter({hasText:'오전 심방 '+nonce});await expect(visitCard).toContainText('오전');
  await visitCard.getByRole('button',{name:'수정',exact:true}).click();const editor=page.getByRole('region',{name:'심방 신청 수정',exact:true});
  await expect(editor.getByRole('combobox',{name:'시간',exact:true})).toHaveValue('오전');await editor.getByRole('combobox',{name:'시간',exact:true}).selectOption('오후');
  await editor.getByRole('button',{name:'수정 내용 저장',exact:true}).click();await expect(editor).toHaveCount(0);
  expect((await db`select preferred_time from prayer_app.visit_requests where id=${visitId}::uuid`)[0].preferred_time).toBe('21:15');

  await page.getByRole('button',{name:'목회일정 등록',exact:true}).click();await ministry.getByLabel('일정 제목',{exact:true}).fill('종일 목회 '+nonce);
  await ministry.getByRole('checkbox',{name:'종일',exact:true}).check();await expect(ministryTime).toBeDisabled();await expect(ministryTime).toHaveValue('');await expect(ministry.getByRole('spinbutton',{name:'시간 시',exact:true})).toBeDisabled();
  const allDaySent=page.waitForResponse(r=>r.url().endsWith('/api/admin/ministry-schedules')&&r.request().method()==='POST');
  await ministry.getByRole('button',{name:'확정 일정 등록',exact:true}).click();const allDayResponse=await allDaySent;expect(allDayResponse.status()).toBe(201);const allDayId=(await allDayResponse.json()).id;ministries.push(allDayId);
  expect((await db`select time,all_day from prayer_app.ministry_schedules where id=${allDayId}::uuid`)[0]).toMatchObject({time:'',all_day:true});

  const legacy=await page.request.post('/api/visits',{data:{visitDate:date,visitType:'personal',recipientName:'기존 시간 '+nonce,preferredTime:'14:30'}});expect(legacy.status()).toBe(201);const legacyId=(await legacy.json()).id;visits.push(legacyId);
  await page.reload();await page.getByRole('button',{name:'다음 달',exact:true}).click();await page.getByRole('button',{name:new RegExp('^'+date+' 일정')}).click();
  await page.locator('.visit-event-card').filter({hasText:'기존 시간 '+nonce}).getByRole('button',{name:'수정',exact:true}).click();
  await expect(editor.getByRole('combobox',{name:'시간',exact:true})).toHaveValue('오후');await expect(editor.getByRole('spinbutton',{name:'시간 시',exact:true})).toHaveValue('2');await expect(editor.getByRole('spinbutton',{name:'시간 분',exact:true})).toHaveValue('30');await editor.getByLabel('장소 (선택)',{exact:true}).fill('장소만 수정');
  await editor.getByRole('button',{name:'수정 내용 저장',exact:true}).click();await expect(editor).toHaveCount(0);
  expect((await db`select preferred_time from prayer_app.visit_requests where id=${legacyId}::uuid`)[0].preferred_time).toBe('14:30');
  for(const width of [320,390,430]){await page.setViewportSize({width,height:844});await expectNoOverflow(page);}
  await page.getByRole('button',{name:'심방 확정 등록',exact:true}).click();await expectNoOverflow(page);await page.screenshot({path:info.outputPath('schedule-clock-mobile.png'),fullPage:true});
 }finally{
  for(const id of visits)await db`delete from prayer_app.visit_requests where id=${id}::uuid`;
  for(const id of ministries)await db`delete from prayer_app.ministry_schedules where id=${id}::uuid`;
  await db.end();
 }
});
