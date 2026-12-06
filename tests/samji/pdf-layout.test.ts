import {describe,it,expect} from 'vitest';
import {SAMJI_REGIONS,regionText,usableRegionText} from '../../public/samji-pdf-layout.mjs';
import {parseSamjiText} from '../../src/features/samji/parse';

describe('mixed image headings and selectable PDF body',()=>{
 it('labels fixed regions even when headings are absent from a long text layer',()=>{
  const item=(str:string,x:number,y:number)=>({str,width:str.length*5,transform:[11,0,0,11,x*841,(1-y)*595]});
  const content={items:[
   item('1) 첫 질문은 무엇인가요?',.065,.14),item('2) 두 번째 질문은',.065,.17),item('무엇인가요?',.065,.199),
   item('신실하게 진실하게',.065,.305),item('함께 기도합니다.',.065,.42),
   item('베드로전서 1장 13-21절',.122,.505),item('13 그러므로 너희 마음의 허리를 동이고',.065,.54),
   item('“하나님 앞에서”',.55,.095),item('하나님 앞에서 신실하게 살아갑니다.'.repeat(10),.55,.15),
   item('1) 적용 질문 하나?',.55,.68),item('2) 적용 질문 둘?',.55,.73),
   item('1) 첫 기도 제목입니다.',.55,.815),item('2) 두 번째 기도 제목입니다.',.55,.85),
  ]};
  const raw='2026. 12. 6\n'+SAMJI_REGIONS.map(([heading,box])=>heading+'\n'+regionText(content,{width:841,height:595},box)).join('\n')+'\n주기도문';
  const parsed=parseSamjiText(raw,'은혜의샘지(261206).pdf');
  expect(parsed.date).toBe('2026-12-06');expect(parsed.title).toBe('하나님 앞에서');
  expect(parsed.content.filter(b=>b.kind==='question').map(b=>b.text)).toEqual(['첫 질문은 무엇인가요?','두 번째 질문은 무엇인가요?','적용 질문 하나?','적용 질문 둘?']);
  expect(parsed.content[4].text).toContain('13 그러므로');expect(parsed.content[5].text).not.toContain('첫 질문');
  expect(parsed.content[8].text).toBe('첫 기도 제목입니다.');expect(parsed.content[9].text).toBe('두 번째 기도 제목입니다.');
 });
 it('uses OCR for an empty or unreadable region rather than treating the whole PDF as readable',()=>{
  expect(usableRegionText('')).toBe(false);expect(usableRegionText('1)')).toBe(false);
  expect(usableRegionText('질문 \uFFFD')).toBe(false);expect(usableRegionText('신실하게 진실하게')).toBe(true);
 });
});
