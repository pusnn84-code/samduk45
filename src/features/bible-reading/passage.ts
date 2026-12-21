import {readFile} from "node:fs/promises";
import path from "node:path";
import {getBibleReadingDay} from "../../content/bible-reading-plan";
import {getBibleReadingChapters} from "../../content/bible-reading-links";
import type {VerseRow} from "../../content/scripture-library";
import type {ReaderChapter} from "../../../components/scripture/BibleReader";

export type ReadingPassage={date:string;title:string;chapters:ReaderChapter[]};
export async function getReadingPassage(date:string):Promise<ReadingPassage|null>{
 const day=getBibleReadingDay(date);if(!day)return null;
 const references=getBibleReadingChapters(day.passage);if(!references.length)return null;
 const data=new Map(await Promise.all([...new Set(references.map(part=>part.book))].map(async book=>[
  book,JSON.parse(await readFile(path.join(process.cwd(),"data","scripture-library","bible",book+".json"),"utf8")) as VerseRow[][]
 ] as const)));
 return {date,title:day.passage,chapters:references.map(part=>({
  id:`reading-${part.book}-${part.chapter}`,title:part.label,abbreviation:part.abbreviation,chapter:part.chapter,verses:data.get(part.book)![part.chapter-1]
 }))};
}
