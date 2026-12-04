import type {Card} from "../../src/features/year-word/policy";

// Match the actual verse first; use its reference for a stable fallback.
const subjects:readonly [RegExp,string][]=[
 [/포도|내 안에 거하|붙어 있/,"13"],[/양떼|목자|나의 목자|어린 양/,"27"],
 [/백합/,"06"],[/해바라기/,"08"],[/꽃|들풀/,"07"],[/씨앗|새싹|싹이/,"11"],
 [/밀|곡식|추수/,"10"],[/감람|올리브/,"14"],[/시냇가|나무/,"12"],
 [/무지개/,"05"],[/별|달과|달을/,"03"],[/새벽|아침|해가/,"02"],
 [/구름|하늘/,"01"],[/빛|어둠/,"04"],[/산|도움이 어디서/,"15"],[/길|인도/,"16"],
 [/쉴 만한|쉼|쉬게/,"19"],[/강|생수/,"17"],[/바다|파도/,"18"],
 [/기도|간구/,"20"],[/성경|말씀/,"21"],[/등불|등이/,"22"],[/촛불/,"23"],
 [/교회|성전/,"24"],[/십자가/,"25"],[/비둘기|평강|평안/,"26"],
 [/소망|닻/,"28"],[/배|풍랑/,"29"],[/사랑|품|손|거하/,"30"],
 ];
export function wordCardArt(card:Pick<Card,"word"|"reference">):string{
 const found=subjects.find(([pattern])=>pattern.test(card.word));
 if(found)return `/year-word-art/${found[1]}.webp`;
 let hash=0;for(const ch of card.reference)hash=(Math.imul(hash,31)+ch.codePointAt(0)!)>>>0;
 return `/year-word-art/${String(hash%30+1).padStart(2,"0")}.webp`;
}
