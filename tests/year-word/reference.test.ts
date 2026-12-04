import {describe,it,expect} from "vitest";
import {parseWordReference} from "../../src/features/year-word/reference";
import {wordPassage} from "../../src/features/year-word/scripture";
describe("year word scripture lookup",()=>{
 it.each(["요15:4","요한복음 15장 4절","요 15장 4절","요한복음15:4","요 15：4"])("recognizes %s without confusing John's letters",query=>{
  expect(parseWordReference(query)).toMatchObject({book:43,chapter:15,first:4,last:4,key:"43:15:4-4"});
 });
 it("accepts full names, precise abbreviations, Psalms and verse ranges",()=>{
  expect(parseWordReference("시편 23편 1절")).toMatchObject({book:19,chapter:23,first:1});
  expect(parseWordReference("요일 1:4")).toMatchObject({book:62});
  expect(parseWordReference("요 15장 4절-5절")).toMatchObject({book:43,last:5});
 });
 it.each(["요15:99","요22:1","요15:5-4","요15:0","요15","요한15:4","../요15:4","시119:1-176","요15:4<script>"])("rejects incomplete, nonexistent or unsafe reference %s",query=>expect(parseWordReference(query)).toBeNull());
 it("returns the same complete scripture for all three requested formats",async()=>{
  const result=await wordPassage("요15:4");
  expect(result.reference).toBe("요한복음 15:4");expect(result.word).toContain("내 안에 거하라");
  expect(result.word).toContain("열매를 맺을 수 없음 같이");expect(result.word).not.toContain("<");
  expect(await wordPassage("요한복음 15장 4절")).toEqual(result);
  expect(await wordPassage("요 15장 4절")).toEqual(result);
 });
 it("excludes editorial headings from the saved passage text",async()=>{
  const result=await wordPassage("요1:1");expect(result.word).toMatch(/^태초에 말씀이/);expect(result.word).not.toContain("말씀이 육신이 되시다");
 });
});
