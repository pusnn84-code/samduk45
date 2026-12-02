import {it,expect} from 'vitest';
import {chapterNeighbors,hymnNeighbors,readingNeighbors,readingHighlightDate} from '../src/content/scripture-navigation';
it('moves chapter by chapter and crosses canonical book boundaries without wrapping',()=>{expect(chapterNeighbors(1,1)).toMatchObject({previous:null,next:{href:'/scripture/bible/1/2'}});expect(chapterNeighbors(1,50).next?.href).toBe('/scripture/bible/2/1');expect(chapterNeighbors(2,1).previous?.href).toBe('/scripture/bible/1/50');expect(chapterNeighbors(66,22)).toMatchObject({next:null,previous:{href:'/scripture/bible/66/21'}});expect(chapterNeighbors(1,51)).toEqual({previous:null,next:null});});
it('keeps the selected reading date while moving into the whole Bible reader',()=>{expect(readingNeighbors(chapterNeighbors(19,54),'2026-11-30').next?.href).toBe('/scripture/bible/19/55?readingDate=2026-11-30');});
it('uses actual neighboring hymn numbers and disables the ends',()=>{expect(hymnNeighbors(18)).toMatchObject({previous:{href:'/scripture/hymns/17'},next:{href:'/scripture/hymns/19'}});expect(hymnNeighbors(1).previous).toBeNull();expect(hymnNeighbors(645).next).toBeNull();expect(hymnNeighbors(0)).toEqual({previous:null,next:null});});

it('resolves highlight dates for next/previous chapters within their reading cycle',()=>{
 expect(readingHighlightDate(19,57,'2026-12-02')).toBe('2026-12-03');
 expect(readingHighlightDate(19,56,'2026-12-03')).toBe('2026-12-02');
 expect(readingHighlightDate(19,57,'2026-12-03')).toBe('2026-12-03');
 expect(readingHighlightDate(19,57,'2026-05-28')).toBe('2026-05-28');
 expect(readingHighlightDate(20,1,'2026-12-03')).toBeUndefined();
 expect(readingHighlightDate(19,57,'invalid')).toBeUndefined();
});
