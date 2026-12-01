import {describe,it,expect,vi} from "vitest";
import {Client} from "pg";
import {prepareProductionHighlightColors,upgradeHighlightColors} from "../../scripts/prepare-highlight-colors.mjs";
const state=[{conname:"scripture_highlights_color_check",convalidated:true,marker:null},{conname:"bible_reading_highlights_color_check",convalidated:true,marker:null}];
it("skips previews, refuses missing constraints and does not repeat a completed upgrade",async()=>{
 expect(await prepareProductionHighlightColors({VERCEL_ENV:"preview"})).toEqual({status:"skipped"});
 const missing=vi.fn<(sql:string)=>Promise<{rows:Record<string,unknown>[]}>>().mockResolvedValue({rows:[]});
 await expect(upgradeHighlightColors({query:missing})).rejects.toThrow("HIGHLIGHT_COLOR_SCHEMA_UNEXPECTED_STATE");expect(missing.mock.calls.at(-1)?.[0]).toBe("rollback");
 const ready=vi.fn(async(sql:string)=>({rows:sql.includes("pg_constraint")?state.map(row=>({...row,marker:"samduk45:highlight-five-colors:20261202"})):[]}));
 expect(await upgradeHighlightColors({query:ready})).toEqual({status:"already-ready"});
 expect(ready.mock.calls.some(([sql])=>sql.includes("alter table"))).toBe(false);
});
describe.skipIf(process.env.E2E_DATABASE_READY!=="1")("isolated CI five-color upgrade",()=>{
 it("preserves existing colors, expands both storage paths, and keeps row security",async()=>{
  const url=new URL(process.env.DATABASE_URL!);if(process.env.CI!=="true"||!["localhost","127.0.0.1"].includes(url.hostname)||url.pathname!=="/prayer_e2e")throw Error("DISPOSABLE_CI_DATABASE_REQUIRED");
  const client=new Client({connectionString:url.toString(),ssl:{rejectUnauthorized:false}});await client.connect();const user="00000000-0000-4000-8000-000000000201";
  try{
   await client.query("alter table prayer_app.scripture_highlights drop constraint scripture_highlights_color_check;alter table prayer_app.scripture_highlights add constraint scripture_highlights_color_check check(color in('yellow','green','pink'));alter table prayer_app.bible_reading_highlights drop constraint bible_reading_highlights_color_check;alter table prayer_app.bible_reading_highlights add constraint bible_reading_highlights_color_check check(color in('yellow','green','pink'));");
   for(const [i,color]of ["yellow","green","pink"].entries()){
    await client.query("insert into prayer_app.scripture_highlights(user_id,book,chapter,verse,color) values($1,1,1,$2,$3)",[user,i+1,color]);
    await client.query("insert into prayer_app.bible_reading_highlights(user_id,reading_date,book,chapter,verse,color) values($1,'2026-01-26',1,1,$2,$3)",[user,i+1,color]);
   }
   const snapshot=async()=>({personal:(await client.query("select * from prayer_app.scripture_highlights where user_id=$1 order by book,chapter,verse",[user])).rows,reading:(await client.query("select * from prayer_app.bible_reading_highlights where user_id=$1 order by reading_date,book,chapter,verse",[user])).rows});
   const before=await snapshot();expect(await upgradeHighlightColors(client)).toEqual({status:"upgraded"});expect(await snapshot()).toEqual(before);
   for(const [i,color]of ["blue","purple"].entries()){
    await client.query("insert into prayer_app.scripture_highlights(user_id,book,chapter,verse,color) values($1,1,1,$2,$3)",[user,i+4,color]);
    await client.query("insert into prayer_app.bible_reading_highlights(user_id,reading_date,book,chapter,verse,color) values($1,'2026-01-26',1,1,$2,$3)",[user,i+4,color]);
   }
   expect(await upgradeHighlightColors(client)).toEqual({status:"already-ready"});
   await expect(client.query("insert into prayer_app.scripture_highlights(user_id,book,chapter,verse,color) values($1,1,1,6,'red')",[user])).rejects.toMatchObject({code:"23514"});
   const security=(await client.query("select relrowsecurity from pg_class where oid in ('prayer_app.scripture_highlights'::regclass,'prayer_app.bible_reading_highlights'::regclass)")).rows;expect(security.every(r=>r.relrowsecurity)).toBe(true);
  }finally{
   await client.query("delete from prayer_app.scripture_highlights where user_id=$1 and book=1 and chapter=1 and verse between 1 and 6",[user]);
   await client.query("delete from prayer_app.bible_reading_highlights where user_id=$1 and reading_date='2026-01-26' and book=1 and chapter=1 and verse between 1 and 6",[user]);await client.end();
  }
 });
});
