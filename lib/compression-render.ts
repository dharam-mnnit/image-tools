import {PDFDocument} from 'pdf-lib';
import {checkAbort,convertPixels,limits,type Render} from './compression';
// Browser-only renderer. One canvas at a time, no external asset services.
export const rasterize:Render=async(source,opts,signal,progress)=>{
 checkAbort(signal);
 const pdfjs=await import('pdfjs-dist');pdfjs.GlobalWorkerOptions.workerSrc='/pdfjs/pdf.worker.min.mjs';
 const task=pdfjs.getDocument({data:source.bytes.slice(),cMapUrl:'/pdfjs/cmaps/',cMapPacked:true,standardFontDataUrl:'/pdfjs/standard_fonts/',isEvalSupported:false});
 const cancelLoad=()=>{void task.destroy().catch(()=>{});};signal.addEventListener('abort',cancelLoad,{once:true});
 let doc:Awaited<typeof task.promise>|undefined;
 const output=await PDFDocument.create();
 try{
  doc=await task.promise;
  for(let n=1;n<=doc.numPages;n++){
   checkAbort(signal);
   const page=await doc.getPage(n);
   const base=page.getViewport({scale:1});
   if(base.width<=0||base.height<=0||!Number.isFinite(base.width*base.height))throw Error('Invalid PDF page dimensions.');
   const scale=Math.min(opts.dpi/72,Math.sqrt(limits.maxPixelsPerPage/(base.width*base.height)),4096/Math.max(base.width,base.height));
   const vp=page.getViewport({scale});
   const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.floor(vp.width));canvas.height=Math.max(1,Math.floor(vp.height));
   const ctx=canvas.getContext('2d',{willReadFrequently:opts.color!=='color'});if(!ctx)throw Error('Could not allocate canvas.');
   try {
    // Scale fractional viewport into whole canvas dimensions without cropping.
    const render=page.render({canvasContext:ctx,viewport:vp,transform:[canvas.width/vp.width,0,0,canvas.height/vp.height,0,0],background:'#ffffff'});
    const cancel=()=>render.cancel();signal.addEventListener('abort',cancel,{once:true});
    try{await render.promise;}finally{signal.removeEventListener('abort',cancel);}
    checkAbort(signal);
    if(opts.color!=='color'){const data=ctx.getImageData(0,0,canvas.width,canvas.height);convertPixels(data.data,opts.color,opts.threshold);ctx.putImageData(data,0,0);}
    const mime=opts.color==='bw'?'image/png':'image/jpeg';
    const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Image encoding failed.')),mime,opts.quality));
    checkAbort(signal);
    const bytes=new Uint8Array(await blob.arrayBuffer());
    const image=opts.color==='bw'?await output.embedPng(bytes):await output.embedJpg(bytes);
    const dest=output.addPage([base.width,base.height]);dest.drawImage(image,{x:0,y:0,width:base.width,height:base.height});
    progress(n/doc.numPages);
   }finally{canvas.width=canvas.height=0;page.cleanup();}
   // Let abort, progress and other browser events run between pages.
   await new Promise(resolve=>setTimeout(resolve,0));
  }
  checkAbort(signal);
  return output.save({useObjectStreams:true,addDefaultPage:false});
 }finally{signal.removeEventListener('abort',cancelLoad);if(doc)await doc.destroy().catch(()=>{});else await task.destroy().catch(()=>{});}
};
