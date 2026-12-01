import {describe,it,expect,vi} from "vitest";
import {Client} from "pg";
import {randomUUID} from "node:crypto";
import {prepareProductionNoticeLifecycle,upgradeNoticeLifecycle} from "../../scripts/prepare-notice-lifecycle.mjs";
const ready=[{column_name:"deadline",data_type:"date",is_nullable:"YES",column_default:null},{column_name:"completed_manually",data_type:"boolean",is_nullable:"NO",column_default:"false"}];
it("skips local/preview preparation and rejects an incompatible schema without DDL",async()=>{
 expect(await prepareProductionNoticeLifecycle({VERCEL_ENV:"preview"})).toEqual({status:"skipped"});
 const query=vi.fn(async(sql:string)=>({rows:sql.includes("information_schema")?[{...ready[0],data_type:"text"}]:[]}));
 await expect(upgradeNoticeLifecycle({query})).rejects.toThrow("NOTICE_SCHEMA_UNEXPECTED_STATE");
 expect(query.mock.calls.at(-1)?.[0]).toBe("rollback");
 expect(query.mock.calls.some(([sql])=>sql.includes("ALTER TABLE"))).toBe(false);
});
it("avoids repeated DDL when columns are ready",async()=>{
 const query=vi.fn(async(sql:string)=>({rows:sql.includes("information_schema")?ready:[]}));
 expect(await upgradeNoticeLifecycle({query})).toEqual({status:"already-ready"});
 expect(query.mock.calls.some(([sql])=>sql.includes("ALTER TABLE"))).toBe(false);
});
describe.skipIf(process.env.E2E_DATABASE_READY!=="1")("isolated CI notice upgrade",()=>{
 it("adds optional lifecycle columns without changing existing notices and is repeatable",async()=>{
  const url=new URL(process.env.DATABASE_URL!);if(process.env.CI!=="true"||!["127.0.0.1","localhost"].includes(url.hostname)||url.pathname!=="/prayer_e2e")throw Error("DISPOSABLE_CI_DATABASE_REQUIRED");
  const client=new Client({connectionString:url.toString(),ssl:{rejectUnauthorized:false}});await client.connect();const id=randomUUID();
  try{
   await client.query("insert into prayer_app.notices(id,title,body,status,author_user_id) values($1,'saved title','saved content','published','00000000-0000-4000-8000-000000000201')",[id]);
   await client.query("alter table prayer_app.notices drop column deadline, drop column completed_manually");
   expect(await upgradeNoticeLifecycle(client)).toEqual({status:"upgraded"});
   const row=(await client.query("select title,body,status,deadline,completed_manually from prayer_app.notices where id=$1",[id])).rows[0];
   expect(row).toEqual({title:"saved title",body:"saved content",status:"published",deadline:null,completed_manually:false});
   expect(await upgradeNoticeLifecycle(client)).toEqual({status:"already-ready"});
  }finally{await client.query("delete from prayer_app.notices where id=$1",[id]);await client.end();}
 });
});
