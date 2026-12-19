import type {Source} from './pdf';
export async function renderSource(s:Source,callback:(page:number,url:string,blank:boolean)=>void,threshold=0.001){
 const pdfjs=await import('pdfjs-dist');pdfjs.GlobalWorkerOptions.workerSrc='/pdfjs/pdf.worker.min.mjs';
 const task=pdfjs.getDocument({data:s.bytes.slice(),cMapUrl:'/pdfjs/cmaps/',cMapPacked:true,standardFontDataUrl:'/pdfjs/standard_fonts/',isEvalSupported:false});
 const doc=await task.promise;
 try{for(let i=1;i<=doc.numPages;i++){const page=await doc.getPage(i);const base=page.getViewport({scale:1});const vp=page.getViewport({scale:Math.min(1,360/Math.max(base.width,base.height))});const canvas=document.createElement('canvas');canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);const ctx=canvas.getContext('2d',{willReadFrequently:true})!;await page.render({canvasContext:ctx,viewport:vp,background:'#fff'}).promise;const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;let ink=0;for(let j=0;j<pixels.length;j+=4)if(pixels[j]<235||pixels[j+1]<235||pixels[j+2]<235)ink++;callback(i-1,canvas.toDataURL('image/png'),ink/(pixels.length/4)<=threshold);canvas.width=canvas.height=0;page.cleanup();}}
 finally{await doc.destroy();}
}
