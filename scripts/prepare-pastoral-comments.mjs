import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {rootCertificates} from 'node:tls';
import {Client} from 'pg';
export async function upgradePastoralComments(client){
 await client.query('begin');
 try{
  await client.query("set local lock_timeout='5s'");await client.query("set local statement_timeout='20s'");await client.query('select pg_advisory_xact_lock(20261206,3)');
  await client.query('lock table prayer_app.pastoral_reports in share mode');
 const before=(await client.query('select count(*)::text as n from prayer_app.pastoral_reports')).rows[0].n;
  await client.query(readFileSync(new URL('../drizzle/20261206030000_pastoral_comments.sql',import.meta.url),'utf8'));
  await client.query('select id,seq,report_id,author_user_id,author_is_pastor,body,created_at,read_at from prayer_app.pastoral_comments limit 0');
  if((await client.query('select count(*)::text as n from prayer_app.pastoral_reports')).rows[0].n!==before)throw Error('PASTORAL_COMMENTS_ROWS_CHANGED');
  await client.query('commit');return {status:'ready'};
 }catch(e){await client.query('rollback').catch(()=>{});throw e;}
}
async function prepare(){
 if(process.env.VERCEL_ENV!=='production')return {status:'skipped'};
 const url=new URL(process.env.DATABASE_URL);for(const key of ['ssl','sslmode','sslcert','sslkey','sslrootcert','sslnegotiation'])url.searchParams.delete(key);
 const client=new Client({connectionString:url.toString(),ssl:{rejectUnauthorized:true,ca:[...rootCertificates,readFileSync(new URL('./certs/supabase-prod-ca-2021.crt',import.meta.url),'utf8')]},connectionTimeoutMillis:10000,query_timeout:25000});
 try{await client.connect();return await upgradePastoralComments(client);}finally{await client.end().catch(()=>{});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)prepare().then(result=>{
 if(result.status!=='skipped')writeFileSync(new URL('../public/pastoral-comments-release.json',import.meta.url),JSON.stringify({schemaReady:true,comments:true,commit:process.env.VERCEL_GIT_COMMIT_SHA??null}));
 console.log('PASTORAL_COMMENTS_SCHEMA',JSON.stringify(result));
}).catch(()=>{console.error('PASTORAL_COMMENTS_SCHEMA_FAILED');process.exitCode=1;});
