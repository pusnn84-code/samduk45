import {PSALM_READING_PLAN} from "../../content/bible-reading-plan";

// Keep finished plans here when introducing the next plan; their stored entries
// remain the source of each plan's completion results.
export const PUBLIC_READING_CYCLES=[{title:"시편 통독",plan:PSALM_READING_PLAN}] as const;
export function publicReadingDate(date:string){
 return date<PUBLIC_READING_CYCLES[0].plan[0].date?PUBLIC_READING_CYCLES[0].plan[0].date:date;
}
