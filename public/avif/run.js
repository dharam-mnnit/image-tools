import factory from './avif_enc.js';
let codec;
self.onmessage=async ({data})=>{
 try{
  codec??=await factory({noInitialRun:true,locateFile:()=>new URL('./avif_enc.wasm',import.meta.url).href});
  const result=codec.encode(new Uint8Array(data.rgba),data.width,data.height,{quality:data.quality,qualityAlpha:100,denoiseLevel:0,tileRowsLog2:0,tileColsLog2:0,speed:7,subsample:1,chromaDeltaQ:false,sharpness:0,enableSharpYUV:false,tune:0,bitDepth:8});
  if(!result)throw Error('AVIF encoding failed.');
  const out=result.slice().buffer;self.postMessage({bytes:out},[out]);
 }catch(e){self.postMessage({error:e instanceof Error?e.message:String(e)})}
};
