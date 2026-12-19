export type Color=[number,number,number];
export type MaskMode='person'|'edge'|'all'|'green'|'signature'|'alpha'|'manual';
export type Backdrop='transparent'|'solid'|'image'|'gradient'|'blur';
export type BackgroundConfig={mode:MaskMode;backdrop:Backdrop;key:string;color:string;second:string};
export const backgroundConfigs:BackgroundConfig[]=[
 {mode:'person',backdrop:'transparent',key:'#ffffff',color:'#ffffff',second:'#2563eb'},
 {mode:'person',backdrop:'transparent',key:'#ffffff',color:'#ffffff',second:'#2563eb'},
 {mode:'edge',backdrop:'transparent',key:'#ffffff',color:'#ffffff',second:'#2563eb'},
 {mode:'all',backdrop:'transparent',key:'#ffffff',color:'#ffffff',second:'#2563eb'},
 {mode:'signature',backdrop:'transparent',key:'#ffffff',color:'#ffffff',second:'#2563eb'},
 {mode:'all',backdrop:'transparent',key:'#ffffff',color:'#ffffff',second:'#2563eb'},
 {mode:'all',backdrop:'transparent',key:'#000000',color:'#ffffff',second:'#2563eb'},
 {mode:'green',backdrop:'transparent',key:'#00ff00',color:'#ffffff',second:'#2563eb'},
 {mode:'edge',backdrop:'solid',key:'#ffffff',color:'#cce3ff',second:'#2563eb'},
 ...['#ffffff','#000000','#2563eb','#dc2626','#f6c453'].map(color=>({mode:'alpha' as const,backdrop:'solid' as const,key:'#ffffff',color,second:'#2563eb'})),
 {mode:'alpha',backdrop:'image',key:'#ffffff',color:'#ffffff',second:'#2563eb'},
 {mode:'alpha',backdrop:'gradient',key:'#ffffff',color:'#f6c453',second:'#2563eb'},
 {mode:'person',backdrop:'blur',key:'#ffffff',color:'#ffffff',second:'#2563eb'},
 {mode:'edge',backdrop:'transparent',key:'#ffffff',color:'#ffffff',second:'#2563eb'},
 {mode:'manual',backdrop:'transparent',key:'#ffffff',color:'#ffffff',second:'#2563eb'},
 {mode:'edge',backdrop:'transparent',key:'#ffffff',color:'#ffffff',second:'#2563eb'}
];
export const backgroundConfig=(op:number)=>backgroundConfigs[op-311];
export function rgbHex(hex:string):Color{if(!/^#[0-9a-f]{6}$/i.test(hex))throw Error('Invalid colour.');return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)) as Color}
export const toHex=(rgb:Color)=>'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('');
export function validateMask(data:Uint8ClampedArray,w:number,h:number){if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>8_000_000||data.length!==w*h*4)throw Error('Invalid image or mask; limit is 8 megapixels.')}
const clamp=(n:number)=>Math.min(255,Math.max(0,n));
/** All masks express retained foreground opacity, independently of original alpha. */
export function colorMask(data:Uint8ClampedArray,w:number,h:number,mode:MaskMode,key:Color,tolerance:number,softness:number){
 validateMask(data,w,h);if(!Number.isFinite(tolerance)||tolerance<0||tolerance>300||!Number.isFinite(softness)||softness<0||softness>100)throw Error('Invalid mask tolerance or softness.');
 const count=w*h,m=new Uint8ClampedArray(count).fill(255);
 if(mode==='alpha'||mode==='manual')return m;
 if(mode==='person')throw Error('Person mask requires the local model.');
 const opacity=(i:number)=>{const p=i*4;if(data[p+3]===0)return 0;const r=data[p],g=data[p+1],b=data[p+2];if(mode==='signature'){const lum=.299*r+.587*g+.114*b;const cut=255-tolerance;return clamp((cut-lum)*255/Math.max(1,softness||20));}
 if(mode==='green'){const strength=g-Math.max(r,b);const distance=Math.hypot(r-key[0],g-key[1],b-key[2]);if(strength<15&&distance>tolerance)return 255;return clamp((distance-tolerance)*255/Math.max(1,softness));}
 const d=Math.hypot(r-key[0],g-key[1],b-key[2]);return clamp((d-tolerance)*255/Math.max(1,softness));};
 if(mode!=='edge'){for(let i=0;i<count;i++)m[i]=opacity(i);return m;}
 const seen=new Uint8Array(count),queue=new Int32Array(count);let head=0,tail=0;
 const push=(i:number)=>{if(seen[i])return;seen[i]=1;const a=opacity(i);if(a>=255)return;m[i]=a;queue[tail++]=i};
 for(let x=0;x<w;x++){push(x);push((h-1)*w+x)}for(let y=0;y<h;y++){push(y*w);push(y*w+w-1)}
 while(head<tail){const i=queue[head++],x=i%w,y=Math.floor(i/w);if(x)push(i-1);if(x<w-1)push(i+1);if(y)push(i-w);if(y<h-1)push(i+w)}
 return m;
}
export function applyMask(data:Uint8ClampedArray,mask:Uint8ClampedArray,despill=false){if(data.length!==mask.length*4)throw Error('Mask size does not match image.');const out=data.slice();for(let i=0;i<mask.length;i++){const p=i*4;out[p+3]=Math.round(data[p+3]*mask[i]/255);if(despill&&mask[i]<255)out[p+1]=Math.min(out[p+1],Math.max(out[p],out[p+2]));}return out}
export function brushStroke(mask:Uint8ClampedArray,w:number,h:number,from:{x:number;y:number},to:{x:number;y:number},radius:number,restore:boolean){if(mask.length!==w*h||radius<1||!Number.isFinite(radius))throw Error('Invalid brush.');const dx=to.x-from.x,dy=to.y-from.y,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/Math.max(1,radius/3)));for(let i=0;i<=steps;i++){const cx=from.x+dx*i/steps,cy=from.y+dy*i/steps;for(let y=Math.max(0,Math.floor(cy-radius));y<=Math.min(h-1,Math.ceil(cy+radius));y++)for(let x=Math.max(0,Math.floor(cx-radius));x<=Math.min(w-1,Math.ceil(cx+radius));x++)if((x-cx)**2+(y-cy)**2<=radius**2)mask[y*w+x]=restore?255:0;}}
export function maskStats(mask:Uint8ClampedArray){let transparent=0,partial=0;for(const a of mask){if(a===0)transparent++;else if(a<255)partial++}return {transparent,partial,total:mask.length}}
