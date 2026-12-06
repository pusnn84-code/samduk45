declare module '*samji-pdf-layout.mjs' {
 export type TextItem={str:string;transform:number[];width:number};
 export type Box=[number,number,number,number];
 export const SAMJI_REGIONS:[string,Box][];
 export function regionText(content:{items:TextItem[]},viewport:{width:number;height:number},box:Box):string;
 export function usableRegionText(text:string):boolean;
}
