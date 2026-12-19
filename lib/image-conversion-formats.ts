import {imageHeader,validateDimensions} from './image-compression-formats';
export type ConversionFormat='jpeg'|'png'|'webp'|'gif'|'heic'|'avif'|'svg'|'bmp'|'tiff'|'ico';
export type OutputFormat='jpg'|'jpeg'|'png'|'webp'|'avif'|'svg'|'ico';
export const conversionMime:Record<ConversionFormat,string>={jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',heic:'image/heic',avif:'image/avif',svg:'image/svg+xml',bmp:'image/bmp',tiff:'image/tiff',ico:'image/x-icon'};
export const conversionLimits={file:20*1024*1024,batch:100*1024*1024,files:20,base64:5*1024*1024,svg:8*1024*1024,output:150*1024*1024};
const pairs:readonly (readonly [ConversionFormat,OutputFormat])[]=[['jpeg','png'],['png','jpg'],['jpeg','jpg'],['jpeg','jpeg'],['jpeg','webp'],['webp','jpg'],['png','webp'],['webp','png'],['heic','jpg'],['heic','png'],['heic','webp'],['avif','jpg'],['avif','png'],['jpeg','avif'],['png','avif'],['svg','png'],['svg','jpg'],['png','svg'],['jpeg','svg'],['bmp','jpg'],['bmp','png'],['tiff','jpg'],['tiff','png'],['gif','jpg'],['gif','png'],['png','ico'],['jpeg','ico']];
export function conversionPair(op:number){return pairs[op-221]}
const asc=(b:Uint8Array,p:number,n:number)=>String.fromCharCode(...b.subarray(p,p+n));
const view=(b:Uint8Array)=>new DataView(b.buffer,b.byteOffset,b.byteLength);
export function detectFormat(b:Uint8Array):ConversionFormat{
 if(b.length<6)throw Error('Invalid or empty image.');
 if(b[0]===255&&b[1]===216)return 'jpeg';
 if(b[0]===137&&asc(b,1,3)==='PNG')return 'png';
 if(asc(b,0,4)==='RIFF'&&asc(b,8,4)==='WEBP')return 'webp';
 if(['GIF87a','GIF89a'].includes(asc(b,0,6)))return 'gif';
 if(asc(b,0,2)==='BM')return 'bmp';
 if(asc(b,0,4)==='II*\0'||asc(b,0,4)==='MM\0*')return 'tiff';
 if(b[0]===0&&b[1]===0&&b[2]===1&&b[3]===0)return 'ico';
 if(asc(b,4,4)==='ftyp'&&b.length>=16){const len=view(b).getUint32(0);if(len<16||len>b.length)throw Error('Invalid ISO image container.');const brands=[asc(b,8,4)];for(let i=16;i+4<=Math.min(len,4096);i+=4)brands.push(asc(b,i,4));if(brands.includes('avif')||brands.includes('avis'))return 'avif';if(brands.some(x=>['heic','heix','hevc','hevx','heim','heis','hevm','hevs','mif1','msf1'].includes(x)))return 'heic';}
 const start=new TextDecoder().decode(b.subarray(0,Math.min(b.length,4096))).replace(/^\uFEFF/,'').trimStart();if(/^<svg(?:\s|>)/i.test(start)||/^(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg(?:\s|>)/i.test(start))return 'svg';
 throw Error('Unsupported or invalid image format.');
}
export function imageBounds(b:Uint8Array,format:ConversionFormat){if(['jpeg','png','webp','gif'].includes(format))return imageHeader(b);const d=view(b);if(format==='bmp'){if(b.length<26)throw Error('Invalid BMP.');const dib=d.getUint32(14,true);const width=dib===12?d.getUint16(18,true):d.getInt32(18,true),height=dib===12?d.getUint16(20,true):Math.abs(d.getInt32(22,true));validateDimensions(width,height);return {width,height};}
 if(format==='heic'||format==='avif'){let largest:{width:number;height:number}|null=null,count=0,total=0;for(let i=4;i+16<=b.length;i++){if(b[i]!==105||asc(b,i,4)!=='ispe')continue;const size=d.getUint32(i-4);if(size<20||i-4+size>b.length)continue;const width=d.getUint32(i+8),height=d.getUint32(i+12);validateDimensions(width,height);count++;total+=width*height;if(count>100||total>64_000_000)throw Error('Image container exceeds the supported item limits.');if(!largest||width*height>largest.width*largest.height)largest={width,height};}if(!largest)throw Error('Missing supported image dimensions in HEIC/AVIF container.');return largest;}
 if(format==='ico'){const count=d.getUint16(4,true);if(!count||count>32||6+count*16>b.length)throw Error('Invalid ICO directory.');let largest={width:0,height:0};for(let i=0;i<count;i++){const p=6+i*16,w=b[p]||256,h=b[p+1]||256,size=d.getUint32(p+8,true),offset=d.getUint32(p+12,true);if(!size||offset<6+16*count||offset+size>b.length)throw Error('Invalid ICO image entry.');if(w*h>largest.width*largest.height)largest={width:w,height:h};}return largest;}
 return null;
}
export function base64Encode(b:Uint8Array){let s='';for(let i=0;i<b.length;i+=16384)s+=String.fromCharCode(...b.subarray(i,i+16384));return btoa(s);}
export function base64Decode(input:string){if(input.length>conversionLimits.base64*1.5)throw Error('Base64 text exceeds the 5 MB decoded limit.');const m=input.trim().match(/^data:([^;,]+);base64,/i),raw=(m?input.trim().slice(m[0].length):input).replace(/\s/g,'');if(!raw||! /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(raw))throw Error('Invalid Base64. Paste standard padded Base64 or an image data URI.');if(raw.length>Math.ceil(conversionLimits.base64/3)*4)throw Error('Decoded image exceeds 5 MB.');const bytes=Uint8Array.from(atob(raw),v=>v.charCodeAt(0)),format=detectFormat(bytes);if(bytes.length>conversionLimits.base64)throw Error('Decoded image exceeds 5 MB.');if(m){const mime=m[1].toLowerCase();if(mime!==conversionMime[format]&&!(format==='heic'&&mime==='image/heif')&&!(format==='ico'&&mime==='image/vnd.microsoft.icon'))throw Error('Data URI MIME does not match the image content.');}return {bytes,format};}
export function wrapRasterSvg(bytes:Uint8Array,format:'jpeg'|'png',width:number,height:number){validateDimensions(width,height);return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'"><image width="'+width+'" height="'+height+'" href="data:'+conversionMime[format]+';base64,'+base64Encode(bytes)+'"/></svg>'}
export function makeIco(images:{size:number;png:Uint8Array}[]){if(!images.length||images.length>16)throw Error('Select at least one icon size.');const offset=6+images.length*16,out=new Uint8Array(offset+images.reduce((n,i)=>n+i.png.length,0)),d=view(out);d.setUint16(2,1,true);d.setUint16(4,images.length,true);let position=offset;for(const [i,img] of images.entries()){const p=6+i*16;if(![16,24,32,48,64,128,256].includes(img.size))throw Error('Unsupported icon size.');const h=imageHeader(img.png);if(h.format!=='png'||h.width!==img.size||h.height!==img.size)throw Error('Invalid icon PNG dimensions.');out[p]=out[p+1]=img.size%256;d.setUint16(p+4,1,true);d.setUint16(p+6,32,true);d.setUint32(p+8,img.png.length,true);d.setUint32(p+12,position,true);out.set(img.png,position);position+=img.png.length;}return out}
export const outputMime=(format:OutputFormat)=>format==='jpg'||format==='jpeg'?'image/jpeg':conversionMime[format];
export const safeStem=(name:string)=>(name.replace(/\.[^.]+$/,'').replace(/[\\/\x00-\x1f<>:"|?*]/g,'_').slice(0,100)||'image');
