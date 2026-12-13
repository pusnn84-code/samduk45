import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {getCurrentSessionUser} from '../../../../../../src/features/auth/http-session';
export async function GET(){
 const user=await getCurrentSessionUser();
 if(!user)return Response.json({code:'UNAUTHORIZED'},{status:401});
 const file=await readFile(path.join(process.cwd(),'data/pastoral-calendar/2027-source.pdf'));
 return new Response(new Uint8Array(file),{headers:{'Content-Type':'application/pdf','Content-Disposition':'inline; filename="pastoral-calendar-2027.pdf"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
