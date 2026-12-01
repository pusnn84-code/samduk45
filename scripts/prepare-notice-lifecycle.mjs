import {readFileSync,writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {rootCertificates} from "node:tls";
import {Client} from "pg";
const stateSql="select column_name,data_type,is_nullable,column_default from information_schema.columns where table_schema='prayer_app' and table_name='notices' and column_name in ('deadline','completed_manually')";
const ready=rows=>rows.length===2&&rows.some(r=>r.column_name==="deadline"&&r.data_type==="date"&&r.is_nullable==="YES")&&rows.some(r=>r.column_name==="completed_manually"&&r.data_type==="boolean"&&r.is_nullable==="NO"&&r.column_default==="false");
export async function upgradeNoticeLifecycle(client){
 await client.query("begin");
 try{
  await client.query("set local lock_timeout='5s'");await client.query("set local statement_timeout='20s'");await client.query("select pg_advisory_xact_lock(20261201,1)");
  const before=(await client.query(stateSql)).rows;
  if(ready(before)){await client.query("commit");return {status:"already-ready"};}
  if(before.some(r=>(r.column_name==="deadline"&&r.data_type!=="date")||(r.column_name==="completed_manually"&&(r.data_type!=="boolean"||r.is_nullable!=="NO"||r.column_default!=="false"))))throw Error("NOTICE_SCHEMA_UNEXPECTED_STATE");
  const counts=(await client.query("select count(*)::text as count from prayer_app.notices")).rows[0].count;
  await client.query(readFileSync(new URL("../drizzle/20261201010000_notice_lifecycle.sql",import.meta.url),"utf8"));
  if(!ready((await client.query(stateSql)).rows))throw Error("NOTICE_SCHEMA_NOT_READY");
  if((await client.query("select count(*)::text as count from prayer_app.notices")).rows[0].count!==counts)throw Error("NOTICE_ROWS_CHANGED");
  await client.query("commit");return {status:"upgraded"};
 }catch(error){await client.query("rollback").catch(()=>{});throw error;}
}
export async function prepareProductionNoticeLifecycle(env=process.env){
 if(env.VERCEL_ENV!=="production")return {status:"skipped"};
 if(!env.DATABASE_URL)throw Error("NOTICE_SCHEMA_DATABASE_REQUIRED");
 const url=new URL(env.DATABASE_URL);for(const key of ["ssl","sslmode","sslcert","sslkey","sslrootcert","sslnegotiation"])url.searchParams.delete(key);
 const client=new Client({connectionString:url.toString(),ssl:{rejectUnauthorized:true,ca:[...rootCertificates,readFileSync(new URL("./certs/supabase-prod-ca-2021.crt",import.meta.url),"utf8")]},connectionTimeoutMillis:10000,query_timeout:25000,statement_timeout:20000});
 try{await client.connect();return await upgradeNoticeLifecycle(client);}finally{await client.end().catch(()=>{});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 prepareProductionNoticeLifecycle().then(result=>{
  if(result.status!=="skipped")writeFileSync(new URL("../public/notice-lifecycle-release.json",import.meta.url),JSON.stringify({schemaReady:true,commit:process.env.VERCEL_GIT_COMMIT_SHA??null}));
  console.log("NOTICE_LIFECYCLE_SCHEMA",JSON.stringify(result));
 }).catch(()=>{console.error("NOTICE_LIFECYCLE_SCHEMA_FAILED");process.exitCode=1;});
}
