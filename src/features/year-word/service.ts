import sharp from "sharp";
import {createHash} from "node:crypto";
import {getDb,rows,sql} from "../pastoral/db";
import {DomainError} from "../../lib/http";
import {CardInput,ThemeInput,defaultYear,type Card,type Theme,type MemberWord} from "./policy";
import type {SessionUser} from "../auth/session";
import type {z} from "zod";
const columns=sql`id,year,word_text as word,reference,version,relation,person_name as "personName"`;
export async function listWords(owner:string,requested?:number) {
 const themes=await rows<Theme>(getDb(),sql`select year,theme,english,word_text as word,reference,version from prayer_app.year_word_settings order by year desc`);
 const year=requested??defaultYear(themes.map(t=>t.year));
 const cards=await rows<Card>(getDb(),sql`select ${columns} from prayer_app.year_word_cards where owner_user_id=${owner}::uuid and year=${year} order by created_at,id`);
 const history=await rows<{year:number;count:number}>(getDb(),sql`select year,count(*)::int as count from prayer_app.year_word_cards where owner_user_id=${owner}::uuid group by year order by year desc`);
 return {year,themes,cards,history};
}
export async function listMemberWords(viewer:SessionUser,year:number,page:number,search:string){
 if(viewer.role!=="admin")throw new DomainError("FORBIDDEN",403);
 const filter=sql`c.year=${year} and (${search}='' or strpos(u.display_name,${search})>0 or strpos(c.person_name,${search})>0)`;
 const [count]=await rows<{total:number}>(getDb(),sql`select count(*)::int as total from prayer_app.year_word_cards c join prayer_app.users u on u.id=c.owner_user_id where ${filter}`);
 const pages=Math.max(1,Math.ceil(count.total/24)),current=Math.min(page,pages);
 const cards=await rows<MemberWord>(getDb(),sql`select c.id,c.year,c.word_text as word,c.reference,c.version,c.relation,c.person_name as "personName",u.display_name as "ownerName",u.id as "ownerId",s.name as "samName" from prayer_app.year_word_cards c join prayer_app.users u on u.id=c.owner_user_id left join prayer_app.sams s on s.id=u.sam_id where ${filter} order by u.display_name,u.id,c.created_at,c.id limit 24 offset ${(current-1)*24}`);
 const years=await rows<{year:number}>(getDb(),sql`select distinct year from prayer_app.year_word_cards order by year desc`);
 return {year,cards,years:years.map(y=>y.year),total:count.total,page:current,pages};
}
export async function normalizePhoto(bytes:Uint8Array) {
 if(!bytes.length||bytes.length>3500000)throw new DomainError("INVALID_PHOTO",400);
 try{
  const image=sharp(bytes,{limitInputPixels:40000000,animated:false});
  const meta=await image.metadata();
  if(!["jpeg","png","webp","heif","avif"].includes(meta.format??"")||(meta.pages??1)>1)throw Error();
  const output=await image.rotate().resize({width:1800,height:1800,fit:"inside",withoutEnlargement:true}).webp({quality:82}).toBuffer();
  if(output.length>1500000)throw Error();return output;
 }catch{throw new DomainError("INVALID_PHOTO",400);}
}
export async function saveWord(owner:string,input:z.infer<typeof CardInput>,photo:Uint8Array|null) {
 const data=photo?await normalizePhoto(photo):null;
 return getDb().transaction(async tx=>{
  await tx.execute(sql`select id from prayer_app.users where id=${owner}::uuid for update`);
  const [current]=await rows<Card&{owner:string;hash:string}>(tx,sql`select ${columns},owner_user_id as owner,photo_hash as hash from prayer_app.year_word_cards where id=${input.id}::uuid for update`);
  const hash=data?createHash("sha256").update(data).digest("hex"):null;
  if(current){
   if(current.owner!==owner)throw new DomainError("NOT_FOUND",404);
   if(current.year!==input.year)throw new DomainError("INVALID_INPUT",400);
   if(current.word===input.word&&current.reference===input.reference&&current.relation===input.relation&&current.personName===input.personName&&(!hash||current.hash===hash))return {id:current.id};
   if(current.version!==input.version)throw new DomainError("CONFLICT",409);
   await tx.execute(sql`update prayer_app.year_word_cards set word_text=${input.word},reference=${input.reference},relation=${input.relation},person_name=${input.personName},version=version+1,updated_at=now(),photo_data=coalesce(${data?sql`decode(${data.toString("base64")},'base64')`:sql`null::bytea`},photo_data),photo_hash=coalesce(${hash},photo_hash) where id=${input.id}::uuid and owner_user_id=${owner}::uuid`);
  }else{
   if(input.version!==0)throw new DomainError("NOT_FOUND",404);
   const [limit]=await rows<{count:number;recent:number}>(tx,sql`select count(*)::int as count,count(*) filter(where created_at>now()-interval '1 minute')::int as recent from prayer_app.year_word_cards where owner_user_id=${owner}::uuid`);
   if(limit.recent>=6)throw new DomainError("TOO_MANY_REQUESTS",429);
   if(limit.count>=500)throw new DomainError("LIMIT_REACHED",409);
   const [theme]=await rows<{year:number}>(tx,sql`select year from prayer_app.year_word_settings where year=${input.year}`);
   if(!theme)throw new DomainError("YEAR_NOT_READY",409);
   await tx.execute(sql`insert into prayer_app.year_word_cards(id,owner_user_id,year,word_text,reference,relation,person_name,photo_data,photo_hash) values(${input.id}::uuid,${owner}::uuid,${input.year},${input.word},${input.reference},${input.relation},${input.personName},${data?sql`decode(${data.toString("base64")},'base64')`:sql`null::bytea`},${hash})`);
  }
  return {id:input.id};
 });
}
export async function wordPhoto(owner:string,id:string) {
 const [card]=await rows<{data:Buffer}>(getDb(),sql`select photo_data as data from prayer_app.year_word_cards where id=${id}::uuid and owner_user_id=${owner}::uuid and photo_data is not null`);
 if(!card)throw new DomainError("NOT_FOUND",404);return card.data;
}
export async function deleteWord(owner:string,id:string,version:number) {
 const result=await rows<{id:string}>(getDb(),sql`delete from prayer_app.year_word_cards where id=${id}::uuid and owner_user_id=${owner}::uuid and version=${version} returning id`);
 if(!result.length)throw new DomainError("CONFLICT",409);
}
export async function saveTheme(input:z.infer<typeof ThemeInput>) {
 const result=input.version===0?await rows<{year:number}>(getDb(),sql`insert into prayer_app.year_word_settings(year,theme,english,word_text,reference) values(${input.year},${input.theme},${input.english},${input.word},${input.reference}) on conflict(year) do nothing returning year`):
 await rows<{year:number}>(getDb(),sql`update prayer_app.year_word_settings set theme=${input.theme},english=${input.english},word_text=${input.word},reference=${input.reference},version=version+1,updated_at=now() where year=${input.year} and version=${input.version} returning year`);
 if(!result.length)throw new DomainError("CONFLICT",409);return result[0];
}
