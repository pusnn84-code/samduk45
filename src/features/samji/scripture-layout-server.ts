import {readFile} from 'node:fs/promises';
import path from 'node:path';
import type {SamjiBlock} from './policy';
import {scriptureVerseText} from '../../content/scripture-segments';
import {formatSamjiScripture,samjiScriptureReference,samjiScriptureSource,type SamjiScriptureLayout} from './scripture-layout';
type Row=[number,number,string];
const books=new Map<number,Promise<Row[][]>>();
async function layout(text:string){
 const header=samjiScriptureReference(text);if(!header)return formatSamjiScripture(text);
 try{
  const canonical=(await Promise.all(header.refs.map(async ref=>{
   let loading=books.get(ref.book);if(!loading){loading=readFile(path.join(process.cwd(),'data','scripture-library','bible',ref.book+'.json'),'utf8').then(value=>JSON.parse(value) as Row[][]);books.set(ref.book,loading);void loading.catch(()=>books.delete(ref.book));}
   const chapters=await loading;
   return (chapters[ref.chapter-1]??[]).filter(([first,last])=>first<=ref.last&&last>=ref.first).map(([first,last,text])=>({first,last,chapter:ref.chapter,text:scriptureVerseText(text)})).filter(v=>v.text);
  }))).flat();
  return formatSamjiScripture(text,canonical);
 }catch{return formatSamjiScripture(text);}
}
export async function samjiScriptureLayouts(content:SamjiBlock[]):Promise<Record<string,SamjiScriptureLayout>>{
 return Object.fromEntries(await Promise.all(content.filter(b=>b.kind==='scripture'&&typeof b.text==='string').map(async b=>[b.id,await layout(samjiScriptureSource(b.text,b.heading))] as const)));
}
