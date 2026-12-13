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
  const calendar=member.getByRole('region',{name:'2027년 목회월력',exact:true});await expect(calendar).toBeVisible();await expect(calendar.getByRole('button',{name:/^\d+월$/})).toHaveCount(12);await expect(member.locator('.notice-body')).toHaveCount(0);
  await calendar.getByText('이달 전체 일정',{exact:true}).click();
  await expect(calendar.locator('.pastoral-calendar-events')).not.toContainText(/34공동체|56공동체|67공동체|78공동체|알파공동체|Joy|라오스/);
  const club=calendar.locator('.pastoral-calendar-events li').filter({hasText:'45공동체 독서클럽'});await expect(club).toHaveCount(1);await expect(club.locator('small')).toHaveCount(0);
  await expect(calendar.locator('.is-sunday').filter({hasText:'3(주일)'}).first()).toHaveCSS('color','rgb(153, 45, 59)');await expect(calendar.locator('.is-saturday').filter({hasText:'23(토)'}).first()).toHaveCSS('color','rgb(38, 59, 102)');
  const seminar=calendar.locator('.pastoral-calendar-events li').filter({hasText:'교역자세미나'});await expect(seminar).toContainText('25(월)');await expect(seminar).toContainText('26(화)');
  await calendar.getByRole('button',{name:'2027년 1월 22일(금)',exact:true}).click();
  const selectedDay=calendar.getByRole('region',{name:'선택한 날짜 일정'});await expect(selectedDay).toContainText('45공동체 독서클럽');await expect(calendar.getByRole('button',{name:'2027년 1월 22일(금)',exact:true})).toHaveAttribute('aria-pressed','true');
  await calendar.getByRole('button',{name:'2027년 1월 6일(수)',exact:true}).click();await expect(selectedDay).toContainText('새해특별밤기도회');
  await calendar.getByRole('button',{name:'2027년 1월 2일(토)',exact:true}).click();await expect(selectedDay).toContainText('등록된 일정이 없습니다.');
  await calendar.getByRole('button',{name:'2027년 1월 3일(주일)',exact:true}).click();await expect(selectedDay.locator('li')).toHaveCount(3);
  const cells=calendar.getByRole('table').locator('tbody tr').first().locator('td');await expect(cells).toHaveCount(7);await expect(cells.nth(0).getByRole('button')).toHaveCount(0);await expect(cells.nth(5).getByRole('button')).toHaveAttribute('aria-label','2027년 1월 1일(금)');
  await calendar.getByText('이달 전체 일정',{exact:true}).click();
  for(const width of [320,390,430]){await member.setViewportSize({width,height:844});await expectNoOverflow(member);}await member.screenshot({path:info.outputPath('pastoral-calendar-january.png'),fullPage:true});
  for(let month=1;month<=12;month++){
   await calendar.getByRole('button',{name:month+'월',exact:true}).click();await expect(calendar.getByRole('heading',{name:'2027년 '+month+'월',exact:true})).toBeVisible();
   await calendar.getByText('이달 전체 일정',{exact:true}).click();
   for(const holiday of HOLIDAYS_2027.filter(e=>Number(e.start.slice(5,7))===month))await expect(calendar.locator('li.is-holiday').filter({hasText:holiday.title}).filter({hasText:String(Number(holiday.start.slice(8)))+'('})).toHaveCount(1);
   await expect(calendar).not.toContainText(/34공동체|56공동체|67공동체|78공동체|알파공동체|Joy/);await expectNoOverflow(member);
  }
  await expect(calendar.getByRole('button',{name:'다음 월',exact:true})).toBeDisabled();await calendar.getByRole('button',{name:'이전 월',exact:true}).click();await expect(calendar.getByRole('heading',{name:'2027년 11월',exact:true})).toBeVisible();
  await calendar.getByRole('button',{name:'5월',exact:true}).click();await expect(calendar.getByRole('region',{name:'날짜 미정 일정'})).toContainText('45공동체 비전트립');
  await calendar.getByRole('button',{name:'10월',exact:true}).click();await member.screenshot({path:info.outputPath('pastoral-calendar-holidays.png'),fullPage:true});
  const pdfPath='/api/notices/pastoral-calendar/2027/pdf';expect((await request.get(pdfPath)).status()).toBe(401);const pdf=await member.request.get(pdfPath);expect(pdf.status()).toBe(200);expect(pdf.headers()['content-type']).toBe('application/pdf');expect(pdf.headers()['cache-control']).toBe('private, no-store');
  const source=await readFile('data/pastoral-calendar/2027-source.pdf');expect(createHash('sha256').update(await pdf.body()).digest('hex')).toBe(createHash('sha256').update(source).digest('hex'));
  const body=calendarBody().replace('45공동체 독서클럽','45공동체 독서모임');expect((await page.request.patch('/api/admin/notices/'+id,{data:{title:'2027년 목회월력',body,status:'published'}})).status()).toBe(200);
  expect(parsePastoralCalendar(body)).not.toBe(null);await member.reload();await calendar.getByRole('button',{name:'2027년 1월 22일(금)',exact:true}).click();await expect(calendar.getByRole('region',{name:'선택한 날짜 일정'})).toContainText('45공동체 독서모임');
  expect((await member.request.post('/api/admin/notices',{data:{title:'목회월력',body,status:'published'}})).status()).toBe(403);
 }finally{if(laterId)await db`delete from prayer_app.notices where id=${laterId}::uuid`;if(id)await db`delete from prayer_app.notices where id=${id}::uuid`;await memberContext.close();await db.end();}
});
