type Worker={recognize:(image:File)=>Promise<{data:{text:string}}>;terminate:()=>Promise<unknown>};
type Engine={createWorker:(languages:string,mode:number,options:Record<string,unknown>)=>Promise<Worker>};
declare global {interface Window {Tesseract?:Engine}}
let loading:Promise<Engine>|null=null;
function engine(){
 if(window.Tesseract)return Promise.resolve(window.Tesseract);
 if(!loading)loading=new Promise<Engine>((resolve,reject)=>{
  const script=document.createElement("script");script.src="https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js";script.crossOrigin="anonymous";
  const timeout=setTimeout(()=>{script.remove();loading=null;reject(Error());},20000);
  script.onload=()=>{clearTimeout(timeout);if(window.Tesseract)resolve(window.Tesseract);else{loading=null;reject(Error());}};
  script.onerror=()=>{clearTimeout(timeout);script.remove();loading=null;reject(Error());};document.head.appendChild(script);
 });return loading;
}
// Recognition runs in a browser worker, not a third-party photo upload API.
export async function recognizePhoto(file:File,signal:AbortSignal):Promise<{word:string;reference:string}> {
 const api=await engine();if(signal.aborted)throw Error();
 let worker:Worker|undefined,ended=false;
 const ready=api.createWorker("kor+eng",1,{workerPath:"https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/worker.min.js"});
 void ready.then(w=>{if(ended)void w.terminate().catch(()=>{});else worker=w;},()=>{});
 let stop=()=>{},timer:ReturnType<typeof setTimeout>|undefined;
 const interrupted=new Promise<never>((_resolve,reject)=>{
  stop=()=>reject(Error("RECOGNITION_STOPPED"));
  signal.addEventListener("abort",stop,{once:true});timer=setTimeout(stop,60000);
 });
 try{
  const {data}=await Promise.race([ready.then(w=>{if(signal.aborted)throw Error();return w.recognize(file);}),interrupted]);
  const text=data.text.replace(/\r/g,"").trim();
  const match=/([가-힣]{1,8})\s*(\d{1,3})\s*[:：]\s*(\d{1,3})(?:\s*[-~]\s*(\d{1,3}))?/.exec(text);
  return {reference:match?`${match[1]} ${match[2]}:${match[3]}${match[4]?"-"+match[4]:""}`:"",word:match?text.slice(0,match.index).replace(/[|｜]\s*$/,"").trim():text};
 }finally{ended=true;clearTimeout(timer);signal.removeEventListener("abort",stop);await worker?.terminate().catch(()=>{});}
}
