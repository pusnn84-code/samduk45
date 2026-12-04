import {NextResponse} from "next/server";
import {z} from "zod";
import {getCurrentSessionUser} from "../auth/http-session";
import {checkOrigin,readLimited,readReportJson,ReportError} from "../pastoral/policy";
import {DomainError} from "../../lib/http";
import {CardInput,ThemeInput,Year} from "./policy";
import {listWords,listMemberWords,saveWord,deleteWord,wordPhoto,saveTheme} from "./service";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"};
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers});
function failure(e:unknown){if(e instanceof DomainError||e instanceof ReportError)return json({code:e.code},e.status);return json({code:"UNAVAILABLE"},503);}
async function user(){const u=await getCurrentSessionUser();if(!u)throw new DomainError("UNAUTHORIZED",401);return u;}
export async function list(request:Request){try{const u=await user(),value=new URL(request.url).searchParams.get("year");const year=value===null?undefined:Year.parse(Number(value));return json({...await listWords(u.id,year),admin:u.role==="admin",selfName:u.displayName});}catch(e){if(e instanceof z.ZodError)return json({code:"INVALID_INPUT"},400);return failure(e);}}
export async function members(request:Request){try{
 const u=await user();if(u.role!=="admin")return json({code:"FORBIDDEN"},403);
 const params=new URL(request.url).searchParams;
 const year=Year.parse(Number(params.get("year"))),page=z.number().int().min(1).max(100000).parse(Number(params.get("page")??1)),search=z.string().trim().max(80).parse(params.get("q")??"");
 return json(await listMemberWords(u,year,page,search));
 }catch(e){if(e instanceof z.ZodError)return json({code:"INVALID_INPUT"},400);return failure(e);}}
export async function save(request:Request){try{
 const u=await user();checkOrigin(request);const type=request.headers.get("content-type")??"";
 if(!type.startsWith("multipart/form-data;"))return json({code:"INVALID_CONTENT_TYPE"},415);
 const bytes=await readLimited(request,3800000);let form:FormData;
 try{form=await new Response(new Uint8Array(bytes),{headers:{"content-type":type}}).formData();}catch{return json({code:"INVALID_INPUT"},400);}
 let body:unknown;try{body=JSON.parse(String(form.get("card")));}catch{return json({code:"INVALID_INPUT"},400);}
 const input=CardInput.safeParse(body);if(!input.success)return json({code:"INVALID_INPUT"},400);
 const file=form.get("photo");if(file!==null&&!(file instanceof File))return json({code:"INVALID_PHOTO"},400);
 return json(await saveWord(u.id,input.data,file instanceof File?new Uint8Array(await file.arrayBuffer()):null));
 }catch(e){return failure(e);}}
type Context={params:Promise<{id:string}>};
export async function photo(_r:Request,c:Context){try{const u=await user();const id=z.uuid().parse((await c.params).id);return new Response(new Uint8Array(await wordPhoto(u.id,id)),{headers:{...headers,"Content-Type":"image/webp"}});}catch(e){if(e instanceof z.ZodError)return json({code:"INVALID_INPUT"},400);return failure(e);}}
export async function remove(r:Request,c:Context){try{const u=await user();checkOrigin(r);const id=z.uuid().parse((await c.params).id),body=z.object({version:z.number().int().positive()}).strict().parse(await readReportJson(r));await deleteWord(u.id,id,body.version);return json({ok:true});}catch(e){if(e instanceof z.ZodError)return json({code:"INVALID_INPUT"},400);return failure(e);}}
export async function theme(r:Request){try{const u=await user();if(u.role!=="admin")return json({code:"FORBIDDEN"},403);checkOrigin(r);const input=ThemeInput.parse(await readReportJson(r));return json(await saveTheme(input));}catch(e){if(e instanceof z.ZodError)return json({code:"INVALID_INPUT"},400);return failure(e);}}
