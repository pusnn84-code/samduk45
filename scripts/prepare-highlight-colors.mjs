import {readFileSync,writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {rootCertificates} from "node:tls";
import {Client} from "pg";
const marker="samduk45:highlight-five-colors:20261202";
const stateSql=`select c.conname,c.convalidated,obj_description(c.oid,'pg_constraint') as marker from pg_constraint c where
 (c.conrelid='prayer_app.scripture_highlights'::regclass and c.conname='scripture_highlights_color_check') or
 (c.conrelid='prayer_app.bible_reading_highlights'::regclass and c.conname='bible_reading_highlights_color_check')`;
const countSql="select (select count(*)::text from prayer_app.scripture_highlights) as personal,(select count(*)::text from prayer_app.bible_reading_highlights) as reading";
export async function upgradeHighlightColors(client){
 await client.query("begin isolation level repeatable read");
 try{
  await client.query("set local lock_timeout='5s'");await client.query("set local statement_timeout='20s'");await client.query("select pg_advisory_xact_lock(20261202,5)");
  const state=(await client.query(stateSql)).rows;
  if(state.length!==2||state.some(row=>!row.convalidated))throw Error("HIGHLIGHT_COLOR_SCHEMA_UNEXPECTED_STATE");
  if(state.every(row=>row.marker===marker)){await client.query("commit");return {status:"already-ready"};}
  const before=(await client.query(countSql)).rows[0];
  await client.query(readFileSync(new URL("../drizzle/20261202010000_highlight_five_colors.sql",import.meta.url),"utf8"));
  if(JSON.stringify((await client.query(countSql)).rows[0])!==JSON.stringify(before))throw Error("HIGHLIGHT_COLOR_ROWS_CHANGED");
  if((await client.query(stateSql)).rows.some(row=>row.marker!==marker||!row.convalidated))throw Error("HIGHLIGHT_COLOR_SCHEMA_NOT_READY");
  await client.query("commit");return {status:"upgraded"};
 }catch(error){await client.query("rollback").catch(()=>{});throw error;}
}
export async function prepareProductionHighlightColors(env=process.env){
 if(env.VERCEL_ENV!=="production")return {status:"skipped"};
 if(!env.DATABASE_URL)throw Error("HIGHLIGHT_COLOR_SCHEMA_DATABASE_REQUIRED");
 const url=new URL(env.DATABASE_URL);for(const key of ["ssl","sslmode","sslcert","sslkey","sslrootcert","sslnegotiation"])url.searchParams.delete(key);
 const client=new Client({connectionString:url.toString(),ssl:{rejectUnauthorized:true,ca:[...rootCertificates,readFileSync(new URL("./certs/supabase-prod-ca-2021.crt",import.meta.url),"utf8")]},connectionTimeoutMillis:10000,query_timeout:25000,statement_timeout:20000});
 try{await client.connect();return await upgradeHighlightColors(client);}finally{await client.end().catch(()=>{});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 prepareProductionHighlightColors().then(result=>{
  if(result.status!=="skipped")writeFileSync(new URL("../public/highlight-colors-release.json",import.meta.url),JSON.stringify({schemaReady:true,colors:5,commit:process.env.VERCEL_GIT_COMMIT_SHA??null}));
  console.log("HIGHLIGHT_COLOR_SCHEMA",JSON.stringify(result));
 }).catch(()=>{console.error("HIGHLIGHT_COLOR_SCHEMA_FAILED");process.exitCode=1;});
}
