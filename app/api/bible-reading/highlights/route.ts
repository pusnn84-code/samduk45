import {NextResponse} from "next/server";
import {getCurrentSessionUser} from "../../../../src/features/auth/http-session";
import {getReadingHighlights,saveReadingHighlights} from "../../../../src/features/bible-reading/highlights";
import {HighlightInput} from "../../../../src/features/scripture/highlights";
import {checkOrigin,readLimited,ReportError} from "../../../../src/features/pastoral/policy";
import {DomainError} from "../../../../src/lib/http";
const headers={"Cache-Control":"private, no-store"};
function failure(error:unknown){return error instanceof DomainError||error instanceof ReportError?NextResponse.json({code:error.code},{status:error.status,headers}):NextResponse.json({code:"HIGHLIGHT_UNAVAILABLE"},{status:503,headers});}
export async function GET(request:Request){
 const user=await getCurrentSessionUser();if(!user)return NextResponse.json({code:"UNAUTHORIZED"},{status:401,headers});
 try{return NextResponse.json(await getReadingHighlights(user.id,new URL(request.url).searchParams.get("date")??""),{headers});}catch(error){return failure(error);}
}
export async function PUT(request:Request){
 const user=await getCurrentSessionUser();if(!user)return NextResponse.json({code:"UNAUTHORIZED"},{status:401,headers});
 try{
  checkOrigin(request);if(!request.headers.get("content-type")?.startsWith("application/json"))throw new DomainError("INVALID_INPUT",415);
  let raw:unknown;try{raw=JSON.parse(new TextDecoder().decode(await readLimited(request,50000)));}catch(error){if(error instanceof ReportError)throw error;throw new DomainError("INVALID_INPUT",400);}
  const input=HighlightInput.safeParse(raw);if(!input.success)throw new DomainError("INVALID_INPUT",400);
  const date=new URL(request.url).searchParams.get("date")??"";await saveReadingHighlights(user.id,date,input.data);
  return NextResponse.json(await getReadingHighlights(user.id,date),{headers});
 }catch(error){return failure(error);}
}
