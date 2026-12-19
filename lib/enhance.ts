import type * as TF from '@tensorflow/tfjs-core';
import type * as Layers from '@tensorflow/tfjs-layers';
import type {BackgroundSource} from './background';
import {tonal,autoLevels,boxBlur,median,pixelate,deblurPixels,trainPalette,colorizePixels,validateSettings,validateImage,type Settings,type EditMode} from './enhance-formats';
const canvas=(w:number,h:number)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const ctx=(c:HTMLCanvasElement)=>c.getContext('2d',{willReadFrequently:true})!;
type TensorFlow=typeof TF&typeof Layers;
type TFWindow=Window&{tf?:TensorFlow};
let modelPromise:Promise<{tf:TensorFlow;model:Layers.LayersModel}>|null=null;
function script(name:string){return new Promise<void>((resolve,reject)=>{const node=document.createElement('script');node.src='/segmentation/'+name;const timer=setTimeout(()=>{node.remove();reject(Error('Local AI runtime loading timed out.'))},20000);node.onload=()=>{clearTimeout(timer);resolve()};node.onerror=()=>{clearTimeout(timer);node.remove();reject(Error('Cannot load local AI assets. Run npm ci and rebuild.'))};document.head.append(node)})}
function model(){if(modelPromise)return modelPromise;modelPromise=(async()=>{const win=window as TFWindow;if(!win.tf){await script('tf-core.min.js');await script('tf-backend-cpu.min.js');await script('tf-converter.min.js')}if(!win.tf?.loadLayersModel)await script('tf-layers.min.js');const tf=win.tf;if(!tf?.loadLayersModel)throw Error('Local TensorFlow.js layers runtime unavailable.');await tf.setBackend('cpu');await tf.ready();const model=await tf.loadLayersModel('/segmentation/esrgan-x2/model.json');return {tf,model}})().catch(e=>{modelPromise=null;throw e});return modelPromise}
let upscaling=false;
async function upscale(source:BackgroundSource,signal?:AbortSignal,progress?:(s:string)=>void){
 const {width:w,height:h}=source;if(w>256||h>256)throw Error('Neural 2× upscaling accepts images up to 256 × 256 pixels. Resize a larger image first.');if(upscaling)throw Error('Another neural upscale is running.');upscaling=true;const output=new Uint8ClampedArray(w*h*16);
 try{let timer:ReturnType<typeof setTimeout>|undefined;const {tf,model:net}=await Promise.race([model(),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error('Local neural model loading timed out.')),45000)})]).finally(()=>clearTimeout(timer));const data=source.data.data,tile=48,padding=10,total=Math.ceil(w/tile)*Math.ceil(h/tile);let done=0;
 for(let y=0;y<h;y+=tile)for(let x=0;x<w;x+=tile){if(signal?.aborted)throw Error('Cancelled.');progress?.('AI tile '+(++done)+' of '+total);await new Promise<void>(r=>setTimeout(r,0));const left=Math.max(0,x-padding),top=Math.max(0,y-padding),right=Math.min(w,x+tile+padding),bottom=Math.min(h,y+tile+padding),tw=right-left,th=bottom-top,values=new Float32Array(tw*th*3);
 for(let j=0;j<th;j++)for(let i=0;i<tw;i++){const src=((top+j)*w+left+i)*4,dest=(j*tw+i)*3;for(let c=0;c<3;c++)values[dest+c]=data[src+c]}
 const prediction=tf.tidy(()=>{const tensor=tf.tensor4d(values,[1,th,tw,3]);const out=net.predict(tensor);if(Array.isArray(out))throw Error('Unexpected neural model output.');if(out.shape[1]!==th*2||out.shape[2]!==tw*2||out.shape[3]!==3)throw Error('Unexpected neural output dimensions.');return out.dataSync().slice()});
 for(let j=0;j<Math.min(tile,h-y)*2;j++)for(let i=0;i<Math.min(tile,w-x)*2;i++){const p=((2*(y-top)+j)*tw*2+2*(x-left)+i)*3,dest=((y*2+j)*w*2+x*2+i)*4;for(let c=0;c<3;c++)output[dest+c]=prediction[p+c];output[dest+3]=data[((y+Math.floor(j/2))*w+x+Math.floor(i/2))*4+3]}
 }return {data:output,width:w*2,height:h*2};
 }finally{upscaling=false}
}
export type EditOutput={blob:Blob;width:number;height:number};
export async function editImage(source:BackgroundSource,mode:EditMode,s:Settings,reference:BackgroundSource|null,format:'png'|'jpeg'|'webp',quality:number,signal?:AbortSignal,progress?:(s:string)=>void):Promise<EditOutput>{
 let {width:w,height:h}=source,data=source.data.data.slice();validateImage(data,w,h);validateSettings(s);if(signal?.aborted)throw Error('Cancelled.');
 if(mode==='upscale'){const r=await upscale(source,signal,progress);data=r.data;w=r.width;h=r.height}
 else if(mode==='colorize'){if(!reference)throw Error('Choose a colour reference image first.');if(w*h>2_000_000)throw Error('Colourization is limited to 2 megapixels. Resize first.');progress?.('Learning reference colours…');await new Promise<void>(r=>setTimeout(r,0));const lookup=trainPalette(reference.data.data,reference.width,reference.height);progress?.('Applying learned colours…');data=await colorizePixels(data,w,h,lookup,s.amount,signal)}
 else if(mode==='deblur'){if(w*h>2_000_000)throw Error('Learned deblurring is limited to 2 megapixels. Resize first.');data=await deblurPixels(data,w,h,s.deblurLevel,s.amount,signal)}
 else if(mode==='auto'||mode==='lowlight'){data=autoLevels(data,s.amount,mode==='lowlight')}
 else{
  data=tonal(data,s,mode);
  if(s.noise){if(w*h>2_000_000)throw Error('Median noise removal is limited to 2 megapixels. Resize first.');data=await median(data,w,h,s.noise,signal)}
  if(s.blur)data=await boxBlur(data,w,h,s.blur,signal);
  if(s.sharpness){const blurred=await boxBlur(data,w,h,1,signal);for(let i=0;i<data.length;i+=4)for(let c=0;c<3;c++)data[i+c]=data[i+c]+s.sharpness*(data[i+c]-blurred[i+c]);}
  if(s.pixelate)data=await pixelate(data,w,h,s.pixelate,signal)
 }
 if(signal?.aborted)throw Error('Cancelled.');if(!['png','jpeg','webp'].includes(format)||!Number.isFinite(quality)||quality<.1||quality>1)throw Error('Invalid output format or quality.');
 const output=canvas(w,h);try{const c=ctx(output);c.putImageData(new ImageData(new Uint8ClampedArray(data),w,h),0,0);if(format==='jpeg'){c.globalCompositeOperation='destination-over';c.fillStyle='#fff';c.fillRect(0,0,w,h)}const mime='image/'+format;const blob=await new Promise<Blob>((resolve,reject)=>output.toBlob(b=>b&&b.type===mime?resolve(b):reject(Error('This browser cannot encode the selected format. Choose PNG.')),mime,quality));if(signal?.aborted)throw Error('Cancelled.');return {blob,width:w,height:h}}finally{output.width=0}
}
