import {it,expect} from 'vitest';
import {formatSamjiScripture,scriptureSpacing} from '../../src/features/samji/scripture-layout';
const verse19='오직 흠 없고 점 없는 어린 양 같은 그리스도의 보배로운 피로 된 것이니라';
it('removes print line endings within each verse and repairs split words only against matching Bible characters',()=>{
 const source='베드로전서 1장 19-20절\n19 오직 흠 없고 점 없는 어린 양\n같은 그리스도의 보배로\n운 피로 된 것이니\n라\n20 그는 창세 전부터\n미리 알린 바 되신 이나';
 const value=formatSamjiScripture(source,[{first:19,last:19,text:verse19},{first:20,last:20,text:'그는 창세 전부터 미리 알린 바 되신 이나'}]);
 expect(value.reference).toBe('베드로전서 1장 19-20절');expect(value.paragraphs.map(p=>p.number)).toEqual(['19','20']);expect(value.paragraphs[0].text).toBe(verse19);expect(value.paragraphs[1].text).toBe('그는 창세 전부터 미리 알린 바 되신 이나');expect(source).toContain('것이니\n라');
});
it('preserves manually shortened passages and edited words instead of substituting a different verse',()=>{
 expect(scriptureSpacing('보배로\n운 피로 된 것이니\n라',verse19)).toBe('보배로운 피로 된 것이니라');
 const value=formatSamjiScripture('벧전 1:19\n19 내가 직접 수정한\n문장을 유지합니다.',[{first:19,last:19,text:verse19}]);expect(value.paragraphs[0].text).toBe('내가 직접 수정한 문장을 유지합니다.');
});
it('retains intentional paragraphs for unnumbered notes and handles unavailable reference data',()=>{
 expect(formatSamjiScripture('첫 문단을\n계속 읽습니다.\n\n둘째 문단입니다.').paragraphs.map(p=>p.text)).toEqual(['첫 문단을 계속 읽습니다.','둘째 문단입니다.']);
 expect(formatSamjiScripture('19 첫 번째 인쇄줄\n같은 절의 이어지는 줄\n20 다음 절입니다.').paragraphs).toEqual([{number:'19',text:'첫 번째 인쇄줄 같은 절의 이어지는 줄'},{number:'20',text:'다음 절입니다.'}]);
});
it('separates unnumbered API verses only when the complete character sequence matches the referenced passage',()=>{
 const value=formatSamjiScripture('베드로전서 1:19-20\n\n'+verse19+'\n다음 말씀입니다.',[{first:19,last:19,text:verse19},{first:20,last:20,text:'다음 말씀입니다.'}]);expect(value.paragraphs).toEqual([{number:'19',text:verse19},{number:'20',text:'다음 말씀입니다.'}]);
});
