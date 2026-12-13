import {describe,it,expect} from 'vitest';
import schedule from '../../data/pastoral-calendar/2027.json';
import {HOLIDAYS_2027,calendarBody,parsePastoralCalendar,calendarMonth,calendarDateLabel,calendarDateTone} from '../../src/features/notices/pastoral-calendar';
describe('2027 pastoral notice calendar',()=>{
 it('includes all 24 named holiday dates and seven substitute holidays from the official calendar',()=>{
  expect(HOLIDAYS_2027).toHaveLength(24);expect(HOLIDAYS_2027.filter(e=>e.title.startsWith('대체공휴일')).map(e=>e.start)).toEqual(['2027-02-09','2027-05-03','2027-07-19','2027-08-16','2027-10-04','2027-10-11','2027-12-27']);
  expect(HOLIDAYS_2027.some(e=>e.start==='2027-06-07')).toBe(false);
 });
 it('retains common church and 45 events while excluding other-community and young-adult columns',()=>{
  expect(schedule).toHaveLength(149);expect(schedule.some(e=>/(?:34|56|67|78|알파)공동체|Joy|라오스|올테이블|청년축제/.test(e.title))).toBe(false);
  expect(schedule.filter(e=>e.title==='45공동체 독서클럽').map(e=>e.start)).toEqual(['2027-01-22','2027-10-16']);
  expect(schedule.find(e=>e.start==='2027-01-04')?.title).toBe('새해특별밤기도회');
 });
 it('round-trips readable editable notice text and preserves undated events without fabricated days',()=>{
  expect(parsePastoralCalendar(calendarBody())).toEqual(schedule);
  expect(schedule.find(e=>e.title==='45공동체 비전트립')?.start).toBe('2027-05');
  expect(calendarMonth(schedule,5).at(-1)?.title).toBe('45공동체 비전트립');
  expect(calendarDateLabel('2027-05',5)).toBe('날짜 미정');
 });
 it('leaves ordinary or malformed notices alone, including impossible dates and reversed ranges',()=>{
  for(const body of ['보통 공지','2027년 목회월력\n설명만 있습니다.','2027년 목회월력\n2027-02-30 | 잘못된 날짜','2027년 목회월력\n2027-01-03~2027-01-02 | 역순','2027년 목회월력\n2028-01-01 | 다른 연도'])expect(parsePastoralCalendar(body)).toBe(null);
 });
 it('formats each endpoint with its own weekday and prioritizes holiday red over Saturday navy',()=>{
  expect(calendarDateLabel('2027-01-25',1)).toBe('25(월)');expect(calendarDateLabel('2027-01-26',1)).toBe('26(화)');expect(calendarDateLabel('2027-01-03',1)).toBe('3(주일)');
  expect(calendarDateTone('2027-01-03')).toBe('sunday');expect(calendarDateTone('2027-01-23')).toBe('saturday');expect(calendarDateTone('2027-12-25')).toBe('holiday');expect(calendarDateTone('2027-02-09')).toBe('holiday');
 });
 it('shows cross-month events in both months, deduplicates exact records and sorts holidays with schedules',()=>{
  const item={start:'2027-01-31',end:'2027-02-02',title:'여러 날 일정'};
  expect(calendarMonth([item,item],1).filter(e=>e.title===item.title)).toHaveLength(1);expect(calendarMonth([item],2).some(e=>e.title===item.title)).toBe(true);
  expect(calendarDateLabel(item.start,2)).toBe('1/31(주일)');expect(calendarMonth([],2).map(e=>e.start)).toEqual(['2027-02-06','2027-02-07','2027-02-08','2027-02-09']);
  for(const e of schedule){if(e.start.length===10)expect(new Date(e.start+'T00:00:00Z').toISOString().slice(0,10)).toBe(e.start);expect(e.end>=e.start).toBe(true);}
 });
});
