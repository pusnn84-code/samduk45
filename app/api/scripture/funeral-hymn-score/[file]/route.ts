import {readFile} from "node:fs/promises";
import path from "node:path";
import {getCurrentSessionUser} from "../../../../../src/features/auth/http-session";
import {findFuneralHymn} from "../../../../../src/content/funeral-hymns";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
export async function GET(_request:Request,{params}:{params:Promise<{file:string}>}){
 if(!(await getCurrentSessionUser()))return new Response(null,{status:401,headers});
 const {file}=await params,match=/^(\d{3})-[12]$/.exec(file);
 if(!match||!findFuneralHymn(match[1])?.files.includes(file))return new Response(null,{status:404,headers});
 try{const bytes=await readFile(path.join(process.cwd(),"data","scripture-library","funeral-hymns",file+".webp"));return new Response(new Uint8Array(bytes),{headers:{...headers,"Content-Type":"image/webp"}});}
 catch(error){if((error as NodeJS.ErrnoException).code!=="ENOENT")throw error;return new Response(null,{status:404,headers});}
}
