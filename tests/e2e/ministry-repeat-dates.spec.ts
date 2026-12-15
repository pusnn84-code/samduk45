import {test,expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import postgres from 'postgres';
import {login,expectNoOverflow} from './helpers';
test.use({serviceWorkers:'block'});
test('repeating ministry separates one meeting from the last repetition and saves the PLTC date range',async({page,browser},info)=>{
 test.skip(process.env.E2E_DATABASE_READY!=='1','Disposable CI database only');test.setTimeout(150000);
 const url=new URL(process.env.DATABASE_URL!);if(process.env.CI!=='true'||!['localhost','127.0.0.1'].includes(url.hostname)||url.pathname!=='/prayer_e2e')throw Error('DISPOSABLE_DATABASE_REQUIRED');
 const db=postgres(url.toString(),{ssl:'require',prepare:false,max:1}),ids:string[]=[],nonce=randomUUID().slice(0,8);
 const memberContext=await browser.newContext({serviceWorkers:'block'}),member=await memberContext.newPage();
 const form=page.getByRole('form',{name:'목회일정 등록',exact:true});
 async function open(){await page.goto('/visits?date=2026-12-27');await page.getByRole('button',{name:'목회일정 등록',exact:true}).click();await expect(form).toBeVisible();}
 async function save(){const sent=page.waitForResponse(r=>r.url().endsWith('/api/admin/ministry-schedules')&&r.request().method()==='POST');await form.getByRole('button',{name:'확정 일정 등록',exact:true}).click();const response=await sent;expect(response.status()).toBe(201);const body=await response.json();ids.push(body.id);await expect(form).toHaveCount(0);return body.id as string;}
 try{
  await page.setViewportSize({width:390,height:844});await login(page,'admin');await login(member);
  await open();await form.getByLabel('일정 제목',{exact:true}).fill('PLTC 날짜 검증 '+nonce);
  await form.getByLabel('종료일',{exact:true}).fill('2027-01-17');await form.getByLabel('반복',{exact:true}).selectOption('weekly');
  await expect(form.getByLabel('종료일',{exact:true})).toHaveCount(0);await expect(form.getByLabel('한 회 일정 종료일',{exact:true})).toHaveCount(0);
  await expect(form.getByLabel('반복 종료일',{exact:true})).toHaveValue('2027-01-17');await expect(form.getByLabel('한 번의 일정이 여러 날 진행',{exact:true})).not.toBeChecked();
  await form.getByLabel('시간',{exact:true}).selectOption('오후');await form.getByLabel('시간 시',{exact:true}).fill('1');await form.getByLabel('시간 분',{exact:true}).fill('30');await form.getByLabel('장소',{exact:true}).fill('독서마을');
  for(const width of [320,390,430]){await page.setViewportSize({width,height:844});await expectNoOverflow(page);}await page.screenshot({path:info.outputPath('repeat-single-date-and-series-until.png'),fullPage:true});
  const first=await save();const [row]=await db`select start_date::text,event_end_date::text,end_date::text,time,repeat,status from prayer_app.ministry_schedules where id=${first}::uuid`;
  expect(row).toMatchObject({start_date:'2026-12-27',event_end_date:'2026-12-27',end_date:'2027-01-17',time:'13:30',repeat:'weekly',status:'confirmed'});
  const dates:string[]=[];for(const month of ['2026-12','2027-01']){const r=await member.request.get('/api/visits/calendar?month='+month);expect(r.status()).toBe(200);dates.push(...(await r.json()).entries.filter((e:{seriesId:string})=>e.seriesId===first).map((e:{date:string})=>e.date));}
  expect(dates.sort()).toEqual(['2026-12-27','2027-01-03','2027-01-10','2027-01-17']);

  await open();await form.getByLabel('일정 제목',{exact:true}).fill('격주 2일 수련회 '+nonce);await form.getByLabel('반복',{exact:true}).selectOption('biweekly');await form.getByLabel('한 번의 일정이 여러 날 진행',{exact:true}).check();
  await form.getByLabel('한 회 일정 종료일',{exact:true}).fill('2027-01-10');await form.getByLabel('반복 종료일',{exact:true}).fill('2027-01-10');await form.getByLabel('종일',{exact:true}).check();
  let posts=0;page.on('request',r=>{if(r.url().endsWith('/api/admin/ministry-schedules')&&r.method()==='POST')posts++;});
  await form.getByRole('button',{name:'확정 일정 등록',exact:true}).click();await expect(form.getByRole('alert')).toContainText('다음 반복일과 겹칩니다');expect(posts).toBe(0);
  await form.getByLabel('한 회 일정 종료일',{exact:true}).fill('2026-12-28');const second=await save();
  expect((await db`select start_date::text,event_end_date::text,end_date::text,repeat,all_day from prayer_app.ministry_schedules where id=${second}::uuid`)[0]).toMatchObject({start_date:'2026-12-27',event_end_date:'2026-12-28',end_date:'2027-01-10',repeat:'biweekly',all_day:true});
  const ranges:string[]=[];for(const month of ['2026-12','2027-01']){const r=await member.request.get('/api/visits/calendar?month='+month);ranges.push(...(await r.json()).entries.filter((e:{seriesId:string})=>e.seriesId===second).map((e:{date:string})=>e.date));}expect(ranges.sort()).toEqual(['2026-12-27','2026-12-28','2027-01-10','2027-01-11']);

  await open();await form.getByLabel('일정 제목',{exact:true}).fill('일반 연속 일정 '+nonce);await form.getByLabel('종료일',{exact:true}).fill('2027-01-17');await form.getByLabel('종일',{exact:true}).check();const third=await save();
  expect((await db`select event_end_date::text,end_date::text,repeat from prayer_app.ministry_schedules where id=${third}::uuid`)[0]).toMatchObject({event_end_date:'2027-01-17',end_date:null,repeat:'none'});
 }finally{for(const id of ids)await db`delete from prayer_app.ministry_schedules where id=${id}::uuid`;await memberContext.close();await db.end();}
});
