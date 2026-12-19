export type Size={name:string;width:number;height:number};
const size=(name:string,width:number,height:number):Size=>({name,width,height});
type Guide='circle'|'youtube'|'reel'|'story'|'none';
export type SocialConfig={sizes:Size[];maker:boolean;guide:Guide;note:string;format:'png'|'jpeg'|'webp'};
const square=(w:number)=>size(w+' × '+w+' square',w,w);
const thumb=[size('HD · 1280 × 720',1280,720),size('Full HD · 1920 × 1080',1920,1080),size('4K · 3840 × 2160',3840,2160)];
export const socialConfigs:SocialConfig[]=[
 {sizes:[square(1080),size('Portrait 4:5 · 1080 × 1350',1080,1350),size('Portrait 3:4 · 1080 × 1440',1080,1440),size('Landscape · 1080 × 566',1080,566)],maker:false,guide:'none',note:'Choose a post ratio for your design; verify the actual upload crop.',format:'jpeg'},
 {sizes:[size('Vertical 9:16 · 1080 × 1920',1080,1920)],maker:false,guide:'story',note:'The guide is an approximate central content zone; story interface overlays vary.',format:'jpeg'},
 {sizes:[size('Vertical 9:16 · 1080 × 1920',1080,1920)],maker:true,guide:'reel',note:'Preview the central 3:4 area as a design aid; grid and reel crops may vary.',format:'jpeg'},
 {sizes:thumb,maker:true,guide:'none',note:'Choose an HD, Full HD or 4K 16:9 thumbnail. 4K is a larger export, not an AI enhancement.',format:'jpeg'},
 {sizes:thumb,maker:false,guide:'none',note:'Choose an HD, Full HD or 4K 16:9 thumbnail; upscaling does not recover missing detail.',format:'jpeg'},
 {sizes:[size('TV · 2560 × 1440',2560,1440),size('Minimum · 2048 × 1152',2048,1152)],maker:true,guide:'youtube',note:'The central guide approximates YouTube’s text and logo safe area. Banner cropping varies by device.',format:'jpeg'},
 {sizes:[size('Page cover · 851 × 315',851,315),size('Alternate · 820 × 312',820,312)],maker:false,guide:'none',note:'Page and profile crops vary by device; inspect the platform preview.',format:'jpeg'},
 {sizes:[square(400),square(800)],maker:false,guide:'circle',note:'Square export; circle guide simulates a possible profile crop.',format:'jpeg'},
 {sizes:[square(400),square(800)],maker:false,guide:'circle',note:'Square export; circle guide simulates a possible profile crop.',format:'jpeg'},
 {sizes:[size('Profile banner · 1584 × 396',1584,396)],maker:false,guide:'none',note:'Keep important content clear of the profile photo overlay.',format:'jpeg'},
 {sizes:[square(640),square(1080)],maker:false,guide:'circle',note:'Editable design sizes, not a guaranteed upload requirement.',format:'jpeg'},
 {sizes:[square(512)],maker:false,guide:'none',note:'Static WebP sticker asset only. Transparent padding and optional simple edge-colour removal. Import into a sticker app or WhatsApp workflow separately.',format:'webp'},
 {sizes:[size('Header · 1500 × 500',1500,500)],maker:false,guide:'none',note:'Header crop varies by device and profile overlay.',format:'jpeg'},
 {sizes:[size('Standard Pin · 1000 × 1500',1000,1500),square(1000)],maker:false,guide:'none',note:'Standard 2:3 design and square alternative.',format:'jpeg'},
 {sizes:[square(1080),square(400),square(800)],maker:true,guide:'circle',note:'Choose a square profile picture or an actual circular transparent cutout.',format:'png'}
];
export function socialConfig(op:number){const c=socialConfigs[op-396];if(!c)throw Error('Unknown social image tool.');return c}
export type Fit='cover'|'contain'|'stretch';
export type SocialOptions={preset:number;fit:Fit;zoom:number;focusX:number;focusY:number;background:'solid'|'gradient'|'transparent';color:string;second:string;format:'png'|'jpeg'|'webp';quality:number;title:string;subtitle:string;textColor:string;textSize:number;textAlign:'left'|'center'|'right';textPosition:'top'|'center'|'bottom';textPanel:boolean;circle:boolean;ring:boolean;ringColor:string;stickerRemove:boolean;stickerKey:string;stickerTolerance:number;stickerOutline:boolean;stickerMargin:number};
export function socialDefaults(op:number):SocialOptions{const c=socialConfig(op);return {preset:0,fit:op===407?'contain':'cover',zoom:100,focusX:50,focusY:50,background:op===407?'transparent':'solid',color:'#17365d',second:'#57a6d9',format:c.format,quality:.92,title:'',subtitle:'',textColor:'#ffffff',textSize:10,textAlign:'center',textPosition:'center',textPanel:true,circle:false,ring:false,ringColor:'#ffffff',stickerRemove:false,stickerKey:'#ffffff',stickerTolerance:30,stickerOutline:false,stickerMargin:16}}
export function chosenSize(op:number,preset:number){const s=socialConfig(op).sizes[preset];if(!s)throw Error('Choose a valid size.');return s}
export function positionImage(sw:number,sh:number,w:number,h:number,fit:Fit,zoom:number,focusX:number,focusY:number,margin=0){if(![sw,sh,w,h].every(n=>Number.isFinite(n)&&n>0)||!['cover','contain','stretch'].includes(fit)||!Number.isFinite(zoom)||zoom<100||zoom>250||![focusX,focusY].every(n=>Number.isFinite(n)&&n>=0&&n<=100)||margin<0||2*margin>=Math.min(w,h))throw Error('Invalid placement settings.');const aw=w-margin*2,ah=h-margin*2;const ratio=(fit==='cover'?Math.max:Math.min)(aw/sw,ah/sh)*zoom/100,dw=fit==='stretch'?aw:sw*ratio,dh=fit==='stretch'?ah:sh*ratio;return {x:margin+(aw-dw)*focusX/100,y:margin+(ah-dh)*focusY/100,width:dw,height:dh}}
export function guideRect(guide:Guide,w:number,h:number){if(guide==='youtube')return {width:.60302734375*w,height:.29340277778*h};if(guide==='reel')return {width:w,height:Math.min(h,w*4/3)};if(guide==='story')return {width:w*.9,height:h*.72};if(guide==='circle')return {width:Math.min(w,h),height:Math.min(w,h)};return null}
export const stickerTarget=100000;
export function validStickerMargin(n:number){if(!Number.isInteger(n)||n<8||n>120)throw Error('Sticker padding must be 8–120 pixels.');return n}
