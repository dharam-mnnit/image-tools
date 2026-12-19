import {dimensions,validateRect,polygonBounds,perspectiveSize,homography,rotationSize,type Rect,type Point,type CropShape,type Ratio} from './crop-formats';
import type {BackgroundSource} from './background';
export type CropOptions={shape:CropShape;ratio?:Ratio;rect:Rect;points:Point[];angle:number;roundness:number;format:'png'|'jpeg'|'webp';quality:number};
const canvas=(w:number,h:number)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const ctx=(c:HTMLCanvasElement)=>c.getContext('2d',{willReadFrequently:true})!;
export async function cropImage(source:BackgroundSource,o:CropOptions,signal?:AbortSignal){
 const {width:w,height:h}=source;let size:{width:number;height:number};let r=o.rect;
 if(signal?.aborted)throw Error('Cancelled.');
 if(o.shape==='polygon'){r=polygonBounds(o.points,w,h);size=r}else if(o.shape==='perspective')size=perspectiveSize(o.points,w,h);
 else if(o.shape==='rotate'||o.shape==='straighten')size=rotationSize(w,h,o.angle,o.shape==='straighten');
 else if(o.shape==='flip-x'||o.shape==='flip-y')size=dimensions(w,h);else{validateRect(r,w,h,o.ratio);size=r}
 const output=canvas(size.width,size.height),out=ctx(output),input=canvas(w,h);ctx(input).putImageData(source.data,0,0);
 try{
  if(o.shape==='perspective'){
   const map=homography(o.points),d=out.createImageData(size.width,size.height),src=source.data.data;
   for(let y=0;y<size.height;y++){
    if(y%64===0){await new Promise<void>(resolve=>setTimeout(resolve,0));if(signal?.aborted)throw Error('Cancelled.')}
    for(let x=0;x<size.width;x++){
     const p=map((x+.5)/size.width,(y+.5)/size.height),px=Math.max(0,Math.min(w-1,p.x-.5)),py=Math.max(0,Math.min(h-1,p.y-.5)),x0=Math.floor(px),y0=Math.floor(py),x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1),u=px-x0,v=py-y0;
     const a=(y0*w+x0)*4,b=(y0*w+x1)*4,c=(y1*w+x0)*4,e=(y1*w+x1)*4,wa=(1-u)*(1-v),wb=u*(1-v),wc=(1-u)*v,we=u*v,i=(y*size.width+x)*4;
     const alpha=src[a+3]*wa+src[b+3]*wb+src[c+3]*wc+src[e+3]*we;d.data[i+3]=alpha;
     if(alpha>0)for(let k=0;k<3;k++)d.data[i+k]=(src[a+k]*src[a+3]*wa+src[b+k]*src[b+3]*wb+src[c+k]*src[c+3]*wc+src[e+k]*src[e+3]*we)/alpha;
    }
   }out.putImageData(d,0,0);
  }else if(o.shape==='rotate'||o.shape==='straighten'){
   out.translate(size.width/2,size.height/2);out.rotate(o.angle*Math.PI/180);out.drawImage(input,-w/2,-h/2);out.resetTransform();
  }else if(o.shape==='flip-x'||o.shape==='flip-y'){
   out.translate(o.shape==='flip-x'?w:0,o.shape==='flip-y'?h:0);out.scale(o.shape==='flip-x'?-1:1,o.shape==='flip-y'?-1:1);out.drawImage(input,0,0);out.resetTransform();
  }else{
   out.save();out.beginPath();
   if(o.shape==='ellipse')out.ellipse(r.width/2,r.height/2,r.width/2,r.height/2,0,0,2*Math.PI);
   else if(o.shape==='rounded'){if(!Number.isFinite(o.roundness)||o.roundness<0||o.roundness>50)throw Error('Corner roundness must be 0–50%.');out.roundRect(0,0,r.width,r.height,Math.min(r.width,r.height)*o.roundness/100)}
   else if(o.shape==='polygon'){o.points.forEach((p,i)=>i?out.lineTo(p.x-r.x,p.y-r.y):out.moveTo(p.x-r.x,p.y-r.y));out.closePath()}
   else out.rect(0,0,r.width,r.height);
   out.clip(o.shape==='polygon'?'evenodd':'nonzero');out.drawImage(input,r.x,r.y,r.width,r.height,0,0,r.width,r.height);out.restore();
  }
  if(signal?.aborted)throw Error('Cancelled.');
  if(o.format==='jpeg'){out.globalCompositeOperation='destination-over';out.fillStyle='#fff';out.fillRect(0,0,size.width,size.height)}
  const type='image/'+o.format;if(!['image/png','image/jpeg','image/webp'].includes(type)||!Number.isFinite(o.quality)||o.quality<.1||o.quality>1)throw Error('Invalid output format or quality.');
  const blob=await new Promise<Blob>((resolve,reject)=>output.toBlob(b=>b&&b.type===type?resolve(b):reject(Error('This browser cannot encode the chosen format. Try PNG.')),type,o.quality));
  if(signal?.aborted)throw Error('Cancelled.');return {blob,width:size.width,height:size.height};
 }finally{input.width=0;output.width=0}
}
