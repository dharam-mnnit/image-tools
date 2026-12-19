import {PDFDocument,PDFDict,PDFName,PDFRef,PDFStream} from 'pdf-lib';
import type {Source,Result} from './pdf';

export type ColorMode='color'|'gray'|'bw';
export type CompressionSettings={mode:'preserve'|'raster';dpi:number;quality:number;targetKB?:number;color:ColorMode;threshold:number};
export type RasterOptions={dpi:number;quality:number;color:ColorMode;threshold:number};
export type Render=(source:Source,options:RasterOptions,signal:AbortSignal,progress:(fraction:number)=>void)=>Promise<Uint8Array>;
export type Optimized=Result & {originalBytes:number;targetBytes?:number;targetMet?:boolean;method:'original'|'rewrite'|'raster'|'metadata';dpi?:number;quality?:number};
export const limits={maxFiles:20,maxBytes:150*1024*1024,maxPages:300,maxPixelsPerPage:8_000_000};
export const kbForName=(name:string)=>{const m=name.match(/to (\d+) (KB|MB)$/);return m?Number(m[1])*(m[2]==='MB'?1024:1):undefined;};
export const targetBytes=(kb:number)=>{if(!Number.isFinite(kb)||kb<1||kb>102400)throw Error('Target must be between 1 KB and 100 MB.');return Math.floor(kb*1024);};
export const savings=(before:number,after:number)=>100*(before-after)/before;
export function checkAbort(signal:AbortSignal){if(signal.aborted)throw new DOMException('Processing cancelled.','AbortError');}
export function fileStem(name:string){return name.replace(/\.pdf$/i,'').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').trim()||'document';}
export function validateSettings(s:CompressionSettings){if(!Number.isFinite(s.dpi)||s.dpi<36||s.dpi>300)throw Error('DPI must be between 36 and 300.');if(!Number.isFinite(s.quality)||s.quality<0.08||s.quality>1)throw Error('JPEG quality must be between 8% and 100%.');if(!Number.isFinite(s.threshold)||s.threshold<0||s.threshold>255)throw Error('Threshold must be 0–255.');if(s.targetKB!==undefined)targetBytes(s.targetKB);}
export function convertPixels(pixels:Uint8ClampedArray,mode:ColorMode,threshold=165){if(mode==='color')return;for(let i=0;i<pixels.length;i+=4){const y=Math.round(.299*pixels[i]+.587*pixels[i+1]+.114*pixels[i+2]);const v=mode==='bw'?(y>=threshold?255:0):y;pixels[i]=pixels[i+1]=pixels[i+2]=v;}}
export function rasterCandidates(s:CompressionSettings):RasterOptions[]{
 const base={dpi:s.dpi,quality:s.quality,color:s.color,threshold:s.threshold};
 if(s.targetKB===undefined)return [base];
 // Begin at the user's quality ceiling; lower JPEG quality then DPI in bounded stages.
 const pairs=[[s.dpi,s.quality],[s.dpi,s.quality*.72],[s.dpi*.8,s.quality*.65],[s.dpi*.65,s.quality*.5],[s.dpi*.5,s.quality*.35],[s.dpi*.35,s.quality*.22],[36,.10]];
 const unique=new Map<string,RasterOptions>();
 for(const [d,q] of pairs){const dpi=Math.max(36,Math.round(d)),quality=Math.max(.08,Math.min(s.quality,Math.round(q*100)/100));unique.set(dpi+':'+quality,{...base,dpi,quality});}
 return [...unique.values()];
}
export async function rewritePdf(bytes:Uint8Array){const d=await PDFDocument.load(bytes,{updateMetadata:false});return d.save({useObjectStreams:true,addDefaultPage:false,updateFieldAppearances:false});}
export async function stripMetadata(bytes:Uint8Array){
 const d=await PDFDocument.load(bytes,{updateMetadata:false});
 const info=d.context.trailerInfo.Info;
 // Detach the document information dictionary and XML metadata streams.
 d.context.trailerInfo.Info=undefined;
 const found=new Set<PDFRef>();
 if(info instanceof PDFRef)found.add(info);
 const key=PDFName.of('Metadata');
 for(const [ref,obj] of d.context.enumerateIndirectObjects()){
  const dict=obj instanceof PDFDict?obj:obj instanceof PDFStream?obj.dict:undefined;
  if(!dict)continue;
  const meta=dict.get(key);if(meta instanceof PDFRef)found.add(meta);
  dict.delete(key);
  if(dict.get(PDFName.of('Type'))===PDFName.of('Metadata'))found.add(ref);
 }
 d.catalog.delete(key);
 // Standard Info and XMP objects are not page content. This is not a full privacy scrub.
 for(const ref of found)d.context.delete(ref);
 return d.save({useObjectStreams:true,addDefaultPage:false,updateFieldAppearances:false});
}
export async function optimize(source:Source,s:CompressionSettings,render:Render,signal:AbortSignal,progress:(n:number)=>void=()=>{},kind:'compress'|'transform'|'metadata'='compress'):Promise<Optimized>{
 validateSettings(s);checkAbort(signal);
 const target=s.targetKB===undefined?undefined:targetBytes(s.targetKB);
 const wrap=async(bytes:Uint8Array,method:Optimized['method'],opts?:RasterOptions):Promise<Optimized>=>{
  checkAbort(signal);
  const out=await PDFDocument.load(bytes,{updateMetadata:false});if(out.getPageCount()!==source.count)throw Error('Output page count differs from input.');
  progress(1);
  return {name:fileStem(source.name)+'-'+(kind==='metadata'?'metadata-removed':kind==='transform'?(s.color==='gray'?'grayscale':s.color==='bw'?'black-white':'reduced-resolution'):'compressed')+'.pdf',bytes,pages:source.count,originalBytes:source.bytes.length,targetBytes:target,targetMet:target===undefined?undefined:bytes.length<=target,method,dpi:opts?.dpi,quality:opts?.quality,warning:target!==undefined&&bytes.length>target?'Target not reached. Download the best result or try stronger settings.':kind==='compress'&&method==='original'?(target!==undefined&&source.bytes.length<=target?'The original already meets the target and was kept unchanged.':'No smaller output was produced; the original was kept.'):undefined};
 };
 if(kind==='metadata')return wrap(await stripMetadata(source.bytes),'metadata');
 let best=source.bytes,bestMethod:Optimized['method']='original',bestOpts:RasterOptions|undefined;
 if(kind==='compress'){
  if(target!==undefined&&best.length<=target)return wrap(best,'original');
  const rewritten=await rewritePdf(source.bytes);checkAbort(signal);
  if(rewritten.length<best.length){best=rewritten;bestMethod='rewrite';}
  progress(.04);
  if(s.mode==='preserve'||(target!==undefined&&best.length<=target))return wrap(best,bestMethod);
 }
 const candidates=rasterCandidates(s);
 for(let i=0;i<candidates.length;i++){
  checkAbort(signal);
  const opts=candidates[i],bytes=await render(source,opts,signal,f=>progress(.05+.94*(i+f)/candidates.length));
  checkAbort(signal);
  if(kind==='transform')return wrap(bytes,'raster',opts);
  if(bytes.length<best.length){best=bytes;bestMethod='raster';bestOpts=opts;}
  if(target!==undefined&&bytes.length<=target)return wrap(bytes,'raster',opts);
 }
 return wrap(best,bestMethod,bestOpts);
}
