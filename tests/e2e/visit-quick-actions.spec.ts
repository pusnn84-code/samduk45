import {test,expect} from '@playwright/test';
import postgres from 'postgres';
import {randomUUID} from 'node:crypto';
import {login,expectNoOverflow} from './helpers';
import {e2eAccounts} from '../fixtures/e2e-data';

test.use({serviceWorkers:'block'});
test('pastor reads private details and confirms from calendar cards, including edited times and failed confirmation',async({page,browser},info)=>{
 test.skip(process.env.E2E_DATABASE_READY!=='1','Disposable database only');test.setTimeout(180000);
 const url=new URL(process.env.DATABASE_URL!);if(process.env.CI!=='true'||!['localhost','127.0.0.1'].includes(url.hostname)||url.pathname!=='/prayer_e2e')throw Error('DISPOSABLE_DATABASE_REQUIRED');
 const db=postgres(url.toString(),{ssl:'require',prepare:false,max:1});
 const ids=[randomUUID(),randomUUID(),randomUUID()],nonce=randomUUID().slice(0,8);
 const now=new Date(),date=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,5)).toISOString().slice(0,10);
 const memberContext=await browser.newContext(),member=await memberContext.newPage();
 const anonymous=await browser.newContext();
 try{
  for(let i=0;i<ids.length;i++)await db`insert into prayer_app.visit_requests(id,requester_user_id,visit_date,end_date,visit_type,recipient_name,recipient_sam,recipient_leader_name,attendees,location,preferred_time,reason,status,calendar_sync_status)
   values(${ids[i]}::uuid,${e2eAccounts.member.userId}::uuid,${date}::date,${date}::date,'sam',${'가상 대상 '+i+' '+nonce},'4-1샘','가상 샘리더','가상 참석자',${'방문 장소 '+i+' '+nonce},'14:00',${'개인 요청 '+i+' '+nonce+'\n함께 기도해 주세요.'},'requested','synced')`;
  await page.setViewportSize({width:390,height:844});await login(page,'admin');await login(member);
  expect((await anonymous.request.get(new URL('/api/admin/visits/'+ids[0],page.url()).toString())).status()).toBe(403);
  expect((await member.request.get('/api/admin/visits/'+ids[0])).status()).toBe(403);
  expect((await member.request.post('/api/admin/visits/'+ids[0]+'/confirm')).status()).toBe(403);
  const shared=await member.request.get('/api/visits/calendar?month='+date.slice(0,7));expect(shared.status()).toBe(200);expect(await shared.text()).not.toContain('개인 요청');
  await page.goto('/visits?date='+date+'&visit='+ids[0]);
  const card=(index:number)=>page.locator('.visit-event-card').filter({hasText:'가상 대상 '+index+' '+nonce});
  const first=card(0);await expect(first).toBeVisible();await first.getByRole('button',{name:'상세보기',exact:true}).click();
  const detail=first.getByRole('region',{name:'심방 신청 상세',exact:true});await expect(detail).toContainText('개인 요청 0 '+nonce);await expect(detail).toContainText('가상 참석자');await expect(detail).toContainText('가상 샘리더');await expect(detail).toContainText(e2eAccounts.member.name);await expect(detail).toContainText('오후 2:00');
  const read=await page.request.get('/api/admin/visits/'+ids[0]);expect(read.headers()['cache-control']).toBe('private, no-store');
  for(const width of [320,390,430]){await page.setViewportSize({width,height:844});await expectNoOverflow(page);}await page.screenshot({path:info.outputPath('inline-private-visit-details.png'),fullPage:true});
  const confirmPath='**/api/admin/visits/'+ids[0]+'/confirm';await page.route(confirmPath,route=>route.fulfill({status:503,json:{code:'TEMPORARY_FAILURE'}}));
  await first.getByRole('button',{name:'확정',exact:true}).click();await expect(page.getByRole('alert').filter({hasText:'심방을 확정하지 못했습니다'})).toBeVisible();await expect(first.getByRole('img',{name:'대기',exact:true})).toBeVisible();
  expect((await db`select status from prayer_app.visit_requests where id=${ids[0]}::uuid`)[0].status).toBe('requested');await page.unroute(confirmPath);
  const confirmed=page.waitForResponse(r=>r.url().endsWith('/api/admin/visits/'+ids[0]+'/confirm')&&r.request().method()==='POST');await first.getByRole('button',{name:'확정',exact:true}).click();expect((await confirmed).status()).toBe(200);
  await expect(first.getByRole('img',{name:'확정',exact:true})).toBeVisible();await expect(first.getByRole('button',{name:'확정',exact:true})).toHaveCount(0);await expect(detail).toContainText('확정');
  const [confirmedRow]=await db`select status,confirmed_by_user_id from prayer_app.visit_requests where id=${ids[0]}::uuid`;expect(confirmedRow).toMatchObject({status:'confirmed',confirmed_by_user_id:e2eAccounts.admin.userId});

  await card(1).getByRole('button',{name:'수정',exact:true}).click();const editor=page.getByRole('region',{name:'심방 신청 수정',exact:true});
  await expect(editor.getByLabel('장소 (선택)',{exact:true})).toHaveValue('방문 장소 1 '+nonce);await expect(card(2).getByRole('button',{name:'확정',exact:true})).toBeDisabled();
  await editor.getByLabel('장소 (선택)',{exact:true}).fill('조율한 장소');await editor.getByLabel('시간',{exact:true}).selectOption('오후');await editor.getByLabel('시간 시',{exact:true}).fill('5');await editor.getByLabel('시간 분',{exact:true}).fill('30');
  const order:string[]=[];page.on('request',request=>{if(request.url().endsWith('/api/visits/'+ids[1])&&request.method()==='PATCH')order.push('save');if(request.url().endsWith('/api/admin/visits/'+ids[1]+'/confirm')&&request.method()==='POST')order.push('confirm');});
  await editor.getByRole('button',{name:'저장 후 확정',exact:true}).click();await expect(editor).toHaveCount(0);await expect(card(1).getByRole('img',{name:'확정',exact:true})).toBeVisible();await expect(card(1)).toContainText('오후 5:30');
  expect(order).toEqual(['save','confirm']);expect((await db`select status,location,preferred_time from prayer_app.visit_requests where id=${ids[1]}::uuid`)[0]).toMatchObject({status:'confirmed',location:'조율한 장소',preferred_time:'17:30'});

  await card(2).getByRole('button',{name:'수정',exact:true}).click();await expect(editor.getByLabel('장소 (선택)',{exact:true})).toHaveValue('방문 장소 2 '+nonce);await editor.getByLabel('장소 (선택)',{exact:true}).fill('저장은 성공한 장소');
  let prematureConfirm=0;page.on('request',request=>{if(request.url().endsWith('/api/admin/visits/'+ids[2]+'/confirm')&&request.method()==='POST')prematureConfirm++;});
  const savePath='**/api/visits/'+ids[2];await page.route(savePath,route=>route.request().method()==='PATCH'?route.fulfill({status:503,json:{code:'TEMPORARY_FAILURE'}}):route.continue());await editor.getByRole('button',{name:'저장 후 확정',exact:true}).click();await expect(editor.getByRole('alert')).toContainText('수정 내용을 저장하지 못했습니다');expect(prematureConfirm).toBe(0);expect((await db`select status,location from prayer_app.visit_requests where id=${ids[2]}::uuid`)[0]).toMatchObject({status:'requested',location:'방문 장소 2 '+nonce});await page.unroute(savePath);
  const failedPath='**/api/admin/visits/'+ids[2]+'/confirm';await page.route(failedPath,route=>route.fulfill({status:503,json:{code:'TEMPORARY_FAILURE'}}));await editor.getByRole('button',{name:'저장 후 확정',exact:true}).click();
  await expect(editor.getByRole('alert')).toContainText('수정 내용은 저장했지만 심방을 확정하지 못했습니다');expect((await db`select status,location from prayer_app.visit_requests where id=${ids[2]}::uuid`)[0]).toMatchObject({status:'requested',location:'저장은 성공한 장소'});
  await page.unroute(failedPath);await editor.getByRole('button',{name:'닫기',exact:true}).click();await expect(card(2)).toContainText('저장은 성공한 장소');await expect(card(2).getByRole('img',{name:'대기',exact:true})).toBeVisible();
  await member.goto('/visits?date='+date);await expect(member.locator('.visit-event-card').filter({hasText:'가상 대상 0 '+nonce})).toBeVisible();await expect(member.getByRole('button',{name:'상세보기',exact:true})).toHaveCount(0);await expect(member.getByRole('button',{name:'확정',exact:true})).toHaveCount(0);await expect(member.getByRole('button',{name:'저장 후 확정',exact:true})).toHaveCount(0);await expect(member.getByRole('region',{name:'심방 신청 상세'})).toHaveCount(0);await expect(member.locator('body')).not.toContainText('개인 요청');
 }finally{
  for(const id of ids)await db`delete from prayer_app.visit_requests where id=${id}::uuid`;
  await memberContext.close();await anonymous.close();await db.end();
 }
});
