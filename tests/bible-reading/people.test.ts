import {describe,it,expect} from "vitest";
import {groupReadingPeople} from "../../src/features/bible-reading/people";
import type {ReadingParticipant} from "../../src/features/bible-reading/types";
import {PUBLIC_READING_CYCLES,publicReadingDate} from "../../src/features/bible-reading/reading-cycles";
const p=(id:string,completedDays:number,name=id,samName:string|null="1-1샘"):ReadingParticipant=>({id,name,samName,completedDays});
describe("grouped community reading progress",()=>{
 it("starts public results with Psalms without redirecting newer reading dates",()=>{
  expect(PUBLIC_READING_CYCLES.map(c=>c.plan[0].date)).toEqual(["2026-11-30"]);
  expect(publicReadingDate("2026-11-28")).toBe("2026-11-30");expect(publicReadingDate("2027-03-22")).toBe("2027-03-22");
 });
 it("always sorts high to low, combines exact ties and includes prior-cycle readers at zero",()=>{
  const people=[p("a",1),p("b",6),p("c",0),p("d",6),p("e",3)];
  const groups=groupReadingPeople(people,97);
  expect(groups.map(g=>g.completedDays)).toEqual([6,3,1,0]);expect(groups[0].people.map(p=>p.id)).toEqual(["b","d"]);expect(groups[0].percent).toBe(6.2);
  expect(people.map(p=>p.id)).toEqual(["a","b","c","d","e"]);
 });
 it("never groups different counts merely because their displayed percentages round together",()=>{
  const result=groupReadingPeople([p("a",1),p("b",2)],10000);expect(result).toHaveLength(2);expect(result.map(g=>g.completedDays)).toEqual([2,1]);
 });
 it("uses natural sam ordering inside ties, keeps separate identities with duplicate names, and searches names",()=>{
  const data=[p("c",4,"김은혜","1-10샘"),p("b",4,"김은혜","1-2샘"),p("a",4,"박소망",null)];
  expect(groupReadingPeople(data,97)[0].people.map(p=>p.id)).toEqual(["b","c","a"]);
  expect(groupReadingPeople(data,97,"김은혜")[0].people).toHaveLength(2);expect(groupReadingPeople(data,97,"없는이름")).toEqual([]);
 });
 it("regroups after a completion changes and handles a complete plan",()=>{
  const data=[p("a",2),p("b",2),p("c",1)];data[2].completedDays=3;
  expect(groupReadingPeople(data,97).map(g=>g.people.map(p=>p.id))).toEqual([["c"],["a","b"]]);expect(groupReadingPeople([p("a",97)],97)[0].percent).toBe(100);
 });
});
