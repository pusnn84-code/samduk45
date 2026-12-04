import {beforeEach,describe,expect,it,vi} from "vitest";
const mock=vi.hoisted(()=>({user:vi.fn(),members:vi.fn(),own:vi.fn()}));
vi.mock("../../src/features/auth/http-session",()=>({getCurrentSessionUser:mock.user}));
vi.mock("../../src/features/year-word/service",()=>({listMemberWords:mock.members,listWords:mock.own,saveWord:vi.fn(),deleteWord:vi.fn(),wordPhoto:vi.fn(),saveTheme:vi.fn()}));
import {members,list} from "../../src/features/year-word/http";
describe("pastor-only yearly word browsing",()=>{
 beforeEach(()=>{vi.clearAllMocks();mock.members.mockResolvedValue({year:2026,cards:[],years:[2026],total:0,page:1,pages:1});});
 it("denies anonymous, member and deputy-admin requests before reading any member cards",async()=>{
  for(const [user,status]of [[null,401],[{id:"m",role:"member"},403],[{id:"d",role:"member",isDeputyAdmin:true},403]]as const){mock.user.mockResolvedValue(user);expect((await members(new Request("https://example.test/api/year-word/members?year=2026"))).status).toBe(status);}
  expect(mock.members).not.toHaveBeenCalled();
 });
 it("validates pagination and limits searches, and never caches the pastor's response",async()=>{
  const admin={id:"a",displayName:"목사",role:"admin"};mock.user.mockResolvedValue(admin);
  for(const q of ["year=0","year=2026&page=0","year=2026&q="+"가".repeat(81)])expect((await members(new Request("https://example.test/api/year-word/members?"+q))).status).toBe(400);
  expect(mock.members).not.toHaveBeenCalled();
  const response=await members(new Request("https://example.test/api/year-word/members?year=2026&page=2&q=%20김은혜%20"));
  expect(response.status).toBe(200);expect(response.headers.get("cache-control")).toBe("private, no-store");expect(mock.members).toHaveBeenCalledWith(admin,2026,2,"김은혜");
 });
 it("keeps ordinary listing scoped to the signed-in owner",async()=>{
  mock.user.mockResolvedValue({id:"owner",displayName:"김은혜",role:"member"});mock.own.mockResolvedValue({year:2026,cards:[],themes:[],history:[]});
  const response=await list(new Request("https://example.test/api/year-word?year=2026&owner=other"));
  expect(mock.own).toHaveBeenCalledWith("owner",2026);expect(await response.json()).toMatchObject({selfName:"김은혜",admin:false});expect(mock.members).not.toHaveBeenCalled();
 });
});
