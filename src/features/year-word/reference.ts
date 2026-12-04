import books from "../../../data/scripture-library/books.json";
export type VerseReference={book:number;name:string;chapter:number;first:number;last:number;key:string};
/** Exact book/abbreviation matching prevents John being confused with John's letters. */
export function parseWordReference(input:string):VerseReference|null {
 if(input.length>100)return null;
 const value=input.normalize("NFKC").replace(/\s+/gu,"").replace(/[：]/g,":").replace(/[–—〜～]/g,"-");
 const match=/^([가-힣]+)([1-9][0-9]{0,2})(?::|장|편)([1-9][0-9]{0,2})절?(?:[-~]([1-9][0-9]{0,2})절?)?$/.exec(value);
 if(!match)return null;
 const book=books.find(b=>b.name===match[1]||b.short===match[1]);
 const chapter=Number(match[2]),first=Number(match[3]),last=Number(match[4]??match[3]);
 if(!book||!book.chapters[chapter-1]||first>last||last>book.chapters[chapter-1]||last-first>=50)return null;
 return {book:book.id,name:book.name,chapter,first,last,key:`${book.id}:${chapter}:${first}-${last}`};
}
