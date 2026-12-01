import {it,expect} from "vitest";
import {readingHighlightReferences,validateReadingHighlights} from "../../src/features/bible-reading/highlights";
it("limits shared reading highlights to the selected date's actual reading chapters",()=>{
 expect(readingHighlightReferences("2026-12-01").map(r=>[r.book,r.chapter])).toEqual([[19,55]]);
 expect(()=>validateReadingHighlights("2026-12-01",{color:"yellow",verses:[{book:19,chapter:55,verse:22}]})).not.toThrow();
 expect(()=>validateReadingHighlights("2026-12-01",{color:"yellow",verses:[{book:19,chapter:54,verse:1}]})).toThrow();
 for(const date of ["2026-12-06","invalid","2026-02-30"])expect(()=>readingHighlightReferences(date)).toThrow();
});
