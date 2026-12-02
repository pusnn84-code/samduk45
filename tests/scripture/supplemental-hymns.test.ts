import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import path from "node:path";
import {supplementalHymns,findSupplementalHymn,findSupplementalHymns} from "../../src/content/supplemental-hymns";
describe("supplemental hymnal",()=>{
 it("preserves all 233 booklet numbers, shared-page crops and continuations",()=>{
  expect(supplementalHymns.map(h=>h.number)).toEqual(Array.from({length:233},(_,i)=>i+1));
  expect(supplementalHymns.flatMap(h=>h.files)).toHaveLength(275);
  for(const h of supplementalHymns){expect(h.title.length).toBeGreaterThan(1);for(const file of h.files){
   expect(file).toMatch(/^\d{3}-[1-9]$/);
   const bytes=readFileSync(path.join(process.cwd(),"data/scripture-library/supplemental-hymns",file+".webp"));
   expect(bytes.subarray(0,4).toString()).toBe("RIFF");expect(bytes.subarray(8,12).toString()).toBe("WEBP");
  }}
  expect(findSupplementalHymn("002")?.files).toHaveLength(2);
  expect(findSupplementalHymn("042")?.files).toHaveLength(1);
  expect(findSupplementalHymn("043")?.title).toBe("내 주 되신 주");
  expect(findSupplementalHymn("012")?.files).toHaveLength(2);
  expect(findSupplementalHymn("013")?.files).toHaveLength(1);
  expect(findSupplementalHymn("233")?.files).toHaveLength(1);
 });
 it("finds booklet numbers and titles without whitespace sensitivity",()=>{
  expect(findSupplementalHymns("1번")[0]?.title).toBe("가시관 머리에 쓰신");
  expect(findSupplementalHymns("주의믿음")[0]?.number).toBe(30);
  expect(findSupplementalHymns("233")[0]?.title).toBe("휘장을 지나 담대히");
  expect(findSupplementalHymns("999")).toEqual([]);expect(findSupplementalHymn("../001")).toBeUndefined();
  expect(findSupplementalHymns("195")[0]?.title).toBe("주의 전에 나올 때");
 });
});
