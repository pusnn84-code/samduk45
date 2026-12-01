import {describe,it,expect,vi} from "vitest";
import {Client} from "pg";
import {prepareProductionReadingHighlightNames,upgradeReadingHighlightNames} from "../../scripts/prepare-reading-highlight-names.mjs";
it("skips preview builds and refuses unrecognized existing tables",async()=>{
 expect(await prepareProductionReadingHighlightNames({VERCEL_ENV:"preview"})).toEqual({status:"skipped"});
 const query=vi.fn(async(sql:string)=>({rows:sql.includes("pg_class")?[{marker:null,relrowsecurity:false}]:[]}));
 await expect(upgradeReadingHighlightNames({query})).rejects.toThrow("READING_HIGHLIGHT_SCHEMA_UNEXPECTED_STATE");
 expect(query.mock.calls.at(-1)?.[0]).toBe("rollback");
});
it("does not repeat DDL when the secured table is ready",async()=>{
 const query=vi.fn(async(sql:string)=>({rows:sql.includes("pg_class")?[{marker:"samduk45:reading-highlight-names:20261201",relrowsecurity:true}]:[]}));
 expect(await upgradeReadingHighlightNames({query})).toEqual({status:"already-ready"});
 expect(query.mock.calls.some(([sql])=>sql.includes("create table"))).toBe(false);
});
describe.skipIf(process.env.E2E_DATABASE_READY!=="1")("isolated CI reading highlight upgrade",()=>{
 it("creates a separate secured table while preserving existing personal highlights",async()=>{
  const url=new URL(process.env.DATABASE_URL!);if(process.env.CI!=="true"||!["localhost","127.0.0.1"].includes(url.hostname)||url.pathname!=="/prayer_e2e")throw Error("DISPOSABLE_CI_DATABASE_REQUIRED");
  const client=new Client({connectionString:url.toString(),ssl:{rejectUnauthorized:false}});await client.connect();
  try{
   const before=(await client.query("select * from prayer_app.scripture_highlights order by user_id,book,chapter,verse")).rows;
   await client.query("drop table prayer_app.bible_reading_highlights");
   expect(await upgradeReadingHighlightNames(client)).toEqual({status:"upgraded"});
   expect((await client.query("select count(*)::int count from prayer_app.bible_reading_highlights")).rows[0].count).toBe(0);
   expect((await client.query("select * from prayer_app.scripture_highlights order by user_id,book,chapter,verse")).rows).toEqual(before);
   expect(await upgradeReadingHighlightNames(client)).toEqual({status:"already-ready"});
   const state=(await client.query("select relrowsecurity from pg_class where oid='prayer_app.bible_reading_highlights'::regclass")).rows[0];expect(state.relrowsecurity).toBe(true);
  }finally{await client.end();}
 });
});
