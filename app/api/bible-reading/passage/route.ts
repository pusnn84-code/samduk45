import {NextResponse} from "next/server";
import {getCurrentSessionUser} from "../../../../src/features/auth/http-session";
import {getReadingPassage} from "../../../../src/features/bible-reading/passage";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
export async function GET(request:Request){
 if(!await getCurrentSessionUser())return NextResponse.json({code:"UNAUTHORIZED"},{status:401,headers});
 const date=new URL(request.url).searchParams.get("date")??"";
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return NextResponse.json({code:"INVALID_READING_DATE"},{status:400,headers});
 const passage=await getReadingPassage(date);
 return passage?NextResponse.json(passage,{headers}):NextResponse.json({code:"READING_NOT_FOUND"},{status:404,headers});
}
