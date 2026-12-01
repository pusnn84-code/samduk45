import {beforeEach,it,expect,vi} from "vitest";
const m=vi.hoisted(()=>({session:vi.fn(),set:vi.fn()}));
vi.mock("../../src/features/auth/http-session",()=>({getCurrentSessionUser:m.session}));
vi.mock("../../src/features/notices/service",()=>({setNoticeCompletion:m.set}));
import {PATCH} from "../../app/api/admin/notices/[id]/completion/route";
const id="11111111-1111-4111-8111-111111111111",context={params:Promise.resolve({id})};
const request=(body:unknown={completedManually:true},origin="https://app.test")=>new Request("https://app.test/api/admin/notices/"+id+"/completion",{method:"PATCH",headers:{origin,"content-type":"application/json"},body:JSON.stringify(body)});
beforeEach(()=>{vi.resetAllMocks();m.session.mockResolvedValue({role:"admin",id:"pastor"});});
it("restricts forced completion to the full administrator and same-origin requests",async()=>{
 for(const user of [null,{role:"member",id:"member"},{role:"member",id:"deputy",canPublishNotices:true}]){m.session.mockResolvedValue(user);expect((await PATCH(request(),context)).status).toBe(403);}
 m.session.mockResolvedValue({role:"admin",id:"pastor"});expect((await PATCH(request(undefined,"https://evil.test"),context)).status).toBe(403);expect(m.set).not.toHaveBeenCalled();
});
it("changes only the manual flag on the requested notice and validates the flag",async()=>{
 m.set.mockResolvedValue({id,completedManually:true});expect((await PATCH(request(),context)).status).toBe(200);expect(m.set).toHaveBeenCalledExactlyOnceWith(id,true);
 for(const body of [{completedManually:"true"},{completedManually:true,title:"tampered"},{}])expect((await PATCH(request(body),context)).status).toBe(400);
});
