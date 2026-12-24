type Wrap=(text:string,width:number,measure:(text:string)=>number)=>string[];

function boundaryCost(left:string,right:string):number {
 const last=left.split(" ").at(-1)??"",first=right.split(" ")[0]??"";
 if(/^(?:것|것을|것이|것은|수|줄|바|때|분|자를|자가|이|가|을|를|의)(?:[,.!?]|$)/u.test(first))return 30;
 if(/(?:의|하신|주신|하시는|주시는|모든|어떤|같은|다른|나의|너의)$|^(?:내|네)$/u.test(last))return 24;
 const sentence=/[.!?。]$/u.test(last),clause=/(?:하라|하리라|하노라|하느니라|이니라|지니라|노라|이다|이라)$/u.test(last);
 const nextClause=/^(?:나도|나는|내가|너는|너희는|그러므로|그러나|오직|또한|이는)$/u.test(first);
 return sentence?-7:clause&&nextClause?-6:clause?-3:0;
}

/** Prefer complete clauses and balanced lines; preserve explicit paragraph boundaries. */
export function wrapScriptureCard(text:string,width:number,measure:(text:string)=>number,fallback:Wrap):string[]{
 const result:string[]=[];
 const normalized=text.replace(/\r\n?/g,"\n");
 const proverb=!normalized.includes("\n")?normalized.trim().match(/^(너는\s+범사에)\s+(그를\s+인정하라[,.!?]?)\s+(그리하면\s+네\s+길을)\s+(지도하시리라[.!?]?)$/u):null;
 const paragraphs=proverb?proverb.slice(1):normalized.split("\n");
 for(const paragraph of paragraphs){
  if(!paragraph.trim()){result.push("");continue;}
  const tokens=paragraph.trim().split(/[^\S\n]+/u);
  if(tokens.some(token=>measure(token)>width)){result.push(...fallback(paragraph,width,measure));continue;}
  const costs=new Array<number>(tokens.length+1).fill(Infinity),ends=new Array<number>(tokens.length).fill(0);
  costs[tokens.length]=0;
  for(let i=tokens.length-1;i>=0;i--){
   let line="";
   for(let j=i;j<tokens.length;j++){
    line+=(line?" ":"")+tokens[j];const used=measure(line);if(used>width)break;
    const last=j===tokens.length-1;
    const orphan=last&&i>0&&used<width*.35?18:0;
    const score=12+10*((width-used)/width)**2+orphan+(last?0:boundaryCost(line,tokens[j+1]))+costs[j+1];
    if(score<costs[i]){costs[i]=score;ends[i]=j+1;}
   }
  }
  if(!Number.isFinite(costs[0])){result.push(...fallback(paragraph,width,measure));continue;}
  for(let i=0;i<tokens.length;){const end=ends[i];result.push(tokens.slice(i,end).join(" "));i=end;}
 }
 return result;
}