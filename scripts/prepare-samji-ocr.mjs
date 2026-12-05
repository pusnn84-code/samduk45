import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve('public/vendor/tesseract');
const model='87416418657359cb625c412a48b6e1d6d41c29bd';
const files=[
 ['tesseract.min.js','https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js'],
 ['worker.min.js','https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/worker.min.js'],
 ['LICENSE','https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/LICENSE.md'],
 ...['tesseract-core','tesseract-core-simd','tesseract-core-relaxedsimd','tesseract-core-lstm','tesseract-core-simd-lstm','tesseract-core-relaxedsimd-lstm'].flatMap(name=>['.wasm.js','.wasm'].map(ext=>['core/'+name+ext,'https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0/'+name+ext])),
 ...['kor','eng'].map(lang=>['lang/'+lang+'.traineddata','https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/'+model+'/'+lang+'.traineddata']),
];
await Promise.all(files.map(async([name,url])=>{
 let error;
 for(let attempt=0;attempt<3;attempt++){try{
  const response=await fetch(url,{signal:AbortSignal.timeout(60000)});if(!response.ok)throw Error('ASSET_'+response.status);
  const data=new Uint8Array(await response.arrayBuffer());if(data.length<100)throw Error('ASSET_EMPTY');
  const file=path.join(root,name);await mkdir(path.dirname(file),{recursive:true});await writeFile(file,data);return;
 }catch(e){error=e;}}
 throw error;
}));
console.log('Prepared pinned, self-hosted Korean OCR assets.');
