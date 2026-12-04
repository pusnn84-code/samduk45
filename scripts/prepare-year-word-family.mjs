import {readFileSync,writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {rootCertificates} from "node:tls";
import {Client} from "pg";
const marker="samduk45:year-word-family:20261204";
export async function upgradeYearWordFamily(client){
 await client.query("begin");
 try{
  await client.query("set local lock_timeout='5s'");await client.query("set local statement_timeout='20s'");await client.query("select pg_advisory_xact_lock(20261204,2)");
  const table=await client.query("select obj_description(oid,'pg_class') as marker,relrowsecurity from pg_class where oid=to_regclass('prayer_app.year_word_cards')");
  if(table.rows.length!==1||table.rows[0].marker!=="samduk45:year-word:20261204"||!table.rows[0].relrowsecurity)throw Error("YEAR_WORD_FAMILY_UNEXPECTED_STATE");
  const existing=await client.query("select a.attname,a.attnotnull,col_description(a.attrelid,a.attnum) as marker from pg_attribute a where a.attrelid='prayer_app.year_word_cards'::regclass and not a.attisdropped and a.attname in ('relation','person_name','photo_data','photo_hash')");
  const relation=existing.rows.find(r=>r.attname==="relation");
  if(relation){
   const pair=await client.query("select convalidated from pg_constraint where conrelid='prayer_app.year_word_cards'::regclass and conname='year_word_photo_pair'");
   if(existing.rows.length!==4||relation.marker!==marker||!relation.attnotnull||existing.rows.find(r=>r.attname==="person_name")?.attnotnull!==true||existing.rows.filter(r=>r.attname.startsWith("photo_")).some(r=>r.attnotnull)||pair.rows.length!==1||!pair.rows[0].convalidated)throw Error("YEAR_WORD_FAMILY_UNEXPECTED_STATE");
   await client.query("commit");return {status:"already-ready"};
  }
  if(existing.rows.length!==2||existing.rows.some(r=>!r.attnotnull))throw Error("YEAR_WORD_FAMILY_UNEXPECTED_STATE");
  await client.query(readFileSync(new URL("../drizzle/20261204020000_year_word_family.sql",import.meta.url),"utf8"));
  await client.query("commit");return {status:"upgraded"};
 }catch(e){await client.query("rollback").catch(()=>{});throw e;}
}
export async function prepareProductionYearWordFamily(env=process.env){
 if(env.VERCEL_ENV!=="production")return {status:"skipped"};
 if(!env.DATABASE_URL)throw Error("YEAR_WORD_FAMILY_DATABASE_REQUIRED");
 const url=new URL(env.DATABASE_URL);for(const key of ["ssl","sslmode","sslcert","sslkey","sslrootcert","sslnegotiation"])url.searchParams.delete(key);
 const client=new Client({connectionString:url.toString(),ssl:{rejectUnauthorized:true,ca:[...rootCertificates,readFileSync(new URL("./certs/supabase-prod-ca-2021.crt",import.meta.url),"utf8")]},connectionTimeoutMillis:10000,query_timeout:25000,statement_timeout:20000});
 try{await client.connect();return await upgradeYearWordFamily(client);}finally{await client.end().catch(()=>{});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 prepareProductionYearWordFamily().then(result=>{
  if(result.status!=="skipped")writeFileSync(new URL("../public/year-word-family-release.json",import.meta.url),JSON.stringify({schemaReady:true,manualCards:true,commit:process.env.VERCEL_GIT_COMMIT_SHA??null}));
  console.log("YEAR_WORD_FAMILY_SCHEMA",JSON.stringify(result));
 }).catch(()=>{console.error("YEAR_WORD_FAMILY_SCHEMA_FAILED");process.exitCode=1;});
}
