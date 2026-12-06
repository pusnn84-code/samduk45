import {z} from 'zod';
import {getDb,rows,sql,type Executor} from './db';
import {getReport} from './reports';
import {ReportError,type Actor} from './policy';
export const CommentInput=z.object({id:z.uuid(),body:z.string().trim().min(1).max(10000)}).strict();
export const CommentRead=z.object({upto:z.number().int().min(1).max(2147483647)}).strict();
export type PastoralComment={id:string;seq:number;isPastor:boolean;body:string;createdAt:string;readAt:string|null};
async function access(actor:Actor,id:string){const report=await getReport(actor,id);if(!report.submittedAt||report.form?.entryKind!=='member')throw new ReportError('FORBIDDEN',403);return report;}
async function lockAccess(tx:Executor,actor:Actor,id:string){
 const [report]=await rows<{owner:string|null;submitted:boolean;kind:string}>(tx,sql`select author_user_id as owner,submitted_at is not null as submitted,form->>'entryKind' as kind from prayer_app.pastoral_reports where id=${id}::uuid for update`);
 if(!report)throw new ReportError('REPORT_NOT_FOUND',404);
 if(!report.submitted||report.kind!=='member'||(actor.role!=='admin'&&report.owner!==actor.id))throw new ReportError('FORBIDDEN',403);
}
export async function listReportComments(actor:Actor,id:string,before?:number){
 await access(actor,id);
 const items=await rows<PastoralComment>(getDb(),sql`select id,seq,author_is_pastor as "isPastor",body,to_char(created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "createdAt",to_char(read_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "readAt" from prayer_app.pastoral_comments where report_id=${id}::uuid and ${before?sql`seq<${before}`:sql`true`} order by seq desc limit 51`);
 const [state]=await rows<{unread:number;latestPastorSeq:number|null;readThrough:number|null}>(getDb(),sql`select count(*) filter(where author_is_pastor and read_at is null)::int as unread,max(seq) filter(where author_is_pastor) as "latestPastorSeq",max(seq) filter(where author_is_pastor and read_at is not null) as "readThrough" from prayer_app.pastoral_comments where report_id=${id}::uuid`);
 return {items:items.slice(0,50).reverse(),hasMore:items.length>50,...state};
}
export async function addReportComment(actor:Actor,id:string,input:z.infer<typeof CommentInput>){
 await access(actor,id);
 return getDb().transaction(async tx=>{
  await tx.execute(sql`select id from prayer_app.users where id=${actor.id}::uuid for update`);await lockAccess(tx,actor,id);
  const [existing]=await rows<{reportId:string;authorId:string|null;body:string}>(tx,sql`select report_id as "reportId",author_user_id as "authorId",body from prayer_app.pastoral_comments where id=${input.id}::uuid`);
  if(existing){if(existing.reportId!==id||existing.authorId!==actor.id||existing.body!==input.body)throw new ReportError('ID_CONFLICT',409);return {id:input.id};}
  const [quota]=await rows<{n:number}>(tx,sql`select count(*)::int as n from prayer_app.pastoral_comments where author_user_id=${actor.id}::uuid and created_at>now()-interval '1 minute'`);
  if(quota.n>=10)throw new ReportError('COMMENT_RATE_LIMIT',429);
  await tx.execute(sql`insert into prayer_app.pastoral_comments(id,report_id,author_user_id,author_is_pastor,body) values(${input.id}::uuid,${id}::uuid,${actor.id}::uuid,${actor.role==='admin'},${input.body})`);
  return {id:input.id};
 });
}
export async function readReportComments(actor:Actor,id:string,upto:number){
 await access(actor,id);if(actor.role==='admin')throw new ReportError('FORBIDDEN',403);
 return getDb().transaction(async tx=>{await lockAccess(tx,actor,id);
  await tx.execute(sql`update prayer_app.pastoral_comments set read_at=now() where report_id=${id}::uuid and author_is_pastor and read_at is null and seq<=${upto}`);
  return {ok:true};
 });
}
