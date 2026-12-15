import {describe,it,expect} from "vitest";
import {wordRecipient,updateWordRecipient} from "../../src/features/year-word/recipient";
import {wrapWord,wrapCardWord} from "../../components/year-word/word-card-image";
import {wordCardArt} from "../../components/year-word/word-card-art";
import type {Card} from "../../src/features/year-word/policy";
const card:Card={id:"00000000-0000-4000-8000-000000000701",year:2026,word:"내 안에 거하라",reference:"요한복음 15:4",version:1,relation:"wife",personName:"김은혜"};
describe("one recipient field for stored and new cards",()=>{
 it("uses a stored name first, otherwise preserves a legacy relation",()=>{
  expect(wordRecipient(card)).toBe("김은혜");
  expect(wordRecipient({...card,personName:""})).toBe("아내");
  expect(wordRecipient({...card,relation:"self",personName:""})).toBe("본인");
 });
 it("retains old metadata when unchanged and accepts any new recipient label",()=>{
  expect(updateWordRecipient(card," 김은혜 ")).toBe(card);
  expect(updateWordRecipient(card,"아들")).toMatchObject({relation:"other",personName:"아들"});
  expect(updateWordRecipient(card,"본인")).toMatchObject({relation:"self",personName:""});
  expect(card.personName).toBe("김은혜");
 });
});
describe("readable exported word image wrapping",()=>{
 it("avoids isolated final syllables and respects explicit verse line breaks",()=>{
  const text="내 안에 거하라 나도 너희 안에 거하리라";
  const result=wrapCardWord(text,20,s=>s.length);
  expect(result).toEqual(["내 안에 거하라","나도 너희 안에 거하리라"]);
  expect(result.join(" ")).toBe(text);
  expect(wrapCardWord("내 안에 거하라\n나도 너희 안에 거하리라",20,s=>s.length)).toEqual(result);
  expect(wrapCardWord("가".repeat(100),20,s=>s.length).join("")).toBe("가".repeat(100));
 });
 it("keeps dependent Korean phrases together without losing scripture",()=>{
  const text="하나님께서 하신 일을 기억하고 높이라";
  const result=wrapCardWord(text,12,s=>s.length);
  expect(result.join(" ")).toBe(text);
  expect(result.some((line,i)=>/하신$/.test(line)&&i<result.length-1)).toBe(false);
  const manual="너는 하나님께서 하신 일을\n기억하고 높일지니라";
  expect(wrapCardWord(manual,50,s=>s.length)).toEqual(manual.split("\n"));
 });
 it("chooses an appropriate drawing and defaults to the Bible for unmatched passages",()=>{
  expect(wordCardArt(card)).toBe("/year-word-art/13.webp");
  expect(wordCardArt({...card,word:"여호와는 나의 목자시니"})).toBe("/year-word-art/27.webp");
  const other={word:"강하고 담대하라",reference:"수 1:9"};expect(wordCardArt(other)).toBe("/year-word-art/21.webp");
 });
 it("prioritizes shields and remembrance over incidental scenery",()=>{
  for(const word of ["여호와는 나의 방패이시라","여호와 하나님은 해요 방패이시라","하나님의 전신 갑주를 입으라","성령의 검을 가지라"]){expect(wordCardArt({...card,word})).toBe("/year-word-art/31.webp");}
  for(const word of ["하나님이 하신 일을 기억하고 높이라","너는 하나님께서 하신 일을 기억하고 높일지니라","그가 행하신 일을 기억하고 찬양하라"]){expect(wordCardArt({...card,word})).toBe("/year-word-art/21.webp");}
  expect(wordCardArt({...card,word:"강하고 담대하라"})).not.toBe("/year-word-art/17.webp");
 });
 it("wraps Korean words and keeps all text rather than truncating",()=>{
  expect(wrapWord("가나다라마바",4,t=>Array.from(t).length)).toEqual(["가나다라","마바"]);
  const text="내 안에 거하라 ".repeat(400);
  expect(wrapWord(text,20,t=>Array.from(t).length).join("")).toBe(text);
 });
 it("preserves paragraph breaks and joined emoji graphemes",()=>{
  expect(wrapWord("첫째\n둘째",20,t=>t.length)).toEqual(["첫째","둘째"]);
  expect(wrapWord("가족👨‍👩‍👧‍👦",2,t=>Array.from(new Intl.Segmenter("ko",{granularity:"grapheme"}).segment(t)).length)).toEqual(["가족","👨‍👩‍👧‍👦"]);
 });
});
