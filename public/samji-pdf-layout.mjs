export const SAMJI_REGIONS=[
 ['마음을 여는 시간',[.06,.11,.435,.105]],
 ['다함께 찬양',[.06,.278,.435,.045]],
 ['기도',[.06,.374,.435,.09]],
 ['성경봉독',[.06,.477,.435,.455]],
 ['말씀 속으로',[.54,.073,.43,.54]],
 ['말씀 나눔',[.54,.651,.43,.105]],
 ['함께 기도하기',[.54,.79,.43,.105]],
];

// PDF headings can be images even when the body has a complete text layer.
// Read the fixed regions independently; page-wide text length cannot identify sections.
export function regionText(content,viewport,box){
 const [left,top,width,height]=box,rows=[];
 for(const item of content.items){
  if(!('str'in item)||!item.str.trim())continue;
  const x=item.transform[4]/viewport.width,y=1-item.transform[5]/viewport.height;
  if(x<left||x>=left+width||y<top||y>=top+height)continue;
  let row=rows.find(r=>Math.abs(r.y-item.transform[5])<3);
  if(!row){row={y:item.transform[5],items:[]};rows.push(row);}row.items.push(item);
 }
 return rows.sort((a,b)=>b.y-a.y).map(row=>{
  let result='',end=0;
  for(const item of row.items.sort((a,b)=>a.transform[4]-b.transform[4])){
   if(result&&item.transform[4]-end>Math.max(1,Math.abs(item.transform[0])*.15))result+=' ';
   result+=item.str;end=item.transform[4]+item.width;
  }
  return result.trim();
 }).join('\n');
}

export function usableRegionText(text){
 return /[가-힣]{2}/u.test(text)&&!/[\uFFFD\uE000-\uF8FF]/u.test(text);
}
