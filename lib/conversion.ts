import type {Source} from './pdf';
import {PDFDocument} from 'pdf-lib';
import {base64,encodeBmp,encodeTiff,groupText,mimeFor,toCsv,toHtml,toMarkdown,makeXlsx,type TextPage} from './conversion-formats';
import {checkAbort,fileStem} from './compression';
import type {PDFDocumentProxy,PDFPageProxy} from 'pdfjs-dist';
export type Converted={name:string;blob:Blob;preview?:boolean};
export type ConversionOptions={pages:number[];dpi:number;quality:number;format:'jpg'|'png'|'webp'};
export const conversionLimits={bytes:150*1024*1024,pages:100,workPixels:8_000_000,longPixels:24_000_000,longSide:16000,outputBytes:220*1024*1024};
export const imageExts=['jpg','jpeg','png','webp','bmp','tiff'];
export const textOps=[52,53,54,55,56,62,63,65];
export const imageOps=[46,47,48,49,50,51,58,59,60,64];
export function selectedPages(range:string,count:number){if(!range.trim())return Array.from({length:count},(_,i)=>i+1);const seen=new Set<number>();for(const token of range.split(',')){const m=token.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);if(!m)throw Error('Enter comma-separated page numbers or ranges such as 1,3-5.');const a=Number(m[1]),b=Number(m[2]??m[1]);if(a<1||b<a||b>count)throw Error('Page range is outside the document.');for(let i=a;i<=b;i++)seen.add(i);}return [...seen];}
const blobOf=(data:Uint8Array,type:string)=>new Blob([new Uint8Array(data).buffer],{type});
const textFile=(name:string,value:string,type='text/plain;charset=utf-8'):Converted=>({name,blob:new Blob([value],{type})});
export async function zipConverted(files:Converted[],name:string):Promise<Converted>{const {default:JSZip}=await import('jszip');const zip=new JSZip();for(const f of files)zip.file(f.name,f.blob);return {name,blob:await zip.generateAsync({type:'blob'})};}
async function openPdf(s:Source,signal:AbortSignal){
 checkAbort(signal);const pdfjs=await import('pdfjs-dist');pdfjs.GlobalWorkerOptions.workerSrc='/pdfjs/pdf.worker.min.mjs';
 const task=pdfjs.getDocument({data:s.bytes.slice(),cMapUrl:'/pdfjs/cmaps/',cMapPacked:true,standardFontDataUrl:'/pdfjs/standard_fonts/',isEvalSupported:false});
 const stop=()=>void task.destroy().catch(()=>{});signal.addEventListener('abort',stop,{once:true});
 try{const doc=await task.promise;return {doc,close:async()=>{signal.removeEventListener('abort',stop);await doc.destroy().catch(()=>{})}};}catch(e){signal.removeEventListener('abort',stop);await task.destroy().catch(()=>{});throw e;}
}
async function canvasFor(page:PDFPageProxy,dpi:number,signal:AbortSignal,maxSide=4096){
 checkAbort(signal);const base=page.getViewport({scale:1});
 if(!Number.isFinite(base.width*base.height)||base.width<=0||base.height<=0)throw Error('Invalid page dimensions.');
 const scale=Math.min(dpi/72,Math.sqrt(conversionLimits.workPixels/(base.width*base.height)),maxSide/Math.max(base.width,base.height));const vp=page.getViewport({scale});
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.floor(vp.width));canvas.height=Math.max(1,Math.floor(vp.height));const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Canvas not supported.');
 const job=page.render({canvasContext:ctx,viewport:vp,transform:[canvas.width/vp.width,0,0,canvas.height/vp.height,0,0],background:'#fff'});
 const stop=()=>job.cancel();signal.addEventListener('abort',stop,{once:true});
 try{await job.promise;checkAbort(signal);return {canvas,width:base.width,height:base.height,dpi:scale*72};}catch(e){canvas.width=canvas.height=0;throw e;}finally{signal.removeEventListener('abort',stop);}
}
async function encode(canvas:HTMLCanvasElement,ext:string,quality:number,dpi:number){
 const mime=mimeFor(ext);
 if(ext==='bmp'||ext==='tiff'){const ctx=canvas.getContext('2d')!;const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;return blobOf(ext==='bmp'?encodeBmp(canvas.width,canvas.height,data):encodeTiff(canvas.width,canvas.height,data,dpi),mime);}
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b&&b.type===mime?resolve(b):reject(Error('This browser cannot encode '+ext.toUpperCase()+'.')),mime,quality));
 return blob;
}
async function readText(doc:PDFDocumentProxy,pages:number[],signal:AbortSignal,progress:(v:number)=>void):Promise<TextPage[]>{
 const out:TextPage[]=[];for(const [i,n] of pages.entries()){checkAbort(signal);const page=await doc.getPage(n);const content=await page.getTextContent();const lines=groupText(content.items.flatMap(t=>'str'in t?[{str:t.str,x:t.transform[4],y:t.transform[5],width:t.width,height:t.height}]:[]));out.push({page:n,lines,text:lines.map(l=>l.join('   ')).join('\n')});page.cleanup();progress((i+1)/pages.length*.8);}return out;
}
async function makeDocx(pages:TextPage[]){const {Document,Paragraph,TextRun,Packer,HeadingLevel}=await import('docx');const doc=new Document({sections:pages.map(p=>({children:[new Paragraph({text:'Page '+p.page,heading:HeadingLevel.HEADING_1}),...p.lines.map(l=>new Paragraph({children:[new TextRun(l.join('   '))]}))]}))});return Packer.toBlob(doc);}
type PptxConstructor=typeof import('pptxgenjs').default;
let pptxLoading:Promise<PptxConstructor>|undefined;
function loadPptx():Promise<PptxConstructor>{
 const w=window as unknown as Window & {PptxGenJS?:PptxConstructor};
 if(w.PptxGenJS)return Promise.resolve(w.PptxGenJS);
 if(!pptxLoading)pptxLoading=new Promise<PptxConstructor>((resolve,reject)=>{const el=document.createElement('script');el.src='/vendor/pptxgen.bundle.js';el.onload=()=>w.PptxGenJS?resolve(w.PptxGenJS):reject(Error('PowerPoint library failed to initialize.'));el.onerror=()=>reject(Error('Could not load the local PowerPoint library.'));document.head.append(el);}).catch(e=>{pptxLoading=undefined;throw e;});
 return pptxLoading;
}
async function makePptx(doc:PDFDocumentProxy,opts:ConversionOptions,signal:AbortSignal,progress:(n:number)=>void){
 const PptxGenJS=await loadPptx();const ppt=new PptxGenJS();ppt.layout='LAYOUT_WIDE';
 for(const [i,n] of opts.pages.entries()){const p=await doc.getPage(n);const {canvas,width,height}=await canvasFor(p,opts.dpi,signal);try{const scale=Math.min(13.333/width,7.5/height);const w=width*scale,h=height*scale;const slide=ppt.addSlide();slide.background={color:'FFFFFF'};slide.addImage({data:canvas.toDataURL('image/jpeg',opts.quality),x:(13.333-w)/2,y:(7.5-h)/2,w,h});progress((i+1)/opts.pages.length*.9);}finally{canvas.width=canvas.height=0;p.cleanup();}}
 checkAbort(signal);const data=await ppt.write({outputType:'arraybuffer'});return new Blob([data as ArrayBuffer],{type:'application/vnd.openxmlformats-officedocument.presentationml.presentation'});
}
async function searchablePdf(source:Source,doc:PDFDocumentProxy,opts:ConversionOptions,signal:AbortSignal,progress:(n:number)=>void,status:(s:string)=>void){
 const original=await PDFDocument.load(source.bytes,{updateMetadata:false});const out=await PDFDocument.create();
 const {createWorker}=await import('tesseract.js');let worker:Awaited<ReturnType<typeof createWorker>>|undefined;let current=0;
 const cancel=()=>{if(worker)void worker.terminate().catch(()=>{});};signal.addEventListener('abort',cancel,{once:true});
 try{for(const [i,n] of opts.pages.entries()){checkAbort(signal);current=i;const page=await doc.getPage(n);const text=await page.getTextContent();const hasText=text.items.some(t=>'str'in t&&!!t.str.trim());
 if(hasText){const [copy]=await out.copyPages(original,[n-1]);out.addPage(copy);}
 else{status('Recognizing English text on page '+n+'…');if(!worker){worker=await createWorker('eng',1,{workerPath:'/ocr/worker.min.js',corePath:'/ocr',langPath:'/ocr',workerBlobURL:false,cacheMethod:'none',logger:m=>{if(m.status==='recognizing text')progress((current+m.progress)/opts.pages.length*.95);}});checkAbort(signal);}
 const {canvas,width,height,dpi}=await canvasFor(page,Math.max(144,opts.dpi),signal);try{await worker.setParameters({user_defined_dpi:String(Math.round(dpi))});const result=await worker.recognize(canvas,{}, {text:true,pdf:true});checkAbort(signal);if(!result.data.pdf)throw Error('OCR did not produce a searchable PDF.');const recognized=await PDFDocument.load(Uint8Array.from(result.data.pdf));const [copy]=await out.copyPages(recognized,[0]);const sz=copy.getSize();copy.scaleContent(width/sz.width,height/sz.height);copy.setSize(width,height);out.addPage(copy);}finally{canvas.width=canvas.height=0;}}
 page.cleanup();progress((i+1)/opts.pages.length*.95);}
 checkAbort(signal);return blobOf(await out.save({useObjectStreams:true}),'application/pdf');}finally{signal.removeEventListener('abort',cancel);if(worker)await worker.terminate().catch(()=>{});}
}
export async function convertPdf(op:number,s:Source,opts:ConversionOptions,signal:AbortSignal,progress:(n:number)=>void,status:(s:string)=>void):Promise<{files:Converted[];text?:string;warning?:string}>{
 if(op<46||op>65)throw Error('Unsupported conversion.');
 if(!opts.pages.length||opts.pages.some(p=>!Number.isInteger(p)||p<1||p>s.count))throw Error('Invalid page selection.');
 if(opts.pages.length>conversionLimits.pages)throw Error('Select up to 100 pages per conversion.');
 if(opts.dpi<36||opts.dpi>300||opts.quality<.1||opts.quality>1)throw Error('Invalid output settings.');
 const stem=fileStem(s.name);checkAbort(signal);
 if(op===57){if(s.bytes.length>50*1024*1024)throw Error('Base64 conversion is limited to 50 MB.');progress(1);return {files:[textFile(stem+'-base64.txt',base64(s.bytes))]};}
 const {doc,close}=await openPdf(s,signal);
 try{
 if(textOps.includes(op)){const pages=await readText(doc,opts.pages,signal,progress);const text=pages.map(p=>'Page '+p.page+'\n'+p.text).join('\n\n');const warning=pages.some(p=>!p.text.trim())?'Some pages have no extractable text. Scans need OCR first.':undefined;if(pages.every(p=>!p.text.trim()))throw Error('No selectable text found. Use PDF to Searchable PDF first.');
 let file:Converted;
 if(op===52||op===65)file=textFile(stem+'.txt',text);
 else if(op===53)file=textFile(stem+'.html',toHtml(pages),'text/html;charset=utf-8');
 else if(op===54)file=textFile(stem+'.md',toMarkdown(pages),'text/markdown;charset=utf-8');
 else if(op===55)file=textFile(stem+'.json',JSON.stringify({filename:s.name,pages},null,2),'application/json');
 else if(op===56)file=textFile(stem+'.csv','\uFEFF'+toCsv(pages),'text/csv;charset=utf-8');
 else if(op===62)file={name:stem+'.docx',blob:await makeDocx(pages)};
 else file={name:stem+'.xlsx',blob:blobOf(await makeXlsx(pages),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')};
 checkAbort(signal);progress(1);return {files:[file],text:op===65?text:undefined,warning};
 }
 if(op===61){const blob=await searchablePdf(s,doc,opts,signal,progress,status);progress(1);return {files:[{name:stem+'-searchable.pdf',blob}],warning:'Review recognized text. English OCR can miss or misread words; pages with existing text are copied unchanged.'};}
 if(op===64){const blob=await makePptx(doc,opts,signal,progress);progress(1);return {files:[{name:stem+'.pptx',blob}]};}
 const ext=op<=51?imageExts[op-46]:op===58||op===59?opts.format:'png';
 const files:Converted[]=[];let total=0,combined:HTMLCanvasElement|undefined;let longHeight=0;
 if(op===59){longHeight=await totalHeight(doc,opts.pages);const dims=[];for(const n of opts.pages){const p=await doc.getPage(n);const vp=p.getViewport({scale:opts.dpi/72});dims.push({w:vp.width,h:vp.height});p.cleanup();}const w=Math.max(...dims.map(d=>d.w)),h=dims.reduce((a,b)=>a+b.h,0);const scale=Math.min(1,conversionLimits.longSide/Math.max(w,h),Math.sqrt(conversionLimits.longPixels/(w*h)));combined=document.createElement('canvas');combined.width=Math.max(1,Math.ceil(w*scale));combined.height=Math.max(1,Math.ceil(h*scale)+opts.pages.length);const ctx=combined.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,combined.width,combined.height);}
 let y=0;try{for(const [i,n] of opts.pages.entries()){checkAbort(signal);status('Rendering page '+n+'…');const p=await doc.getPage(n);const {canvas,dpi,width,height}=await canvasFor(p,op===60?72:opts.dpi,signal,op===60?320:4096);try{if(combined){const targetHeight=Math.max(1,Math.floor((combined.height-opts.pages.length)*height/longHeight));const targetWidth=Math.min(combined.width,Math.max(1,Math.round(targetHeight*width/height)));combined.getContext('2d')!.drawImage(canvas,Math.floor((combined.width-targetWidth)/2),y,targetWidth,targetHeight);y+=targetHeight;}else{const blob=await encode(canvas,ext,opts.quality,dpi);total+=blob.size;if(total>conversionLimits.outputBytes)throw Error('Output exceeds 220 MB; select fewer pages or lower DPI.');files.push({name:stem+'-page-'+String(n).padStart(3,'0')+'.'+ext,blob,preview:['jpg','jpeg','png','webp'].includes(ext)});}}finally{canvas.width=canvas.height=0;p.cleanup();}progress((i+1)/opts.pages.length*.95);await new Promise(r=>setTimeout(r,0));}
 if(combined){const blob=await encode(combined,ext,opts.quality,opts.dpi);files.push({name:stem+'-long.'+ext,blob,preview:true});}
 checkAbort(signal);progress(1);return {files:op===58?[await zipConverted(files,stem+'-images.zip')]:files};
 }finally{if(combined)combined.width=combined.height=0;}
 }finally{await close();}
}
async function totalHeight(doc:PDFDocumentProxy,pages:number[]){let h=0;for(const n of pages)h+=(await doc.getPage(n)).getViewport({scale:1}).height;return h;}
