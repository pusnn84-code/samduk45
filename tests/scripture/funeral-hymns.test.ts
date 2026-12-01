import {describe,it,expect} from "vitest";
import {readFileSync,existsSync} from "node:fs";
import path from "node:path";
import {funeralHymns,findFuneralHymn,findFuneralHymns} from "../../src/content/funeral-hymns";
describe("funeral hymn booklet",()=>{
 it("preserves all 70 songs in booklet order and their continuation pages",()=>{
  expect(funeralHymns).toHaveLength(70);expect(new Set(funeralHymns.map(h=>h.id)).size).toBe(70);
  expect(funeralHymns.flatMap(h=>h.files)).toHaveLength(73);
  for(const hymn of funeralHymns)for(const file of hymn.files){
   expect(file).toMatch(/^\d{3}-[12]$/);
   const location=path.join(process.cwd(),"data/scripture-library/funeral-hymns",file+".webp");
   expect(existsSync(location),file).toBe(true);
   const bytes=readFileSync(location);expect(bytes.subarray(0,4).toString()).toBe("RIFF");expect(bytes.subarray(8,12).toString()).toBe("WEBP");
  }
  for(const id of ["008","011","027"])expect(findFuneralHymn(id)?.files).toHaveLength(2);
 });
 it("searches by booklet number and preserves the original hymnal reference",()=>{
  expect(findFuneralHymns("1번").map(h=>h.id)).toEqual(["001"]);
  expect(findFuneralHymns("우리다시 만날").map(h=>h.number)).toEqual([3]);
  expect(findFuneralHymns("44")[0]).toMatchObject({id:"044",number:44,hymnNumber:null,referenceLabel:"통일찬송가 467장",title:"내게로 와서 쉬어라"});
  expect(findFuneralHymns("175")).toEqual([]);
  expect(funeralHymns.map(h=>h.number)).toEqual(Array.from({length:70},(_,i)=>i+1));
  expect(findFuneralHymns("친애한")[0]).toMatchObject({id:"020",label:"20번",referenceLabel:"통일찬송가 294장"});
  expect(findFuneralHymns("시온성")[0]?.id).toBe("070");
  expect(findFuneralHymns("존재하지않는제목")).toEqual([]);
  expect(findFuneralHymn("../001")).toBeUndefined();
 });
});
