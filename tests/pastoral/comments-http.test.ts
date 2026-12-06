import {beforeEach,it,expect,vi} from 'vitest';
const m=vi.hoisted(()=>({actor:vi.fn(),list:vi.fn(),add:vi.fn(),read:vi.fn()}));
vi.mock('../../src/features/auth/http-session',()=>({getCurrentSessionUser:vi.fn()}));
vi.mock('../../src/features/pastoral/http',async()=>{const actual=await vi.importActual<typeof import('../../src/features/pastoral/http')>('../../src/features/pastoral/http');return {...actual,sessionActor:m.actor};});
vi.mock('../../src/features/pastoral/comments',async()=>{const {z}=await import('zod');return {CommentInput:z.object({id:z.uuid(),body:z.string().trim().min(1).max(10000)}).strict(),CommentRead:z.object({upto:z.number().int().min(1).max(2147483647)}).strict(),listReportComments:m.list,addReportComment:m.add,readReportComments:m.read};});
import {list,create,read} from '../../src/features/pastoral/comments-http';
import {ReportError} from '../../src/features/pastoral/policy';
const id='00000000-0000-4000-8000-000000000123',context={params:Promise.resolve({id})};
const request=(body:unknown,origin='https://app.test')=>new Request('https://app.test/api/pastoral/reports/'+id+'/comments',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
beforeEach(()=>{vi.clearAllMocks();m.actor.mockResolvedValue({id:'pastor',role:'admin'});m.list.mockResolvedValue({items:[],unread:0,latestPastorSeq:null,hasMore:false});m.add.mockResolvedValue({id});m.read.mockResolvedValue({ok:true});});
it('keeps every comment read and mutation behind full session authentication',async()=>{m.actor.mockRejectedValue(new ReportError('UNAUTHORIZED',401));for(const handler of [list,create,read])expect((await handler(request({}),context)).status).toBe(401);expect(m.list).not.toHaveBeenCalled();expect(m.add).not.toHaveBeenCalled();expect(m.read).not.toHaveBeenCalled();});
it('rejects cross-site mutations, spoofed identities, blank messages and invalid receipt boundaries',async()=>{
 expect((await create(request({id,body:'내용'},'https://evil.test'),context)).status).toBe(403);expect((await read(request({upto:1},'https://evil.test'),context)).status).toBe(403);
 for(const body of [{id,body:' '},{id,body:'x'.repeat(10001)},{id,body:'내용',authorIsPastor:true},{id,body:'내용',ownerUserId:id}])expect((await create(request(body),context)).status).toBe(400);
 for(const body of [{upto:0},{upto:2147483648},{upto:1,ownerUserId:id}])expect((await read(request(body),context)).status).toBe(400);
 expect(m.add).not.toHaveBeenCalled();expect(m.read).not.toHaveBeenCalled();
});
it('uses private no-store responses and never acknowledges on GET',async()=>{const response=await list(new Request('https://app.test/api/pastoral/reports/'+id+'/comments'),context);expect(response.status).toBe(200);expect(response.headers.get('cache-control')).toContain('no-store');expect(m.read).not.toHaveBeenCalled();const created=await create(request({id,body:'  함께 기도합니다.  '}),context);expect(created.status).toBe(201);expect(m.add).toHaveBeenCalledWith({id:'pastor',role:'admin'},id,{id,body:'함께 기도합니다.'});});
