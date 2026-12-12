import {deflateSync} from 'node:zlib';

// Synthetic only: a noisy score tests the image budget without publishing a user's PDF.
export function noisySamjiPdf(){
 const cover=[['2026. 12. 13',610,55]];
 const body=[
  ['1) 합성 질문 하나?',55,512],['2) 합성 질문 둘?',55,494],
  ['사랑하는 주님 앞에(찬 220장)',55,414],['1) 함께 기도합니다.',55,340],
  ['시편 1편 1절',103,294],['1 복 있는 사람은 악인들의 꾀를 따르지 아니하며',55,270],
  ['“합성 말씀 제목”',461,535],['서로 사랑하며 함께 기도합니다.',461,500],
  ['1) 합성 나눔 하나?',461,186],['2) 합성 나눔 둘?',461,156],
  ['1) 함께 기도합니다.',461,108],['2) 서로 사랑하게 하소서.',461,90],
 ];
 const hex=text=>Buffer.from(text,'utf16le').swap16().toString('hex').toUpperCase();
 const chars=[...new Set([...cover,...body].flatMap(([text])=>[...text]))];
 let mapping='';
 for(let i=0;i<chars.length;i+=100){const chunk=chars.slice(i,i+100);mapping+=chunk.length+' beginbfchar\n'+chunk.map(c=>`<${hex(c)}> <${hex(c)}>`).join('\n')+'\nendbfchar\n';}
 const cmap='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /SyntheticUCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n'+mapping+'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend';
 const textCommands=lines=>lines.map(([text,x,y])=>`BT /F1 10 Tf 1 0 0 1 ${x} ${y} Tm <${hex(text)}> Tj ET`).join('\n');
 const image=Buffer.alloc(700*1000*3);let seed=173;
 for(let i=0;i<image.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;image[i]=seed>>>24;}
 const stream=(data,extra='')=>{const bytes=Buffer.isBuffer(data)?data:Buffer.from(data);return Buffer.concat([Buffer.from(`<< /Length ${bytes.length} ${extra} >>\nstream\n`),bytes,Buffer.from('\nendstream')]);};
 const objects=[
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841 595] /Resources << /Font << /F1 5 0 R >> /XObject << /Noise 11 0 R >> >> /Contents 9 0 R >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841 595] /Resources << /Font << /F1 5 0 R >> >> /Contents 10 0 R >>',
  '<< /Type /Font /Subtype /Type0 /BaseFont /SyntheticKorean /Encoding /Identity-H /DescendantFonts [6 0 R] /ToUnicode 8 0 R >>',
  '<< /Type /Font /Subtype /CIDFontType2 /BaseFont /SyntheticKorean /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor 7 0 R /DW 1000 /CIDToGIDMap /Identity >>',
  '<< /Type /FontDescriptor /FontName /SyntheticKorean /Flags 4 /FontBBox [0 -200 1000 1000] /ItalicAngle 0 /Ascent 800 /Descent -200 /CapHeight 700 /StemV 80 >>',
  stream(cmap),
  stream('q 349 0 0 485 45 50 cm /Noise Do Q\n'+textCommands(cover)),
  stream(textCommands(body)),
  stream(deflateSync(image),'/Type /XObject /Subtype /Image /Width 700 /Height 1000 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode'),
 ];
 const chunks=[Buffer.from('%PDF-1.7\n')],offsets=[0];let length=chunks[0].length;
 objects.forEach((object,index)=>{const chunk=Buffer.concat([Buffer.from(`${index+1} 0 obj\n`),Buffer.isBuffer(object)?object:Buffer.from(object),Buffer.from('\nendobj\n')]);offsets.push(length);length+=chunk.length;chunks.push(chunk);});
 const xref='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('');
 chunks.push(Buffer.from(xref+`trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${length}\n%%EOF\n`));
 return Buffer.concat(chunks);
}
