import {describe,it,expect} from "vitest";
import {isNoticeComplete,isNoticeDate} from "../../src/features/notices/lifecycle";
import {parseNoticeRequest} from "../../src/features/notices/input";
describe("notice deadline and manual completion",()=>{
 it("expires only after the deadline's full Korean calendar day",()=>{
  const notice={deadline:"2026-12-06"};
  expect(isNoticeComplete(notice,new Date("2026-12-06T14:59:59.999Z"))).toBe(false);
  expect(isNoticeComplete(notice,new Date("2026-12-06T15:00:00Z"))).toBe(true);
  expect(isNoticeComplete({},new Date("2026-12-06"))).toBe(false);
  expect(isNoticeComplete({deadline:"2026-12-30",completedManually:true},new Date("2026-12-01"))).toBe(true);
  expect(isNoticeComplete({deadline:"2026-11-30",completedManually:false},new Date("2026-12-01"))).toBe(true);
 });
 it("rejects impossible dates",()=>{
  for(const date of ["2026-02-29","2026-13-01","2026-04-31","12/6/2026","2026-12-06T00:00:00Z"])expect(isNoticeDate(date),date).toBe(false);
  expect(isNoticeDate("2028-02-29")).toBe(true);
 });
 it("accepts optional deadlines, clears explicit blanks and rejects invalid requests",async()=>{
  const make=(body:unknown)=>new Request("https://app.test/api/admin/notices",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
  const base={title:"모임",body:"안내",status:"published"};
  expect(await parseNoticeRequest(make({...base,deadline:"2026-12-06",completedManually:true}))).toMatchObject({deadline:"2026-12-06",completedManually:true});
  expect(await parseNoticeRequest(make(base))).not.toHaveProperty("deadline");
  const form=new FormData();for(const[k,v]of Object.entries(base))form.set(k,v);form.set("deadline","");form.set("completedManually","false");
  expect(await parseNoticeRequest(new Request("https://app.test/api/admin/notices",{method:"POST",body:form}))).toMatchObject({deadline:null,completedManually:false});
  for(const patch of [{deadline:"2026-02-30"},{completedManually:"true"}])await expect(parseNoticeRequest(make({...base,...patch}))).rejects.toMatchObject({code:"INVALID_INPUT"});
 });
});
