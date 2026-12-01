import {beforeEach,it,expect,vi} from "vitest";
const m=vi.hoisted(()=>({session:vi.fn(),get:vi.fn(),save:vi.fn()}));
vi.mock("../../src/features/auth/http-session",()=>({getCurrentSessionUser:m.session}));
vi.mock("../../src/features/bible-reading/highlights",()=>({getReadingHighlights:m.get,saveReadingHighlights:m.save}));
import {GET,PUT} from "../../app/api/bible-reading/highlights/route";
const url="https://app.test/api/bible-reading/highlights?date=2026-12-01";
const request=(body:unknown,origin="https://app.test")=>new Request(url,{method:"PUT",headers:{origin,"content-type":"application/json"},body:JSON.stringify(body)});
beforeEach(()=>{vi.resetAllMocks();m.session.mockResolvedValue({id:"member"});m.get.mockResolvedValue({highlights:[],sharedHighlights:[]});});
it("requires login for both member names and writes, with private response caching",async()=>{
 m.session.mockResolvedValue(null);expect((await GET(new Request(url))).status).toBe(401);expect((await PUT(request({}))).status).toBe(401);expect(m.get).not.toHaveBeenCalled();
 m.session.mockResolvedValue({id:"member"});const response=await GET(new Request(url));expect(response.headers.get("cache-control")).toBe("private, no-store");expect(m.get).toHaveBeenCalledWith("member","2026-12-01");
});
it("binds writes to the session identity, rejects cross-origin or forged identity and validates verses",async()=>{
 const valid={color:"yellow",verses:[{book:19,chapter:55,verse:22}]};
 for(const body of [{...valid,userId:"someone-else"},{...valid,verses:[{book:19,chapter:55,verse:999}]}])expect((await PUT(request(body))).status).toBe(400);
 expect((await PUT(request(valid,"https://evil.test"))).status).toBe(403);expect(m.save).not.toHaveBeenCalled();
 expect((await PUT(request(valid))).status).toBe(200);expect(m.save).toHaveBeenCalledExactlyOnceWith("member","2026-12-01",valid);
});
