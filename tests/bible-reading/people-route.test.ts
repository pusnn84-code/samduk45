import {beforeEach,it,expect,vi} from "vitest";
const mock=vi.hoisted(()=>({session:vi.fn(),read:vi.fn()}));
vi.mock("../../src/features/auth/http-session",()=>({getCurrentSessionUser:mock.session}));
vi.mock("../../src/features/bible-reading/people-service",()=>({getReadingPeople:mock.read}));
import {GET} from "../../app/api/bible-reading/participants/route";
const endpoint="https://example.test/api/bible-reading/participants";
beforeEach(()=>{vi.clearAllMocks();mock.session.mockResolvedValue({id:"signed-in",role:"member"});mock.read.mockResolvedValue({cycleStart:"2026-11-30",totalDays:97,participants:[],ownCompletedDates:[]});});
it("requires a signed-in member before reading names or completion dates",async()=>{
 mock.session.mockResolvedValue(null);expect((await GET(new Request(endpoint+"?date=2026-12-05"))).status).toBe(401);expect(mock.read).not.toHaveBeenCalled();
});
it("lets ordinary members view progress, scopes private dates to the session, and prevents shared caching",async()=>{
 const response=await GET(new Request(endpoint+"?date=2026-12-05&userId=other"));expect(response.status).toBe(200);expect(mock.read).toHaveBeenCalledWith("signed-in","2026-12-05");expect(response.headers.get("cache-control")).toBe("private, no-store");
});
it("rejects missing, malformed and unscheduled dates before querying",async()=>{
 for(const suffix of ["","?date=bad","?date=2026-12-06","?date=2026-13-01"]){expect((await GET(new Request(endpoint+suffix))).status).toBe(400);}expect(mock.read).not.toHaveBeenCalled();
});
it("hides internal database failures",async()=>{
 mock.read.mockRejectedValue(Error("private connection details"));const response=await GET(new Request(endpoint+"?date=2026-12-05"));expect(response.status).toBe(503);expect(await response.json()).toEqual({code:"UNAVAILABLE"});
});
