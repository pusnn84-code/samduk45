import {describe,it,expect} from 'vitest';
import {isSchedulePeriod,selectedSchedulePeriod} from '../../src/features/visits/schedule-period';
import {MinistryInput} from '../../src/features/visits/shared-calendar';
import {displayTime,timeSortKey} from '../../src/features/visits/shared-calendar-policy';
import {googleExportBody,exactTime} from '../../src/features/google-calendar/export-policy';
import {safeVisitTime} from '../../src/features/email/policy';

describe('morning and afternoon schedule periods',()=>{
 it('selects a period for existing times without inventing one for unknown text',()=>{
  for(const [value,expected] of [['오전','오전'],['오후','오후'],['00:00','오전'],['11:59','오전'],['12:00','오후'],['23:59','오후'],['오전 12시','오전'],['오후2시','오후'],['시간 미정',''],['25:00','']])expect(selectedSchedulePeriod(value)).toBe(expected);
 });
 it('accepts both periods while preserving valid exact-time and all-day inputs',()=>{
  for(const time of ['오전','오후','14:30'])expect(MinistryInput.safeParse({title:'일정',startDate:'2027-01-05',time}).success).toBe(true);
  for(const time of ['','저녁','오후 3시','25:00'])expect(MinistryInput.safeParse({title:'일정',startDate:'2027-01-05',time}).success).toBe(false);
  expect(MinistryInput.safeParse({title:'종일',startDate:'2027-01-05',time:'',allDay:true}).success).toBe(true);
  expect(isSchedulePeriod('오전')).toBe(true);expect(isSchedulePeriod('오후 2시')).toBe(false);
 });
 it('keeps periods in calendar labels and notifications and sorts morning first',()=>{
  for(const time of ['오전','오후']){expect(displayTime(time)).toBe(time);expect(safeVisitTime(time)).toBe(time);expect(exactTime(time)).toBe(null);}
  expect(timeSortKey('오전')).toBeLessThan(timeSortKey('오후'));
 });
 it('exports a period as a labeled date event without fabricating a clock time',()=>{
  const source={kind:'ministry' as const,id:'00000000-0000-4000-8000-000000000501',title:'전도대',location:'교회',startDate:'2027-01-05',endDate:'2027-01-05',time:'오후',allDay:false,repeat:'biweekly' as const,repeatUntil:'2027-02-02'};
  const event=googleExportBody(source);
  expect(event.summary).toBe('전도대 (오후)');expect(event.start).toEqual({date:'2027-01-05'});expect(event.end).toEqual({date:'2027-01-06'});
  expect(event.description).toContain('입력한 시간: 오후');expect(event.recurrence).toEqual(['RRULE:FREQ=WEEKLY;INTERVAL=2;UNTIL=20270202']);
  expect(googleExportBody({...source,allDay:true}).summary).toBe('전도대');
 });
});
