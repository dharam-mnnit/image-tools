import {FFmpeg} from '@ffmpeg/ffmpeg';
import JSZip from 'jszip';
import {type VideoOptions,type Probe,inspectProbe,range,splitRanges,fitFilter,outputSize,atempo,cropFilter,targetBitrate,videoMime} from './video-formats';
export type VideoResult={name:string;blob:Blob;message?:string};
const inputs=(name:string)=>['-protocol_whitelist','file,pipe','-i',name];
const map=['-map','0:v:0','-map','0:a:0?','-sn','-dn'];
const videoExt=/\.(mp4|webm|mov|avi|mkv|mpeg|mpg|3gp|flv|gif|m4v|wmv|ts|ogv)$/i;
const audioExt=/\.(mp3|wav|aac|m4a|ogg|opus|flac|webm|mp4)$/i;
const safeScale="scale=w='min(1920,iw)':h='min(1080,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1";
const enc=(ext:string,q:number)=>ext==='webm'?['-c:v','libvpx','-b:v','500k','-crf',String(Math.max(15,Math.min(50,q+5))),'-deadline','realtime','-cpu-used','6','-c:a','libopus','-b:a','64k']:['-c:v','libx264','-preset','ultrafast','-crf',String(q),'-pix_fmt','yuv420p','-c:a','aac','-b:a','96k','-movflags','+faststart'];
const json=(v:unknown)=>new Blob([JSON.stringify(v,null,2)],{type:'application/json'});
function valid(o:VideoOptions){if(!Number.isInteger(o.quality)||o.quality<18||o.quality>40||!Number.isInteger(o.fps)||o.fps<1||o.fps>30)throw Error('Choose quality 18–40 and frame rate 1–30.')}
async function overlayFile(o:VideoOptions,w:number,h:number,logo?:File){
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d')!;if(logo){if(!/\.(png|jpe?g|webp)$/i.test(logo.name)||logo.size>5*1024*1024)throw Error('Choose a PNG, JPEG or WebP logo up to 5 MB.');const im=await createImageBitmap(logo);try{const scale=Math.min(w*.25/im.width,h*.25/im.height);const iw=im.width*scale,ih=im.height*scale;g.globalAlpha=.85;g.drawImage(im,w-iw-12,o.position==='top'?12:o.position==='center'?(h-ih)/2:h-ih-12,iw,ih)}finally{im.close()}}
 else{if(!o.text.trim()||o.text.length>200)throw Error('Enter 1–200 text characters.');g.font='bold '+Math.max(14,Math.round(Math.min(w,h)/12))+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=o.color;g.strokeStyle='#222';g.lineWidth=3;const y=o.position==='top'?h*.15:o.position==='center'?h*.5:h*.85;g.strokeText(o.text,w/2,y,w*.9);g.fillText(o.text,w/2,y,w*.9)}
 const blob=await new Promise<Blob>((res,rej)=>c.toBlob(b=>b?res(b):rej(Error('Overlay generation failed.')),'image/png'));c.width=0;return new Uint8Array(await blob.arrayBuffer());
}
export class VideoEngine{
 private ff=new FFmpeg();private logs:string[]=[];private disposed=false;
 cancel(){this.disposed=true;this.ff.terminate()}
 async run(op:number,files:File[],o:VideoOptions,extra:File|undefined,onStatus:(s:string,p?:number)=>void):Promise<VideoResult>{
  valid(o);if(!files.length||files.length>(op===525?5:1)||files.some(f=>!videoExt.test(f.name)||!f.size)||files.reduce((n,f)=>n+f.size,0)+(extra?.size||0)>100*1024*1024)throw Error('Select supported media (100 MB combined, up to 5 videos for merge).');if(op===525&&files.length<2)throw Error('Choose at least two videos.');
  this.ff.on('log',({message})=>{this.logs.push(message);if(this.logs.length>15)this.logs.shift()});this.ff.on('progress',({progress})=>onStatus('Processing locally…',Math.max(0,Math.min(.98,progress))));
  let timer:ReturnType<typeof setTimeout>|undefined;
  const check=()=>{if(this.disposed)throw Error('Cancelled.')};
  const exec=async(args:string[])=>{check();this.logs=[];if(await this.ff.exec(args,120000)!==0)throw Error('Media processing failed. '+this.logs.slice(-4).join(' ').slice(0,700));check()};
  const probe=async(name:string)=>{check();try{await this.ff.deleteFile('probe.json')}catch{};await this.ff.ffprobe(['-v','error','-protocol_whitelist','file,pipe','-show_format','-show_streams','-of','json','-o','probe.json',name],30000);try{const p=JSON.parse(String(await this.ff.readFile('probe.json','utf8'))) as Probe;if(!Array.isArray(p.streams)||!p.streams.length)throw Error('No streams');return p}catch{throw Error('Could not inspect this media. '+this.logs.slice(-2).join(' ').slice(0,300))}};
  const read=async(name:string)=>{const b=await this.ff.readFile(name);if(typeof b==='string'||!b.length)throw Error('No output was generated.');if(b.length>100*1024*1024)throw Error('Output exceeds 100 MB.');return new Blob([new Uint8Array(b).buffer],{type:videoMime[name.split('.').pop()!]||'application/octet-stream'})};
  const result=async(name:string,message?:string)=>({name,blob:await read(name),message});
  const zip=async(names:string[],name:string)=>{const z=new JSZip();let sum=0;for(const n of names){const b=await read(n);sum+=b.size;if(sum>100*1024*1024)throw Error('ZIP exceeds 100 MB uncompressed.');z.file(n,await b.arrayBuffer())}return {name,blob:await z.generateAsync({type:'blob'})}};
  try{
   onStatus('Loading local video engine (about 32 MB on first use)…');const base=location.origin+'/ffmpeg/';
   timer=setTimeout(()=>this.cancel(),60000);await this.ff.load({classWorkerURL:base+'worker.js',coreURL:base+'ffmpeg-core.js',wasmURL:base+'ffmpeg-core.wasm'});clearTimeout(timer);check();
   const names=files.map((f,i)=>'input'+i+'.'+f.name.split('.').pop()!.toLowerCase());const probes:Probe[]=[];for(let i=0;i<files.length;i++){check();await this.ff.writeFile(names[i],new Uint8Array(await files[i].arrayBuffer()));probes.push(await probe(names[i]))}
   const infos=probes.map(inspectProbe),v=infos[0],name=names[0],dur=v.duration;
   const standard=async(ext='mp4',vf=safeScale,additional:string[]=[],args=inputs(name),audioFilter?:string,out='output.'+ext)=>{await exec([...args,...map,'-vf',vf,...(audioFilter&&v.audio?['-af',audioFilter]:[]),...enc(ext,o.quality),'-threads','1',...additional,out]);return await result(out)};
   onStatus('Processing locally…',0);
   if(op===549)return {name:'video-metadata.json',blob:json(probes[0]),message:'Container and stream metadata inspection. Embedded or visible private information may not be listed.'};
   if(op===501||op===511){if(dur>60)throw Error('Animated output accepts clips up to 60 seconds.');const [w]=outputSize(o.width,o.height),filter='fps='+o.fps+',scale='+w+':-2:flags=lanczos';if(op===501){await exec([...inputs(name),'-vf',filter+',split[a][b];[a]palettegen[p];[b][p]paletteuse','-loop','0','-an','output.gif']);return await result('output.gif')}await exec([...inputs(name),'-vf',filter,'-c:v','libwebp_anim','-loop','0','-an','output.webp']);return await result('output.webp')}
   if(op===512){if(Math.ceil(dur*o.fps)>200)throw Error('PNG sequence limited to 200 frames; lower FPS or trim video.');await exec([...inputs(name),'-vf','fps='+o.fps+','+safeScale,'-frames:v','200','frame-%04d.png']);const all=(await this.ff.listDir('/')).map(e=>e.name).filter(n=>/^frame-\d+\.png$/.test(n)).sort();if(!all.length)throw Error('No frames generated.');return await zip(all,'video-frames.zip')}
   if(op>=502&&op<=510)return await standard(op===503?'webm':'mp4',safeScale,['-r',String(o.fps)]);
   if(op>=513&&op<=521){const ext=op===515?'webm':op===516?'mov':'mp4';const [w,h]=outputSize(o.width,o.height);const filter='scale=w='+w+':h='+h+':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1';if(op<=516)return await standard(ext,filter,['-r',String(o.fps)]);const target=Math.round(o.targetMB*1024*1024);let bitrate=targetBitrate(target,dur,v.audio);let best:VideoResult|undefined;for(let i=0;i<3;i++){onStatus('Target encoding attempt '+(i+1)+' of 3…',0);await exec([...inputs(name),...map,'-vf',filter,'-r',String(o.fps),'-c:v','libx264','-preset','ultrafast','-pix_fmt','yuv420p','-b:v',bitrate+'k','-maxrate',bitrate+'k','-bufsize',bitrate+'k','-c:a','aac','-b:a','64k','-threads','1','output.mp4']);const r=await result('output.mp4');if(!best||r.blob.size<best.blob.size)best=r;if(r.blob.size<=target)return {...r,message:'Target met: '+r.blob.size+' bytes.'};bitrate=Math.max(25,Math.floor(bitrate*.8*target/r.blob.size))}return {...best!,message:'Target not met. Smallest actual output: '+best!.blob.size+' bytes.'}}
   if(op===522){const [s,e]=range(o.start,o.end,dur);return await standard('mp4',safeScale,['-ss',String(s),'-t',String(e-s)])}
   // Normalize each clip to identical dimensions, rate, and audio track, then concatenate losslessly.
   const join=async(parts:{file:string;info:typeof v;start:number;end:number}[])=>{
     const [w,h]=outputSize(o.width,o.height),normalized:string[]=[];
     for(let i=0;i<parts.length;i++){const p=parts[i],out='part'+i+'.mp4';const audio=p.info.audio?[]:['-f','lavfi','-i','anullsrc=r=44100:cl=stereo'];await exec([...inputs(p.file),...audio,'-ss',String(p.start),'-t',String(p.end-p.start),'-map','0:v:0','-map',p.info.audio?'0:a:0':'1:a:0','-vf',fitFilter(w,h,'contain'),'-r',String(o.fps),'-af','apad','-ar','44100','-ac','2',...enc('mp4',o.quality),'-threads','1',out]);normalized.push(out)}
     await this.ff.writeFile('concat.txt',new TextEncoder().encode(normalized.map(n=>"file '"+n+"'").join('\n')));await exec(['-f','concat','-safe','1','-i','concat.txt','-c','copy','output.mp4']);return await result('output.mp4')
   };
   if(op===523){const [s,e]=range(o.start,o.end,dur);const parts=[...(s>.02?[{file:name,info:v,start:0,end:s}]:[]),...(dur-e>.02?[{file:name,info:v,start:e,end:dur}]:[])];if(!parts.length)throw Error('Cut would remove the entire video.');return await join(parts)}
   if(op===524){const ranges=splitRanges(dur,o.split),outputs:string[]=[];for(let i=0;i<ranges.length;i++){const [s,e]=ranges[i];const out='clip-'+String(i+1).padStart(2,'0')+'.mp4';await standard('mp4',safeScale,['-ss',String(s),'-t',String(e-s)],inputs(name),undefined,out);outputs.push(out)}return await zip(outputs,'video-clips.zip')}
   if(op===525){if(infos.reduce((s,x)=>s+x.duration,0)>180)throw Error('Combined duration limited to 180 seconds.');return await join(names.map((file,i)=>({file,info:infos[i],start:0,end:infos[i].duration})))}
   if(op===526)return await standard('mp4',cropFilter(o,v.width,v.height)+','+safeScale);
   if(op===527)return await standard('mp4',(o.angle===90?'transpose=1':o.angle===270?'transpose=2':'hflip,vflip')+','+safeScale);
   if(op===528)return await standard('mp4',(o.flip==='horizontal'?'hflip':'vflip')+','+safeScale);
   if(op===529){if(dur>20||v.width*v.height>1280*720)throw Error('Reverse is limited to 20 seconds and 720p to protect memory.');return await standard('mp4','reverse,'+safeScale,[],inputs(name),'areverse')}
   if(op>=530&&op<=532){const speed=o.speed;if(op===531&&speed>1||op===532&&speed<1)throw Error('Choose a slower speed for slow motion or a faster speed for time-lapse.');if(dur/speed>180)throw Error('Result exceeds 180 seconds.');return await standard('mp4','setpts=PTS/'+speed+','+safeScale,['-r',String(o.fps)],inputs(name),atempo(speed))}
   if(op===533){if(!Number.isInteger(o.loops)||o.loops<2||o.loops>10||dur*o.loops>180)throw Error('Choose 2–10 loops, up to 180 seconds.');return await standard('mp4',safeScale,[],['-stream_loop',String(o.loops-1),...inputs(name)])}
   if(op>=534&&op<=540)return await standard('mp4',fitFilter(o.width,o.height,o.fit),['-r',String(o.fps)]);
   if(op===541||op===542){if(!v.audio)throw Error('No audio track in this video.');const ext=op===541?'mp3':'wav';await exec([...inputs(name),'-map','0:a:0','-vn','-c:a',op===541?'libmp3lame':'pcm_s16le',...(op===541?['-b:a','128k']:[]),'output.'+ext]);return await result('output.'+ext)}
   if(op===543)return await standard('mp4',safeScale,['-an']);
   if(op===544){if(!extra||!audioExt.test(extra.name))throw Error('Select a supported audio file.');if(!Number.isFinite(o.volume)||o.volume<0||o.volume>2)throw Error('Volume must be from 0 to 2.');await this.ff.writeFile('audio.'+extra.name.split('.').pop(),new Uint8Array(await extra.arrayBuffer()));await exec([...inputs(name),...inputs('audio.'+extra.name.split('.').pop()),'-map','0:v:0','-map','1:a:0','-vf',safeScale,'-af','volume='+o.volume+',apad','-t',String(dur),...enc('mp4',o.quality),'-threads','1','output.mp4']);return await result('output.mp4')}
   if(op===545||op===546){if(!Number.isFinite(o.start)||o.start<0||o.start>=dur)throw Error('Choose a frame time inside the clip.');await exec([...inputs(name),'-ss',String(o.start),'-vf',op===546?'scale=480:-2':safeScale,'-frames:v','1','output.png']);return await result('output.png')}
   if(op===547||op===548){if(op===548&&!extra)throw Error('Choose a watermark image.');const w=Math.min(1920,v.width),h=Math.min(1080,v.height),scale=Math.min(w/v.width,h/v.height);const ow=Math.max(2,Math.floor(v.width*scale/2)*2),oh=Math.max(2,Math.floor(v.height*scale/2)*2);await this.ff.writeFile('overlay.png',await overlayFile(o,ow,oh,op===548?extra:undefined));await exec([...inputs(name),...inputs('overlay.png'),'-filter_complex','[0:v]scale='+ow+':'+oh+',setsar=1[base];[base][1:v]overlay=0:0[v]','-map','[v]','-map','0:a:0?',...enc('mp4',o.quality),'-threads','1','output.mp4']);return await result('output.mp4')}
   if(op===550)return await standard('mp4',safeScale,['-map_metadata','-1','-map_metadata:s','-1','-map_chapters','-1'],inputs(name),undefined,'metadata-cleaned.mp4');
   throw Error('Unknown operation.');
  }catch(e){throw Error(this.disposed?'Cancelled or engine load timed out.':e instanceof Error?e.message:String(e))}
  finally{clearTimeout(timer);this.cancel()}
 }
}
