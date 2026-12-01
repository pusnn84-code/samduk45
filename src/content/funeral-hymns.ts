import index from "../../data/scripture-library/funeral-hymns.json";
export const funeralHymns=index;
export type FuneralHymn=(typeof funeralHymns)[number];
export function findFuneralHymn(id:string){return funeralHymns.find(hymn=>hymn.id===id);}
export function findFuneralHymns(query:string){
 const normalize=(value:string)=>value.normalize("NFKC").replace(/\s+/g,"");
 const term=normalize(query),number=/^(\d+)(?:번|장)?$/.exec(term);
 return funeralHymns.filter(hymn=>number?hymn.number===Number(number[1]):normalize(hymn.title).includes(term));
}
