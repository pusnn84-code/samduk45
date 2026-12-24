import {describe,it,expect} from "vitest";
import {wrapScriptureCard} from "../../components/year-word/word-card-layout";
import {wrapCardWord} from "../../components/year-word/word-card-image";
const layout=(text:string,width:number)=>wrapScriptureCard(text,width,s=>s.length,wrapCardWord);
describe("scripture card phrase layout",()=>{
 it("prefers a complete clause before the next subject",()=>{
  expect(layout("내 안에 거하라 나도 너희 안에 거하리라",20)).toEqual(["내 안에 거하라","나도 너희 안에 거하리라"]);
 });
 it("keeps modifiers with their noun and preserves all scripture words",()=>{
  const text="하나님께서 하신 일을 기억하고 높이라";
  const lines=layout(text,12);
  expect(lines.join(" ")).toBe(text);
  expect(lines.slice(0,-1).some(line=>line.endsWith("하신"))).toBe(false);
  expect(lines.every(line=>line.length<=12)).toBe(true);
 });
 it("retains intentional paragraph breaks without truncating long text",()=>{
  expect(layout("너는 하나님께서 하신 일을\n\n기억하고 높일지니라",50)).toEqual(["너는 하나님께서 하신 일을","","기억하고 높일지니라"]);
  const text="내 안에 거하라 나도 너희 안에 거하리라 ".repeat(100).trim();
  expect(layout(text,20).join(" ")).toBe(text);
 });
 it("handles words longer than the card width through the existing grapheme fallback",()=>{
  const text="가".repeat(100);
  const lines=layout(text,10);
  expect(lines.join("")).toBe(text);
  expect(lines.every(line=>line.length<=10)).toBe(true);
 });
});