import index from "../../data/scripture-library/supplemental-hymns.json";
export const supplementalHymns=index;
export type SupplementalHymn=(typeof supplementalHymns)[number];
export function findSupplementalHymn(id:string){return supplementalHymns.find(hymn=>hymn.id===id);}
export function findSupplementalHymns(query:string){
 const normalize=(value:string)=>value.normalize("NFKC").replace(/\s+/g,"");
 const term=normalize(query),number=/^(\d+)(?:번|장)?$/.exec(term);
 return supplementalHymns.filter(hymn=>number?hymn.number===Number(number[1]):normalize(hymn.title).includes(term));
}

