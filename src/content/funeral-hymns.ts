import index from "../../data/scripture-library/funeral-hymns.json";
export const funeralHymns=index;
export type FuneralHymn=(typeof funeralHymns)[number];
export function findFuneralHymn(id:string){return funeralHymns.find(hymn=>hymn.id===id);}
export function findFuneralHymns(query:string){
 const normalize=(value:string)=>value.normalize("NFKC").replace(/\s+/g,"");
 const term=normalize(query),number=/^(?:통)?(\d+)장?$/.exec(term);
 return funeralHymns.filter(hymn=>number?(term.startsWith("통")?normalize(hymn.label)===`통${number[1]}장`:hymn.number===Number(number[1])||normalize(hymn.label)===`통${number[1]}장`):normalize(hymn.title).includes(term));
}
