import {describe,it,expect} from 'vitest';
import {randomUUID} from 'node:crypto';
import {encodeSamjiScore,type ScoreCanvas,SAMJI_SCORE_IMAGE_LIMIT} from '../../public/samji-score-image.mjs';
import {Block} from '../../src/features/samji/policy';
const png='data:image/png;base64,iVBORw0KGgoAAA==',jpeg='data:image/jpeg;base64,/9j/AAAA';
function canvas(encode:(type:string,quality?:number)=>string):ScoreCanvas{return {width:1000,height:1400,toDataURL:encode,getContext:()=>({fillStyle:'',fillRect:()=>{},drawImage:()=>{}})};}
describe('bounded hymn score encoding',()=>{
 it('retains a small original PNG without resampling it',()=>{
  const source=canvas(()=>png);expect(encodeSamjiScore(source,{createCanvas:()=>{throw Error('unneeded conversion');}})).toBe(png);expect(source.width).toBe(1000);
 });
 it('compresses an oversized PNG at original dimensions and releases its work canvas',()=>{
  const source=canvas(()=>png+'A'.repeat(SAMJI_SCORE_IMAGE_LIMIT)),qualities:number[]=[];
  const target=canvas((type,quality)=>{qualities.push(quality!);expect(type).toBe('image/jpeg');expect(target.width).toBe(1000);return jpeg;});
  expect(encodeSamjiScore(source,{createCanvas:()=>target})).toBe(jpeg);expect(qualities).toEqual([.92]);expect(target.width).toBe(0);expect(source.width).toBe(1000);
 });
 it('resizes when neither full-sized encoding fits and never exceeds the budget',()=>{
  const large=png+'A'.repeat(1000),source=canvas(()=>large),widths:number[]=[];
  const target=canvas(type=>{widths.push(target.width);return type==='image/png'&&target.width<=640?png:large;});
  expect(encodeSamjiScore(source,{limit:100,createCanvas:()=>target})).toBe(png);expect(widths).toContain(640);expect(target.width).toBe(0);
 });
 it('returns no image on a browser encoding failure instead of discarding document text',()=>{
  expect(encodeSamjiScore(canvas(()=>{throw Error('ENCODER_FAILED');}))).toBeUndefined();
 });
 it('validates JPEG and existing PNG scores while rejecting unsafe formats and oversize images',()=>{
  const hymn={id:randomUUID(),kind:'hymn',heading:'다함께 찬양',text:'찬양'};
  for(const scoreImage of [png,jpeg])expect(Block.safeParse({...hymn,scoreImage}).success).toBe(true);
  for(const scoreImage of ['data:image/svg+xml;base64,AAAA','data:image/jpeg;base64,not-a-jpeg',jpeg+'A'.repeat(SAMJI_SCORE_IMAGE_LIMIT)])expect(Block.safeParse({...hymn,scoreImage}).success).toBe(false);
 });
});
