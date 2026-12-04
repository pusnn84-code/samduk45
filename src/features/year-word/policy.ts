import {z} from "zod";
export const Year=z.number().int().min(2000).max(2100);
const text=(max:number)=>z.string().trim().min(1).max(max).refine(v=>!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(v));
export const CardInput=z.object({id:z.uuid(),year:Year,word:text(5000),reference:text(100),version:z.number().int().min(0).max(2147483646)}).strict();
export const ThemeInput=z.object({year:Year,theme:text(100),english:z.string().trim().max(100),word:text(3000),reference:text(100),version:z.number().int().min(0).max(2147483646)}).strict();
export type Theme={year:number;theme:string;english:string;word:string;reference:string;version:number};
export type Card={id:string;year:number;word:string;reference:string;version:number};
export type YearWordData={year:number;themes:Theme[];cards:Card[];history:{year:number;count:number}[];admin:boolean};
export function defaultYear(years:number[],now=new Date()) {
 const current=Number(new Intl.DateTimeFormat("en",{year:"numeric",timeZone:"Asia/Seoul"}).format(now));
 return years.includes(current)?current:[...years].filter(y=>y<=current).sort((a,b)=>b-a)[0]??current;
}
