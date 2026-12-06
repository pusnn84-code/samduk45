import {z} from 'zod';
import {sessionActor,sameOrigin,boundedJson,json,errorResponse} from './http';
import {CommentInput,CommentRead,addReportComment,listReportComments,readReportComments} from './comments';
import {ReportError} from './policy';
type Context={params:Promise<{id:string}>};
async function reportId(context:Context){const id=(await context.params).id;if(!z.uuid().safeParse(id).success)throw new ReportError('INVALID_INPUT',400);return id;}
export async function list(request:Request,context:Context){try{
 const actor=await sessionActor(),id=await reportId(context),raw=new URL(request.url).searchParams.get('before');
 const before=z.coerce.number().int().min(1).max(2147483647).optional().safeParse(raw??undefined);if(!before.success)throw new ReportError('INVALID_INPUT',400);
 return json(await listReportComments(actor,id,before.data));
 }catch(e){return errorResponse(e);}}
export async function create(request:Request,context:Context){try{
 const actor=await sessionActor();sameOrigin(request);if(!request.headers.get('content-type')?.startsWith('application/json'))throw new ReportError('INVALID_CONTENT_TYPE',415);
 const input=CommentInput.safeParse(await boundedJson(request));if(!input.success)throw new ReportError('INVALID_INPUT',400);
 return json(await addReportComment(actor,await reportId(context),input.data),201);
 }catch(e){return errorResponse(e);}}
export async function read(request:Request,context:Context){try{
 const actor=await sessionActor();sameOrigin(request);if(!request.headers.get('content-type')?.startsWith('application/json'))throw new ReportError('INVALID_CONTENT_TYPE',415);
 const input=CommentRead.safeParse(await boundedJson(request));if(!input.success)throw new ReportError('INVALID_INPUT',400);
 return json(await readReportComments(actor,await reportId(context),input.data.upto));
 }catch(e){return errorResponse(e);}}
