import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {rootCertificates} from 'node:tls';
import {Client} from 'pg';
export async function upgradeSamji(client){
 await client.query('begin');
 try{
  await client.query("set local lock_timeout='5s'");await client.query("set local statement_timeout='20s'");await client.query('select pg_advisory_xact_lock(20261206,1)');
  const before=(await client.query('select count(*)::text as n from prayer_app.samji_documents')).rows[0].n;
  await client.query(readFileSync(new URL('../drizzle/20261206010000_samji_soft_delete.sql',import.meta.url),'utf8'));
  const columns=(await client.query("select data_type from information_schema.columns where table_schema='prayer_app' and table_name='samji_documents' and column_name='deleted_at'")).rows;
  if(columns[0]?.data_type!=='timestamp with time zone')throw Error('SAMJI_SCHEMA_NOT_READY');
  if((await client.query('select count(*)::text as n from prayer_app.samji_documents')).rows[0].n!==before)throw Error('SAMJI_ROWS_CHANGED');
  await client.query('commit');return {status:'ready'};
 }catch(e){await client.query('rollback').catch(()=>{});throw e;}
}
async function prepare(){
 if(process.env.VERCEL_ENV!=='production')return {status:'skipped'};
 const url=new URL(process.env.DATABASE_URL);for(const key of ['ssl','sslmode','sslcert','sslkey','sslrootcert','sslnegotiation'])url.searchParams.delete(key);
 const client=new Client({connectionString:url.toString(),ssl:{rejectUnauthorized:true,ca:[...rootCertificates,readFileSync(new URL('./certs/supabase-prod-ca-2021.crt',import.meta.url),'utf8')]},connectionTimeoutMillis:10000,query_timeout:25000});
 try{await client.connect();return await upgradeSamji(client);}finally{await client.end().catch(()=>{});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)prepare().then(result=>{
 if(result.status!=='skipped')writeFileSync(new URL('../public/samji-release.json',import.meta.url),JSON.stringify({schemaReady:true,ocr:true,commit:process.env.VERCEL_GIT_COMMIT_SHA??null}));
 console.log('SAMJI_SCHEMA',JSON.stringify(result));
}).catch(()=>{console.error('SAMJI_SCHEMA_FAILED');process.exitCode=1;});
