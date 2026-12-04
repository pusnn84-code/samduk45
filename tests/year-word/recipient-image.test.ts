import {describe,it,expect} from "vitest";
import {wordRecipient,updateWordRecipient} from "../../src/features/year-word/recipient";
import {wrapWord} from "../../components/year-word/word-card-image";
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
