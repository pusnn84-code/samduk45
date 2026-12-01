import {z} from "zod";
import {getBibleReadingDay} from "../../content/bible-reading-plan";
import {getBibleReadingChapters} from "../../content/bible-reading-links";
import {getHighlights,HighlightInput} from "../scripture/highlights";
import {getDb,rows,sql} from "../pastoral/db";
import {DomainError} from "../../lib/http";
export function readingHighlightReferences(date:string){
 const day=getBibleReadingDay(date);if(!day)throw new DomainError("INVALID_READING_DATE",400);
 const references=getBibleReadingChapters(day.passage);if(!references.length)throw new DomainError("INVALID_READING_DATE",400);
 return references;
}
export function validateReadingHighlights(date:string,input:z.infer<typeof HighlightInput>){
 const references=readingHighlightReferences(date);
 if(input.verses.some(verse=>!references.some(ref=>ref.book===verse.book&&ref.chapter===verse.chapter)))throw new DomainError("INVALID_INPUT",400);
}
export async function getReadingHighlights(userId:string,date:string){
 const refs=readingHighlightReferences(date);
 const [highlights,sharedHighlights]=await Promise.all([
  getHighlights(userId,refs),
  rows<{book:number;chapter:number;verse:number;names:string[];color:string}>(getDb(),sql`select h.book,h.chapter,h.verse,array_agg(u.display_name order by u.display_name,u.id) as names,(array_agg(h.color order by h.updated_at desc,h.user_id))[1] as color
   from prayer_app.bible_reading_highlights h join prayer_app.users u on u.id=h.user_id and u.is_active
   where h.reading_date=${date}::date group by h.book,h.chapter,h.verse order by h.book,h.chapter,h.verse`)
 ]);
 return {highlights,sharedHighlights};
}
export async function saveReadingHighlights(userId:string,date:string,input:z.infer<typeof HighlightInput>){
 validateReadingHighlights(date,input);
 const verses=[...new Map(input.verses.map(v=>[`${v.book}:${v.chapter}:${v.verse}`,v])).values()];
 await getDb().transaction(async tx=>{
  const matches=verses.map(v=>sql`(book=${v.book} and chapter=${v.chapter} and verse=${v.verse})`);
  if(input.color===null){
   await tx.execute(sql`delete from prayer_app.bible_reading_highlights where user_id=${userId}::uuid and reading_date=${date}::date and (${sql.join(matches,sql` or `)})`);
   await tx.execute(sql`delete from prayer_app.scripture_highlights where user_id=${userId}::uuid and (${sql.join(matches,sql` or `)})`);
  }else{
   const shared=verses.map(v=>sql`(${userId}::uuid,${date}::date,${v.book},${v.chapter},${v.verse},${input.color})`);
   await tx.execute(sql`insert into prayer_app.bible_reading_highlights(user_id,reading_date,book,chapter,verse,color) values ${sql.join(shared,sql`, `)} on conflict(user_id,reading_date,book,chapter,verse) do update set color=excluded.color,updated_at=now()`);
   const own=verses.map(v=>sql`(${userId}::uuid,${v.book},${v.chapter},${v.verse},${input.color})`);
   await tx.execute(sql`insert into prayer_app.scripture_highlights(user_id,book,chapter,verse,color) values ${sql.join(own,sql`, `)} on conflict(user_id,book,chapter,verse) do update set color=excluded.color,updated_at=now()`);
  }
 });
}
