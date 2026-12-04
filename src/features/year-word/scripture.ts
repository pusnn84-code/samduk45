import {readFile} from "node:fs/promises";
import path from "node:path";
import {scriptureVerseText} from "../../content/scripture-segments";
import {parseWordReference} from "./reference";
import {DomainError} from "../../lib/http";
type Row=[number,number,string];
const cached=new Map<number,Promise<Row[][]>>();
export async function wordPassage(query:string) {
 const ref=parseWordReference(query);if(!ref)throw new DomainError("INVALID_REFERENCE",400);
 let loading=cached.get(ref.book);
 if(!loading){loading=readFile(path.join(process.cwd(),"data","scripture-library","bible",ref.book+".json"),"utf8").then(value=>JSON.parse(value) as Row[][]);cached.set(ref.book,loading);void loading.catch(()=>cached.delete(ref.book));}
 const chapters=await loading,rows=chapters[ref.chapter-1]?.filter(([a,b,source])=>a<=ref.last&&b>=ref.first&&scriptureVerseText(source));
 if(!rows?.length)throw new DomainError("PASSAGE_NOT_FOUND",404);
 const word=rows.map(([, ,source])=>scriptureVerseText(source)).join("\n");
 if(word.length>5000)throw new DomainError("PASSAGE_TOO_LONG",400);
 const first=rows[0][0],last=rows[rows.length-1][1];
 return {word,reference:`${ref.name} ${ref.chapter}:${first}${last===first?"":"-"+last}`,key:ref.key};
}
