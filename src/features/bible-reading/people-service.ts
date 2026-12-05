import {BIBLE_READING_PLAN,getBibleReadingDay,readingCycle} from "../../content/bible-reading-plan";
import {getDb,rows,sql} from "../pastoral/db";
import {DomainError} from "../../lib/http";
import type {ReadingParticipant,ReadingPeopleState} from "./types";

export async function getReadingPeople(userId:string,date:string):Promise<ReadingPeopleState>{
 if(!getBibleReadingDay(date))throw new DomainError("INVALID_READING_DATE",400);
 const cycle=readingCycle(date),db=getDb();
 const allDates=sql.join(BIBLE_READING_PLAN.map(day=>sql`${day.date}::date`),sql`, `);
 const dates=sql.join(cycle.map(day=>sql`${day.date}::date`),sql`, `);
 const [participants,own]=await Promise.all([
  rows<ReadingParticipant>(db,sql`select e.user_id as id,u.display_name as name,coalesce(nullif(btrim(r.sam_label),''),s.name) as "samName",count(*) filter(where e.reading_date in (${dates}))::int as "completedDays"
   from prayer_app.bible_reading_entries e join prayer_app.users u on u.id=e.user_id and u.is_active
   join prayer_app.member_roster r on r.id=u.roster_id and r.is_active left join prayer_app.sams s on s.id=u.sam_id
   where e.completed and e.reading_date in (${allDates}) group by e.user_id,u.display_name,r.sam_label,s.name
   order by "completedDays" desc,u.display_name,e.user_id`),
  rows<{date:string}>(db,sql`select reading_date::text as date from prayer_app.bible_reading_entries where user_id=${userId}::uuid and completed and reading_date in (${allDates}) order by reading_date`),
 ]);
 return {cycleStart:cycle[0].date,totalDays:cycle.length,participants,ownCompletedDates:own.map(row=>row.date)};
}
