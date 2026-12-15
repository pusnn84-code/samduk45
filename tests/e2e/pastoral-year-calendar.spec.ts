import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import postgres from 'postgres';
import {login,expectNoOverflow} from './helpers';
import {HOLIDAYS_2027,calendarBody,parsePastoralCalendar} from '../../src/features/notices/pastoral-calendar';
test.use({serviceWorkers:'block'});
test('new notice publishes an editable month calendar with holidays, weekday colors and a private PDF',async({page,request,browser},info)=>{
 test.skip(process.env.E2E_DATABASE_READY!=='1','Disposable database only');test.setTimeout(150000);
 const url=new URL(process.env.DATABASE_URL!);if(process.env.CI!=='true'||!['localhost','127.0.0.1'].includes(url.hostname)||url.pathname!=='/prayer_e2e')throw Error('DISPOSABLE_DATABASE_REQUIRED');
 const db=postgres(url.toString(),{ssl:'require',prepare:false,max:1});let id:string|undefined,laterId:string|undefined;const memberContext=await browser.newContext();
 try{
  await login(page,'admin');await page.setViewportSize({width:390,height:844});await page.goto('/admin/notices');
  await page.getByRole('button',{name:'2027 목회월력 불러오기',exact:true}).click();await expect(page.getByLabel('제목',{exact:true})).toHaveValue('2027년 목회월력');await expect(page.getByLabel('내용',{exact:true})).toHaveValue(calendarBody());
  const sent=page.waitForResponse(r=>r.url().endsWith('/api/admin/notices')&&r.request().method()==='POST');await page.getByRole('button',{name:'발행',exact:true}).click();const response=await sent;expect(response.status()).toBe(201);id=(await response.json()).notice.id;
  const later=await page.request.post('/api/admin/notices',{data:{title:'월력보다 나중에 올린 일반 공지',body:'고정 순서 확인용입니다.',status:'published'}});expect(later.status()).toBe(201);laterId=(await later.json()).notice.id;
  const member=await memberContext.newPage();await login(member);await member.goto('/notices');const pinned=member.locator('.notice-list-row-pinned');await expect(pinned).toHaveCount(2);await expect(pinned.nth(0)).toContainText('2027 사역안내');await expect(pinned.nth(1)).toContainText('고정');await expect(pinned.nth(1)).toContainText('2027년 목회월력');await expect(member.getByRole('link',{name:/2027년 목회월력/})).toHaveCount(1);await pinned.nth(1).click();
  const calendar=member.getByRole('region',{name:'2027년 목회월력',exact:true});await expect(calendar).toBeVisible();await expect(calendar).toContainText('주제말씀 · 에스겔 47장 9절');await expect(calendar.getByRole('button',{name:/^\d+월$/})).toHaveCount(12);await expect(member.locator('.notice-body')).toHaveCount(0);
  await expect(calendar.locator('.pastoral-calendar-events')).not.toContainText(/34공동체|56공동체|67공동체|78공동체|알파공동체|Joy|라오스/);
  const club=calendar.locator('.pastoral-calendar-events li').filter({hasText:'45공동체 독서클럽'});await expect(club).toHaveCount(1);await expect(club.locator('small')).toHaveCount(0);
  await expect(calendar.locator('.is-sunday').filter({hasText:'3(주일)'}).first()).toHaveCSS('color','rgb(153, 45, 59)');await expect(calendar.locator('.is-saturday').filter({hasText:'23(토)'}).first()).toHaveCSS('color','rgb(38, 59, 102)');
  const seminar=calendar.locator('.pastoral-calendar-events li').filter({hasText:'교역자세미나'});await expect(seminar).toContainText('25(월)');await expect(seminar).toContainText('26(화)');
  const grid=calendar.getByRole('table');await expect(grid.getByRole('button')).toHaveCount(31);await expect(grid.locator('.pastoral-day-events')).toHaveCount(0);await expect(grid).toContainText('신정');await expect(grid).not.toContainText('독서클럽');
  const cells=grid.locator('tbody tr').first().locator('td');await expect(cells).toHaveCount(7);await expect(cells.nth(0)).toBeEmpty();await expect(cells.nth(5)).toHaveText('1신정');await expect(cells.nth(5)).toHaveAttribute('aria-label','2027년 1월 1일(금) 신정');
  await expect(calendar.getByRole('region',{name:'1월 세부 계획',exact:true})).toBeVisible();await expect(club).toBeVisible();await expect(calendar.getByRole('region',{name:'선택한 날짜 일정'})).toHaveCount(0);await expect(calendar.locator('details')).toHaveCount(0);
  await expect(member.getByRole('region',{name:'공지 읽음 확인'})).toHaveCount(0);await expect(member.getByRole('button',{name:'확인했습니다',exact:true})).toHaveCount(0);
  await expect(grid.getByRole('button',{name:'2027-01-23 일정 2건',exact:true}).locator('.pastoral-day-dot')).toHaveCount(1);
  await grid.getByRole('button',{name:'2027-01-23 일정 2건',exact:true}).click();
  await expect(calendar.getByRole('heading',{name:'1월 23일 일정',exact:true})).toBeVisible();
  await expect(calendar.locator('.pastoral-calendar-events li')).toHaveCount(1);
  await expect(calendar.locator('.pastoral-calendar-events')).toContainText('45공동체 독서클럽');
  await calendar.getByRole('button',{name:'월 전체 일정',exact:true}).click();
  await grid.getByRole('button',{name:'2027-01-02 일정 0건',exact:true}).click();
  await expect(calendar.locator('.pastoral-calendar-plan')).toContainText('등록된 일정이 없습니다.');
  await calendar.getByRole('button',{name:'월 전체 일정',exact:true}).click();
  await club.getByRole('button').click();await expect(grid.locator('.is-selected-date')).toHaveCount(1);await expect(grid.locator('.is-selected-date')).toHaveText('23');await expect(club.getByRole('button')).toHaveAttribute('aria-pressed','true');
  await seminar.getByRole('button').click();await expect(grid.locator('.is-selected-date')).toHaveText(['25','26']);await expect(club.getByRole('button')).toHaveAttribute('aria-pressed','false');
  await calendar.locator('.pastoral-calendar-events li').filter({hasText:'신정'}).getByRole('button').click();await expect(grid.locator('.is-selected-date')).toHaveText('1신정');
  for(const width of [320,390,430]){await member.setViewportSize({width,height:844});await expectNoOverflow(member);
   for(const m of [10,11,12]){const button=calendar.getByRole('button',{name:m+'월',exact:true});expect(await button.evaluate(el=>{const r=document.createRange();r.selectNodeContents(el);return new Set(Array.from(r.getClientRects()).map(rect=>Math.round(rect.top))).size;})).toBe(1);expect(await button.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);}
   const heights=await grid.locator('tbody tr').evaluateAll(rows=>rows.map(row=>row.getBoundingClientRect().height));expect(Math.max(...heights)-Math.min(...heights)).toBeLessThanOrEqual(1.01);
  }
await member.screenshot({path:info.outputPath('pastoral-calendar-january.png'),fullPage:true});
  await calendar.getByRole('button',{name:'2월',exact:true}).click();
  for(let month=1;month<=12;month++){
   await calendar.getByRole('button',{name:month+'월',exact:true}).click();await expect(calendar.getByRole('heading',{name:'2027년 '+month+'월',exact:true})).toBeVisible();
   await expect(grid.locator('.is-selected-date')).toHaveCount(0);
   if(month===2){await expect(calendar.locator('.pastoral-calendar-events li').filter({hasText:'108주년 3.1절기념예배'})).toContainText('24(수)');await expect(calendar.locator('.pastoral-calendar-events')).not.toContainText('남선교회');}
   if(month===6)await expect(calendar.locator('.pastoral-calendar-events li').filter({hasText:'남선교회 헌신예배'})).toContainText('16(수)');
    for(const holiday of HOLIDAYS_2027.filter(e=>Number(e.start.slice(5,7))===month))await expect(calendar.locator('li.is-holiday').filter({hasText:holiday.title}).filter({hasText:String(Number(holiday.start.slice(8)))+'('})).toHaveCount(1);
   await expect(calendar).not.toContainText(/34공동체|56공동체|67공동체|78공동체|알파공동체|Joy/);await expectNoOverflow(member);
  }
  await expect(calendar.getByRole('button',{name:'다음 월',exact:true})).toBeDisabled();await calendar.getByRole('button',{name:'이전 월',exact:true}).click();await expect(calendar.getByRole('heading',{name:'2027년 11월',exact:true})).toBeVisible();
  await calendar.getByRole('button',{name:'5월',exact:true}).click();await expect(calendar.locator('.pastoral-calendar-events li').filter({hasText:'45공동체 비전트립'})).toContainText('날짜 미정');await expect(calendar.locator('.pastoral-calendar-events li').filter({hasText:'45공동체 비전트립'}).getByRole('button')).toHaveCount(0);await expect(grid).toContainText('부처님오신날');
  await calendar.getByRole('button',{name:'10월',exact:true}).click();await expect(grid.locator('.pastoral-day-holiday').filter({hasText:'대체휴일'})).toHaveCount(2);await member.screenshot({path:info.outputPath('pastoral-calendar-holidays.png'),fullPage:true});
  const pdfPath='/api/notices/pastoral-calendar/2027/pdf';expect((await request.get(pdfPath)).status()).toBe(401);const pdf=await member.request.get(pdfPath);expect(pdf.status()).toBe(200);expect(pdf.headers()['content-type']).toBe('application/pdf');expect(pdf.headers()['cache-control']).toBe('private, no-store');
  const source=await readFile('data/pastoral-calendar/2027-source.pdf');expect(createHash('sha256').update(await pdf.body()).digest('hex')).toBe(createHash('sha256').update(source).digest('hex'));
  const body=calendarBody().replace('45공동체 독서클럽','45공동체 독서모임');expect((await page.request.patch('/api/admin/notices/'+id,{data:{title:'2027년 목회월력',body,status:'published'}})).status()).toBe(200);
  expect(parsePastoralCalendar(body)).not.toBe(null);await member.reload();await expect(calendar.locator('.pastoral-calendar-events li').filter({hasText:'45공동체 독서모임'})).toBeVisible();
  await page.goto('/notices/'+id);await expect(page.getByRole('region',{name:'공지 읽음 확인'})).toHaveCount(0);
  await page.goto('/notices/'+laterId);await expect(page.getByRole('region',{name:'공지 읽음 확인'})).toBeVisible();
  expect((await member.request.post('/api/admin/notices',{data:{title:'목회월력',body,status:'published'}})).status()).toBe(403);
 }finally{if(laterId)await db`delete from prayer_app.notices where id=${laterId}::uuid`;if(id)await db`delete from prayer_app.notices where id=${id}::uuid`;await memberContext.close();await db.end();}
});
