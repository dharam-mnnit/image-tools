export type ImageFormat='jpeg'|'png'|'webp'|'gif';
export const imageMime:Record<ImageFormat,string>={jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif'};
export const imageLimits={file:20*1024*1024,batch:100*1024*1024,files:20,pixels:16_000_000,side:8192,gifPixels:12_000_000,frames:200};
export const targets=[5,10,15,20,25,30,40,50,60,75,100,150,200,250,300,500,1024];
export function targetFor(op:number){return op>=177&&op<=193?targets[op-177]:null;}
export function formatFor(op:number):ImageFormat|null{return ({172:'jpeg',173:'jpeg',174:'png',175:'webp',176:'gif'} as Record<number,ImageFormat>)[op]||null;}
export function targetBytes(kb:number){if(!Number.isFinite(kb)||kb<1||kb>20480)throw Error('Enter a target between 1 and 20,480 KB.');return Math.floor(kb*1024);}
export function byteLabel(n:number){return n>=1048576?(n/1048576).toFixed(2)+' MB':(n/1024).toFixed(2)+' KB';}
export function reduction(before:number,after:number){return before?100*(before-after)/before:0;}
export function outputName(name:string,format:ImageFormat){return (name.replace(/\.[^.]+$/,'').replace(/[\\/\x00-\x1f<>:"|?*]/g,'_').slice(0,120)||'image')+'-compressed.'+(format==='jpeg'?'jpg':format);}
export function fitDimensions(w:number,h:number,scale:number){const s=Math.min(1,Math.max(0,scale));return {width:Math.max(1,Math.round(w*s)),height:Math.max(1,Math.round(h*s))};}
export function validateDimensions(w:number,h:number){if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>imageLimits.side||h>imageLimits.side||w*h>imageLimits.pixels)throw Error('Image dimensions exceed the limit of 8,192 pixels per side or 16 megapixels.');}
const str=(b:Uint8Array,o:number,n:number)=>String.fromCharCode(...b.subarray(o,o+n));
export type ImageHeader={format:ImageFormat;width:number;height:number;animated:boolean};
export function imageHeader(b:Uint8Array):ImageHeader{
 const d=new DataView(b.buffer,b.byteOffset,b.byteLength);let format:ImageFormat|undefined,width=0,height=0,animated=false;
 if(b.length>=33&&b[0]===137&&str(b,1,3)==='PNG'&&b[4]===13&&b[5]===10&&b[6]===26&&b[7]===10&&str(b,12,4)==='IHDR'){format='png';width=d.getUint32(16);height=d.getUint32(20);for(let i=8;i+12<=b.length;){const len=d.getUint32(i),type=str(b,i+4,4);if(len>b.length-i-12)throw Error('Invalid PNG chunk.');if(type==='acTL')animated=true;if(type==='IEND')break;i+=len+12;}}
 else if(b.length>=13&&['GIF87a','GIF89a'].includes(str(b,0,6))){format='gif';width=d.getUint16(6,true);height=d.getUint16(8,true);}
 else if(b.length>=12&&b[0]===255&&b[1]===216){format='jpeg';let i=2;while(i+4<=b.length){if(b[i++]!==255)break;while(i<b.length&&b[i]===255)i++;const marker=b[i++];if(marker===0xd9||marker===0xda)break;if(marker===0x01||(marker>=0xd0&&marker<=0xd7))continue;if(i+2>b.length)break;const len=d.getUint16(i);if(len<2||i+len>b.length)break;if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)&&len>=8){height=d.getUint16(i+3);width=d.getUint16(i+5);break;}i+=len;}}
 else if(b.length>=30&&str(b,0,4)==='RIFF'&&str(b,8,4)==='WEBP'){format='webp';let i=12;while(i+8<=b.length){const type=str(b,i,4),len=d.getUint32(i+4,true),p=i+8;if(len>b.length-p)throw Error('Invalid WebP chunk.');if(type==='VP8X'&&len>=10){animated=!!(b[p]&2);width=1+b[p+4]+(b[p+5]<<8)+(b[p+6]<<16);height=1+b[p+7]+(b[p+8]<<8)+(b[p+9]<<16);}else if(type==='VP8L'&&len>=5&&b[p]===0x2f&&!width){const bits=d.getUint32(p+1,true);width=(bits&0x3fff)+1;height=((bits>>>14)&0x3fff)+1;}else if(type==='VP8 '&&len>=10&&!width&&b[p+3]===0x9d&&b[p+4]===1&&b[p+5]===0x2a){width=d.getUint16(p+6,true)&0x3fff;height=d.getUint16(p+8,true)&0x3fff;}if(type==='ANIM'||type==='ANMF')animated=true;i=p+len+(len%2);}}
 if(!format||!width||!height)throw Error('Choose a valid JPG, JPEG, PNG, WebP or GIF image.');
 validateDimensions(width,height);if(animated&&format!=='gif')throw Error('Animated PNG and WebP are not supported. Use GIF for animation or select a still image.');
 return {format,width,height,animated};
}
export function qualitySteps(quality:number,target:boolean){if(!Number.isFinite(quality)||quality<10||quality>100)throw Error('Quality must be between 10 and 100.');return target?[quality,...[80,65,50,35,20,10].filter(q=>q<quality)]:[quality];}
export function nextScale(scale:number,bytes:number,target:number){return scale*Math.min(.85,Math.max(.25,Math.sqrt(target/Math.max(bytes,1))*.9));}
