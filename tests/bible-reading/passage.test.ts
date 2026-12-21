import {describe,it,expect} from "vitest";
import {getReadingPassage} from "../../src/features/bible-reading/passage";
import {PREVIOUS_READING_PLAN} from "../../src/content/bible-reading-plan";
import {getBibleReadingChapters} from "../../src/content/bible-reading-links";
describe("shared reading passage for inline and full-page readers",()=>{
 it("returns the scheduled Psalm with its complete original verse rows",async()=>{
  const passage=await getReadingPassage("2026-12-22");
  expect(passage?.title).toBe("시편 73편");expect(passage?.chapters).toHaveLength(1);
  expect(passage?.chapters[0]).toMatchObject({id:"reading-19-73",abbreviation:"시",chapter:73});
  expect(passage?.chapters[0].verses.at(-1)?.[1]).toBe(28);
 });
 it("retains multi-chapter order for older reading dates",async()=>{
  const day=PREVIOUS_READING_PLAN.find(day=>getBibleReadingChapters(day.passage).length>1)!;
  const expected=getBibleReadingChapters(day.passage),passage=await getReadingPassage(day.date);
  expect(passage?.chapters.map(ch=>ch.title)).toEqual(expected.map(ch=>ch.label));
  expect(passage?.chapters.every(ch=>ch.verses.length>0)).toBe(true);
 });
 it("does not invent a reading for an invalid or unplanned date",async()=>{
  expect(await getReadingPassage("../../etc/passwd")).toBeNull();
  expect(await getReadingPassage("2026-12-20")).toBeNull();
 });
});
