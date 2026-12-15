import {it,expect} from 'vitest';
import {formatSamjiScripture,scriptureSpacing,samjiScriptureSource} from '../../src/features/samji/scripture-layout';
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

it('shows one section label and reference while retaining the stored source',()=>{
 const raw='성경봉독\n베드로전서 1장 19절\n성경봉독\n베드로전서 1장 19절\n19 오직 흠 없고 점 없는 어린 양';
 const value=formatSamjiScripture(samjiScriptureSource(raw,'성경봉독 · 베드로전서 1장 19절'));expect(value.reference).toBe('베드로전서 1장 19절');expect(value.paragraphs).toEqual([{number:'19',text:'오직 흠 없고 점 없는 어린 양'}]);expect(raw.match(/성경봉독/g)).toHaveLength(2);
});
it('keeps legacy heading references and multiple passages without removing verse text',()=>{
 expect(samjiScriptureSource('19 같은 말씀','성경통독 · 베드로전서 1장 19절')).toBe('베드로전서 1장 19절\n19 같은 말씀');
 const raw='성경봉독\n베드로전서 1장 22절, 4장 8-11절\n성경봉독\n베드로전서 1장 22절, 4장 8-11절\n1:22 서로 사랑하라\n4:8-11\n8 뜨겁게 서로 사랑하라';const value=samjiScriptureSource(raw);expect(value.match(/베드로전서/g)).toHaveLength(1);expect(value).toContain('1:22 서로 사랑하라');expect(value).toContain('4:8-11');expect(value).toContain('8 뜨겁게 서로 사랑하라');
});

it('separates chapter-qualified verses across several passages and repairs each against its own chapter',()=>{
 const raw='베드로전서 1장 22절, 4장 8-11절\n1:22 너희가 진리를\n순종함으로\n4:8-11\n8 무엇보다도 뜨겁게 서로\n사랑할지니\n9 서로 대접하기를 원망 없이\n하고\n10 각각 은사를\n받은 대로\n11 누가 말하려면';
 const value=formatSamjiScripture(raw,[{chapter:1,first:22,last:22,text:'너희가 진리를 순종함으로'},{chapter:4,first:8,last:8,text:'무엇보다도 뜨겁게 서로 사랑할지니'},{chapter:4,first:9,last:9,text:'서로 대접하기를 원망 없이 하고'}]);
 expect(value.reference).toBe('베드로전서 1장 22절, 4장 8-11절');
 expect(value.paragraphs.map(p=>p.number)).toEqual(['1:22','4:8','4:9','4:10','4:11']);
 expect(value.paragraphs[0].text).toBe('너희가 진리를 순종함으로');
 expect(value.paragraphs[2].text).toBe('서로 대접하기를 원망 없이 하고');
 expect(value.paragraphs.some(p=>p.text.includes('4:8-11'))).toBe(false);
});
it('reads a reference whose range wraps onto the next printed line',()=>{
 const value=formatSamjiScripture('베드로전서 1장 22절, 4장 8-\n11절\n1:22 서로 사랑하라\n4:8-11\n8 뜨겁게 사랑하라');
 expect(value.reference).toBe('베드로전서 1장 22절, 4장 8- 11절');
 expect(value.paragraphs).toEqual([{number:'1:22',text:'서로 사랑하라'},{number:'4:8',text:'뜨겁게 사랑하라'}]);
});
it('retains chapter-qualified manually edited text',()=>{
 expect(formatSamjiScripture('요 15:4\n15:4 내가 적은\n짧은 말씀',[{chapter:15,first:4,last:4,text:'내 안에 거하라 나도 너희 안에 거하리라'}]).paragraphs).toEqual([{number:'4',text:'내가 적은 짧은 말씀'}]);
});
