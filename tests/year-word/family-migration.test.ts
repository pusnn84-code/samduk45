import {describe,it,expect,vi} from "vitest";
import {createHash,randomUUID} from "node:crypto";
import {Client} from "pg";
import {upgradeYearWordFamily,prepareProductionYearWordFamily} from "../../scripts/prepare-year-word-family.mjs";
describe("year word family upgrade",()=>{
 it("never changes a database for a preview build",async()=>{
  await expect(prepareProductionYearWordFamily({VERCEL_ENV:"preview",DATABASE_URL:"invalid"})).resolves.toEqual({status:"skipped"});
  await expect(prepareProductionYearWordFamily({VERCEL_ENV:"production"})).rejects.toThrow("DATABASE_REQUIRED");
 });
 it("rolls back when the original secured table is missing",async()=>{
  const query=vi.fn(async()=>({rows:[]}));
  await expect(upgradeYearWordFamily({query} as unknown as Client)).rejects.toThrow("UNEXPECTED_STATE");
  expect(query.mock.calls.at(-1)).toEqual(["rollback"]);
 });
});
describe.skipIf(process.env.E2E_DATABASE_READY!=="1")("disposable database migration regression",()=>{
 it("preserves existing words, photos, versions and privacy while adding photo-free family cards",async()=>{
  const url=new URL(process.env.DATABASE_URL!);
  if(process.env.CI!=="true"||!["localhost","127.0.0.1"].includes(url.hostname)||url.pathname!=="/prayer_e2e")throw Error("DISPOSABLE_CI_DATABASE_REQUIRED");
  const client=new Client({connectionString:url.toString(),ssl:{rejectUnauthorized:false}});
  await client.connect();const id=randomUUID(),manual=randomUUID(),owner="00000000-0000-4000-8000-000000000202";
  try{
   expect((await client.query("select count(*)::int as n from prayer_app.year_word_cards")).rows[0].n).toBe(0);
   await client.query("alter table prayer_app.year_word_cards drop constraint year_word_photo_pair,drop column relation,drop column person_name,alter column photo_data set not null,alter column photo_hash set not null");
   const photo=Buffer.from("saved private photo"),hash=createHash("sha256").update(photo).digest("hex");
   await client.query("insert into prayer_app.year_word_cards(id,owner_user_id,year,word_text,reference,version,photo_data,photo_hash) values($1,$2,2026,'기존에 줄인 말씀','요 15:4',7,$3,$4)",[id,owner,photo,hash]);
   const before=(await client.query("select * from prayer_app.year_word_cards where id=$1",[id])).rows[0];
   expect(await upgradeYearWordFamily(client)).toEqual({status:"upgraded"});
   const after=(await client.query("select * from prayer_app.year_word_cards where id=$1",[id])).rows[0];
   expect(after).toEqual({...before,relation:"self",person_name:""});
   await client.query("insert into prayer_app.year_word_cards(id,owner_user_id,year,word_text,reference,relation,person_name) values($1,$2,2026,'내 안에 거하라','요 15:4','wife','김은혜')",[manual,owner]);
   expect(await upgradeYearWordFamily(client)).toEqual({status:"already-ready"});
   expect((await client.query("select word_text,relation from prayer_app.year_word_cards where id=$1",[manual])).rows[0]).toEqual({word_text:"내 안에 거하라",relation:"wife"});
   await expect(client.query("update prayer_app.year_word_cards set photo_data=$2 where id=$1",[manual,photo])).rejects.toMatchObject({code:"23514"});
   expect((await client.query("select relrowsecurity from pg_class where oid='prayer_app.year_word_cards'::regclass")).rows[0].relrowsecurity).toBe(true);
  }finally{await client.query("delete from prayer_app.year_word_cards where id=any($1::uuid[])",[[id,manual]]);await client.end();}
 });
});
