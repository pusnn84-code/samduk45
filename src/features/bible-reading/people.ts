import type {ReadingParticipant,ReadingParticipantGroup} from "./types";

// Group by exact completed days, never by a rounded percentage.
export function groupReadingPeople(people:ReadingParticipant[],totalDays:number,search=""):ReadingParticipantGroup[]{
 const groups=new Map<number,ReadingParticipant[]>(),query=search.trim().toLocaleLowerCase("ko");
 for(const person of people){
  if(query&&!person.name.toLocaleLowerCase("ko").includes(query)&&!person.samName?.toLocaleLowerCase("ko").includes(query))continue;
  const list=groups.get(person.completedDays)??[];list.push(person);groups.set(person.completedDays,list);
 }
 return [...groups].sort(([a],[b])=>b-a).map(([completedDays,members])=>({completedDays,percent:totalDays>0?Math.round(completedDays/totalDays*1000)/10:0,
  people:members.sort((a,b)=>(a.samName===null?1:0)-(b.samName===null?1:0)||(a.samName??"").localeCompare(b.samName??"","ko",{numeric:true})||a.name.localeCompare(b.name,"ko")||a.id.localeCompare(b.id))}));
}
