import {NextResponse} from "next/server";
import {z} from "zod";
import {requireAdmin} from "../../../../../../src/features/admin/service";
import {getCurrentSessionUser} from "../../../../../../src/features/auth/http-session";
import {setNoticeCompletion} from "../../../../../../src/features/notices/service";
import {DomainError} from "../../../../../../src/lib/http";
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){
 try{
  requireAdmin(await getCurrentSessionUser());
  if((request.headers.get("origin")&&request.headers.get("origin")!==new URL(request.url).origin)||request.headers.get("sec-fetch-site")==="cross-site")throw new DomainError("FORBIDDEN",403);
  const body=await request.text();if(body.length>1000)throw new DomainError("INVALID_INPUT",400);
  const parsed=z.object({completedManually:z.boolean()}).strict().safeParse(JSON.parse(body));
  if(!parsed.success)throw new DomainError("INVALID_INPUT",400);
  return NextResponse.json({notice:await setNoticeCompletion((await params).id,parsed.data.completedManually)});
 }catch(error){if(error instanceof DomainError)return NextResponse.json({code:error.code},{status:error.status});if(error instanceof SyntaxError)return NextResponse.json({code:"INVALID_INPUT"},{status:400});throw error;}
}
