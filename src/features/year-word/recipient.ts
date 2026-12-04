import type {Card} from "./policy";
const labels:Record<Card["relation"],string>={self:"본인",wife:"아내",husband:"남편",son:"아들",daughter:"딸",parent:"부모님",sibling:"형제자매",family:"가족",friend:"지인",other:"기타"};
export function wordRecipient(card:Pick<Card,"relation"|"personName">):string {
 return card.personName.trim()||labels[card.relation]||"본인";
}
/** Existing stored relations remain intact unless the displayed recipient is changed. */
export function updateWordRecipient(card:Card,value:string):Card {
 const recipient=value.trim();
 if(recipient===wordRecipient(card))return card;
 return {...card,relation:recipient==="본인"?"self":"other",personName:recipient==="본인"?"":recipient};
}
