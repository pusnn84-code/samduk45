import {it,expect} from "vitest";
import {HighlightInput} from "../../src/features/scripture/highlights";
import {highlightColorIds,highlightColors} from "../../src/features/scripture/highlight-colors";
it("accepts all five marker colors while rejecting unrecognized colors",()=>{
 expect(highlightColorIds).toHaveLength(5);expect(highlightColors.map(c=>c.id)).toEqual([...highlightColorIds]);
 for(const color of highlightColorIds)expect(HighlightInput.safeParse({color,verses:[{book:19,chapter:55,verse:23}]}).success,color).toBe(true);
 for(const color of ["red","orange","transparent"])expect(HighlightInput.safeParse({color,verses:[{book:19,chapter:55,verse:23}]}).success,color).toBe(false);
});
