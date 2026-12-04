import {NextResponse} from "next/server";
import {getCurrentSessionUser} from "../../../../src/features/auth/http-session";
import {wordPassage} from "../../../../src/features/year-word/scripture";
import {DomainError} from "../../../../src/lib/http";
export const runtime="nodejs";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
export async function GET(request:Request){
 if(!await getCurrentSessionUser())return NextResponse.json({code:"UNAUTHORIZED"},{status:401,headers});
 try{return NextResponse.json(await wordPassage(new URL(request.url).searchParams.get("reference")??""),{headers});}
 catch(e){return NextResponse.json({code:e instanceof DomainError?e.code:"UNAVAILABLE"},{status:e instanceof DomainError?e.status:503,headers});}
}
