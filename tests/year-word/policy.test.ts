import {describe,it,expect,vi} from "vitest";
import {CardInput,defaultYear} from "../../src/features/year-word/policy";
import {prepareProductionYearWord,upgradeYearWord} from "../../scripts/prepare-year-word.mjs";
describe("yearly private words",()=>{
 it("uses the current Korean year and falls back only to an available past year",()=>{
  expect(defaultYear([2027,2026],new Date("2026-12-04T00:00:00Z"))).toBe(2026);
  expect(defaultYear([2028,2026],new Date("2027-01-02T00:00:00Z"))).toBe(2026);
  expect(defaultYear([2027,2026],new Date("2026-12-31T15:00:00Z"))).toBe(2027);
 });
 it("does not accept a client-supplied owner, empty scripture or invalid versions",()=>{
  const input={id:"00000000-0000-4000-8000-000000000701",year:2026,word:"내 안에 거하라",reference:"요한복음 15:4",version:0};
  expect(CardInput.safeParse(input).success).toBe(true);
  expect(CardInput.parse(input)).toMatchObject({relation:"self",personName:""});
  expect(CardInput.parse({...input,relation:"wife",personName:"김은혜"})).toMatchObject({relation:"wife",personName:"김은혜"});
  expect(CardInput.safeParse({...input,relation:"admin"}).success).toBe(false);
  for(const change of [{owner:"someone"},{word:" "},{version:-1},{year:1}])expect(CardInput.safeParse({...input,...change}).success).toBe(false);
 });
 it("does not connect from ordinary local and preview builds",async()=>{
  await expect(prepareProductionYearWord({VERCEL_ENV:"preview",DATABASE_URL:"invalid"})).resolves.toEqual({status:"skipped"});
  await expect(prepareProductionYearWord({VERCEL_ENV:"production"})).rejects.toThrow("DATABASE_REQUIRED");
 });
 it("fails closed on a partial migration and rolls back",async()=>{
  const query=vi.fn(async (q:string)=>({rows:q.includes("from pg_class")?[{marker:"samduk45:year-word:20261204",relrowsecurity:true}]:[]}));
  await expect(upgradeYearWord({query} as unknown as Parameters<typeof upgradeYearWord>[0])).rejects.toThrow("UNEXPECTED_STATE");
  expect(query.mock.calls.at(-1)?.[0]).toBe("rollback");
 });
 it("repeated deployments preserve saved private cards",async()=>{
  const query=vi.fn(async(q:string)=>({rows:q.includes("from pg_class")?Array.from({length:2},()=>({marker:"samduk45:year-word:20261204",relrowsecurity:true})):[]}));
  await expect(upgradeYearWord({query} as unknown as Parameters<typeof upgradeYearWord>[0])).resolves.toEqual({status:"already-ready"});
  expect(query.mock.calls.some(([q])=>q.includes("insert into")||q.includes("delete from"))).toBe(false);
 });
});
