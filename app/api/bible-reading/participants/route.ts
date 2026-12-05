import {NextResponse} from "next/server";
import {getCurrentSessionUser} from "../../../../src/features/auth/http-session";
import {getBibleReadingDay} from "../../../../src/content/bible-reading-plan";
import {getReadingPeople} from "../../../../src/features/bible-reading/people-service";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"};
export async function GET(request:Request){
 const user=await getCurrentSessionUser();if(!user)return NextResponse.json({code:"UNAUTHORIZED"},{status:401,headers});
 const date=new URL(request.url).searchParams.get("date");
 if(!date||!getBibleReadingDay(date))return NextResponse.json({code:"INVALID_READING_DATE"},{status:400,headers});
 try{return NextResponse.json(await getReadingPeople(user.id,date),{headers});}
 catch{return NextResponse.json({code:"UNAVAILABLE"},{status:503,headers});}
}
