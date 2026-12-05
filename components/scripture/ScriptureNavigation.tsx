import Link from "next/link";
import {ReadingCompleteButton} from "./ReadingCompleteButton";
import type {ScriptureNeighbors} from "../../src/content/scripture-navigation";
export function ScriptureNavigation({neighbors,label,unit="장",readingDate}:{neighbors:ScriptureNeighbors;label:string;unit?:"장"|"편";readingDate?:string}){
 function destination(direction:"previous"|"next",action:string,arrow:string){
  const item=neighbors[direction],text=action+" "+(item?(item.label.endsWith("편")?"편":"장"):unit);
  return item?<Link key={direction} href={item.href} aria-label={text+" · "+item.label} className={"scripture-page-link is-"+direction}><span>{direction==="previous"&&<span aria-hidden="true">{arrow} </span>}{text}{direction==="next"&&<span aria-hidden="true"> {arrow}</span>}</span><small>{item.label}</small></Link>:<button key={direction} type="button" className="scripture-page-link" disabled>{text}</button>;
 }
 return <nav className={"scripture-page-navigation"+(readingDate?" has-confirm":"")} aria-label={label}>
  {destination("previous","이전","‹")}
  {readingDate&&<ReadingCompleteButton key={readingDate} date={readingDate}/>}
  {destination("next","다음","›")}
 </nav>;
}
