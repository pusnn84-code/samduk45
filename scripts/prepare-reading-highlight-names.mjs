import {readFileSync,writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {rootCertificates} from "node:tls";
import {Client} from "pg";
const marker="samduk45:reading-highlight-names:20261201";
export async function upgradeReadingHighlightNames(client){
 await client.query("begin");
 try{
  await client.query("set local lock_timeout='5s'");await client.query("set local statement_timeout='20s'");await client.query("select pg_advisory_xact_lock(20261201,2)");
  const {rows}=await client.query("select obj_description(oid,'pg_class') as marker,relrowsecurity from pg_class where oid=to_regclass('prayer_app.bible_reading_highlights')");
  if(rows.length){if(rows[0].marker!==marker||!rows[0].relrowsecurity)throw Error("READING_HIGHLIGHT_SCHEMA_UNEXPECTED_STATE");await client.query("commit");return {status:"already-ready"};}
  await client.query(readFileSync(new URL("../drizzle/20261201020000_reading_highlight_names.sql",import.meta.url),"utf8"));
  await client.query("commit");return {status:"upgraded"};
 }catch(error){await client.query("rollback").catch(()=>{});throw error;}
}
export async function prepareProductionReadingHighlightNames(env=process.env){
 if(env.VERCEL_ENV!=="production")return {status:"skipped"};
 if(!env.DATABASE_URL)throw Error("READING_HIGHLIGHT_SCHEMA_DATABASE_REQUIRED");
 const url=new URL(env.DATABASE_URL);for(const key of ["ssl","sslmode","sslcert","sslkey","sslrootcert","sslnegotiation"])url.searchParams.delete(key);
 const client=new Client({connectionString:url.toString(),ssl:{rejectUnauthorized:true,ca:[...rootCertificates,readFileSync(new URL("./certs/supabase-prod-ca-2021.crt",import.meta.url),"utf8")]},connectionTimeoutMillis:10000,query_timeout:25000,statement_timeout:20000});
 try{await client.connect();return await upgradeReadingHighlightNames(client);}finally{await client.end().catch(()=>{});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 prepareProductionReadingHighlightNames().then(result=>{
  if(result.status!=="skipped")writeFileSync(new URL("../public/reading-highlight-release.json",import.meta.url),JSON.stringify({schemaReady:true,commit:process.env.VERCEL_GIT_COMMIT_SHA??null}));
  console.log("READING_HIGHLIGHT_SCHEMA",JSON.stringify(result));
 }).catch(()=>{console.error("READING_HIGHLIGHT_SCHEMA_FAILED");process.exitCode=1;});
}
