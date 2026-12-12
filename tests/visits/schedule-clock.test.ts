import {describe,it,expect} from 'vitest';
import {scheduleClockParts,scheduleClockValue} from '../../src/features/visits/schedule-period';
describe('12-hour schedule input',()=>{
 it('converts noon and midnight without changing the day',()=>{expect(scheduleClockValue('오전','12','0')).toBe('00:00');expect(scheduleClockValue('오후','12','30')).toBe('12:30');expect(scheduleClockValue('오후','2','5')).toBe('14:05');});
 it('loads existing times and period-only records',()=>{expect(scheduleClockParts('14:30')).toEqual({period:'오후',hour:'2',minute:'30'});expect(scheduleClockParts('00:05')).toEqual({period:'오전',hour:'12',minute:'05'});expect(scheduleClockParts('오전')).toEqual({period:'오전',hour:'',minute:'00'});expect(scheduleClockParts('오후 3시 20분')).toEqual({period:'오후',hour:'3',minute:'20'});});
 it('does not emit invalid clock times',()=>{for(const [h,m] of [['13','00'],['0','00'],['2','60'],['1.5','00']])expect(scheduleClockValue('오전',h,m)).toBe('오전');expect(scheduleClockValue('','','')).toBe('');expect(scheduleClockValue('오후','','')).toBe('오후');});
});
