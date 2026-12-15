import {NextResponse} from "next/server";
import {and,eq} from "drizzle-orm";
import {z} from "zod";
import {getCurrentSessionUser} from "../../../../../src/features/auth/http-session";
import {getDb} from "../../../../../src/db/client";
import {ministrySchedules} from "../../../../../src/db/schema";
import {MinistryInput} from "../../../../../src/features/visits/shared-calendar";
import {checkOrigin,readReportJson,ReportError} from "../../../../../src/features/pastoral/policy";
import {scheduleCalendarExport} from "../../../../../src/features/google-calendar/export-wakeup";
const headers={"Cache-Control":"private, no-store"};
type Context={params:Promise<{id:string}>};
export async function GET(_request:Request,context:Context){
 const user=await getCurrentSessionUser();
 if(!user||user.role!=="admin")return NextResponse.json({code:"FORBIDDEN"},{status:403,headers});
 const {id}=await context.params;if(!z.uuid().safeParse(id).success)return NextResponse.json({code:"INVALID_INPUT"},{status:400,headers});
 const [row]=await getDb().select({id:ministrySchedules.id,title:ministrySchedules.title,startDate:ministrySchedules.startDate,eventEndDate:ministrySchedules.eventEndDate,endDate:ministrySchedules.endDate,time:ministrySchedules.time,allDay:ministrySchedules.allDay,location:ministrySchedules.location,repeat:ministrySchedules.repeat,status:ministrySchedules.status})
  .from(ministrySchedules).where(and(eq(ministrySchedules.id,id),eq(ministrySchedules.isActive,true)));
 if(!row)return NextResponse.json({code:"NOT_FOUND"},{status:404,headers});
 return NextResponse.json({schedule:row},{headers});
}
export async function PATCH(request:Request,context:Context){
 const user=await getCurrentSessionUser();
 if(!user||user.role!=="admin")return NextResponse.json({code:"FORBIDDEN"},{status:403,headers});
 try{
  checkOrigin(request);const {id}=await context.params;
  if(!z.uuid().safeParse(id).success)return NextResponse.json({code:"INVALID_INPUT"},{status:400,headers});
  const parsed=MinistryInput.safeParse(await readReportJson(request));
  if(!parsed.success)return NextResponse.json({code:"INVALID_INPUT"},{status:400,headers});
  const input=parsed.data;
  const [row]=await getDb().update(ministrySchedules).set({...input,time:input.allDay?"":input.time,eventEndDate:input.eventEndDate??input.startDate,endDate:input.repeat==="none"?null:input.endDate})
   .where(and(eq(ministrySchedules.id,id),eq(ministrySchedules.isActive,true))).returning({id:ministrySchedules.id});
  if(!row)return NextResponse.json({code:"NOT_FOUND"},{status:404,headers});
  scheduleCalendarExport();return NextResponse.json(row,{headers});
 }catch(error){if(error instanceof ReportError)return NextResponse.json({code:error.code},{status:error.status,headers});throw error;}
}
