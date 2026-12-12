declare module '*samji-score-image.mjs' {
 export const SAMJI_SCORE_IMAGE_LIMIT:number;
 export type ScoreCanvas={width:number;height:number;toDataURL:(type:string,quality?:number)=>string;getContext:(type:string)=>{fillStyle:string;fillRect:(...values:number[])=>void;drawImage:(...values:unknown[])=>void}|null};
 export function encodeSamjiScore(canvas:ScoreCanvas,options?:{limit?:number;createCanvas?:()=>ScoreCanvas}):string|undefined;
}
declare module '*samji-noisy-pdf.mjs' {
 export function noisySamjiPdf():Buffer;
}
