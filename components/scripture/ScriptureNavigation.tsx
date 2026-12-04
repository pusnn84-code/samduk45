import Link from "next/link";
import type {ScriptureNeighbors} from "../../src/content/scripture-navigation";
export function ScriptureNavigation({neighbors,label,unit="장"}:{neighbors:ScriptureNeighbors;label:string;unit?:"장"|"편"}){
 return <nav className="scripture-page-navigation" aria-label={label}>{([["previous","이전","‹"],["next","다음","›"]] as const).map(([direction,action,arrow])=>{
  const item=neighbors[direction],text=action+" "+(item?(item.label.endsWith("편")?"편":"장"):unit);
  return item?<Link key={direction} href={item.href} aria-label={text+" · "+item.label} className={"scripture-page-link is-"+direction}><span>{direction==="previous"&&<span aria-hidden="true">{arrow} </span>}{text}{direction==="next"&&<span aria-hidden="true"> {arrow}</span>}</span><small>{item.label}</small></Link>:<button key={direction} type="button" className="scripture-page-link" disabled>{text}</button>;
 })}</nav>;
}
