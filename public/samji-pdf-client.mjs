import {getDocument,GlobalWorkerOptions} from './vendor/pdfjs/pdf.mjs';
import {SAMJI_REGIONS,regionText,usableRegionText} from './samji-pdf-layout.mjs';
import {encodeSamjiScore} from './samji-score-image.mjs?v=20261213';
GlobalWorkerOptions.workerSrc='/vendor/pdfjs/pdf.worker.mjs';
let ocrScript;
function loadOcr(){
 if(window.Tesseract)return Promise.resolve();
 ocrScript??=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='/vendor/tesseract/tesseract.min.js';s.onload=resolve;s.onerror=()=>{ocrScript=null;s.remove();reject(Error('OCR_UNAVAILABLE'));};document.head.append(s);});
 return ocrScript;
}
function crop(canvas,box){
 const out=document.createElement('canvas'),[x,y,w,h]=box;
 out.width=Math.round(canvas.width*w);out.height=Math.round(canvas.height*h);
 out.getContext('2d').drawImage(canvas,Math.round(canvas.width*x),Math.round(canvas.height*y),out.width,out.height,0,0,out.width,out.height);
 return out;
}
async function render(page,scale){
 const viewport=page.getViewport({scale}),canvas=document.createElement('canvas');
 canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
 await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;return canvas;
}
function textLines(content,viewport){
 const items=content.items.filter(x=>'str'in x&&x.str.trim()),columns=viewport.width>viewport.height?[items.filter(t=>t.transform[4]<viewport.width/2),items.filter(t=>t.transform[4]>=viewport.width/2)]:[items];
 return columns.map(column=>{
  const rows=[];for(const item of column){let row=rows.find(r=>Math.abs(r.y-item.transform[5])<3);if(!row){row={y:item.transform[5],items:[]};rows.push(row);}row.items.push(item);}
  return rows.sort((a,b)=>b.y-a.y).map(row=>{let result='',end=0;for(const item of row.items.sort((a,b)=>a.transform[4]-b.transform[4])){if(result&&item.transform[4]-end>Math.max(1,Math.abs(item.transform[0])*.15))result+=' ';result+=item.str;end=item.transform[4]+item.width;}return result.trim();}).join('\n');
 }).join('\n\n');
}
window.samjiPdfRead=async function(file,{skipOcr=false,onProgress=()=>{}}={}){
 if(file.size>3*1024*1024)throw Error('PDF_TOO_LARGE');
 const task=getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,disableFontFace:true,useSystemFonts:false,cMapUrl:'/vendor/pdfjs/cmaps/',cMapPacked:true,standardFontDataUrl:'/vendor/pdfjs/standard_fonts/',wasmUrl:'/vendor/pdfjs/wasm/',verbosity:0});
 let worker;const timer=setTimeout(()=>{void worker?.terminate();void task.destroy();},180000);
 try{
  const doc=await task.promise;if(doc.numPages>12)throw Error('TOO_MANY_PAGES');
  const pages=[];let text='',scoreImage;const warnings=[];
  for(let i=1;i<=doc.numPages;i++){const page=await doc.getPage(i),viewport=page.getViewport({scale:1}),content=await page.getTextContent();pages.push({page,viewport,content});text+=textLines(content,viewport)+'\n\n';}
  const fixed=pages.length===2&&pages.every(p=>p.viewport.width/p.viewport.height>1.35&&p.viewport.width/p.viewport.height<1.5);
  if(fixed){
   onProgress('찬양 악보를 가져오고 있습니다…');
   let cover,score;
   try{cover=await render(pages[0].page,1.8);score=crop(cover,[.054,.10,.415,.815]);scoreImage=encodeSamjiScore(score);}
   catch{/* A missing score must not discard otherwise readable questions and text. */}
   finally{if(cover)cover.width=cover.height=0;if(score)score.width=score.height=0;}
   if(!scoreImage)warnings.push('찬양 악보 이미지를 가져오지 못했습니다. 본문과 질문은 확인할 수 있습니다.');
  }
  async function startOcr(){
   if(worker)return;
   onProgress('이미지 속 한글을 읽고 있습니다…');await loadOcr();
   worker=await window.Tesseract.createWorker(['kor','eng'],1,{workerPath:'/vendor/tesseract/worker.min.js',corePath:'/vendor/tesseract/core',langPath:'/vendor/tesseract/lang',gzip:false,workerBlobURL:false});
   await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1',user_defined_dpi:'216'});
  }
  if(!skipOcr&&fixed){
    const insidePage=pages[1];let inside;
    // Keep only the cover date, then rebuild labeled sections from their positions.
    text=textLines(pages[0].content,pages[0].viewport).match(/20\d{2}\s*[.년/-]\s*\d{1,2}\s*[.월/-]\s*\d{1,2}/)?.[0]??'';
    try{for(let i=0;i<SAMJI_REGIONS.length;i++){
     const [heading,box]=SAMJI_REGIONS[i];onProgress(heading+' 읽는 중… ('+(i+1)+'/'+SAMJI_REGIONS.length+')');
     let body=regionText(insidePage.content,insidePage.viewport,box);
     if(!usableRegionText(body)){
      await startOcr();inside??=await render(insidePage.page,3);
      const canvas=crop(inside,box);try{body=(await worker.recognize(canvas)).data.text.trim();}finally{canvas.width=canvas.height=0;}
     }
     text+='\n'+heading+'\n'+body+'\n';
    }}finally{if(inside)inside.width=inside.height=0;}
    text+='\n주기도문\n';
  }else if(!skipOcr&&text.replace(/\s/g,'').length<8){
    await startOcr();
    for(let i=0;i<pages.length;i++){
     onProgress('본문 읽는 중… ('+(i+1)+'/'+pages.length+')');
     const canvas=await render(pages[i].page,2.5);
     if(pages[i].viewport.width>pages[i].viewport.height){
      for(const box of [[0,0,.5,1],[.5,0,.5,1]]){const column=crop(canvas,box),result=await worker.recognize(column);text+='\n'+result.data.text;column.width=column.height=0;}
     }else text+='\n'+(await worker.recognize(canvas)).data.text;
     canvas.width=canvas.height=0;
    }
  }
  if(text.length>200000)throw Error('TOO_MUCH_TEXT');
  return {text:text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,''),scoreImage,...(warnings.length?{warnings}:{})};
 }finally{clearTimeout(timer);await worker?.terminate();await task.destroy();}
};
window.samjiPdfText=async file=>(await window.samjiPdfRead(file)).text;
