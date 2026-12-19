import {physicalPixels,validDpi} from './image-resize-formats';
import {validateDimensions} from './image-compression-formats';
export type Point={x:number;y:number};
export type PhotoPreset={label:string;width:number;height:number;head?:[number,number];source?:string;note?:string};
export const photoPresets:Record<string,PhotoPreset>={
 standard:{label:'35 × 45 mm',width:35,height:45,head:[.65,.8]},
 stamp:{label:'Stamp size (example)',width:25,height:30,note:'There is no universal stamp-photo size. Enter the requested dimensions.'},
 india:{label:'India — minor print guideline',width:35,height:45,source:'https://passportindia.gov.in/AppOnlineProject/pdf/GUIDELINES%20FOR%20CAPTURING%20PHOTOGRAPHS%20FOR%20MINORS_v2.1.pdf',note:'Based on the Passport Seva minor printed-photo guideline; other applications can differ.'},
 us:{label:'US passport print',width:50.8,height:50.8,head:[25.4/50.8,34.925/50.8],source:'https://travel.state.gov/en/passports/apply/help/photos.html'},
 uk:{label:'UK passport print',width:35,height:45,head:[29/45,34/45],source:'https://www.gov.uk/photos-for-passports/photo-requirements',note:'Printed photo dimensions only; digital submission has separate rules.'},
 canada:{label:'Canada temporary resident visa',width:35,height:45,head:[31/45,36/45],source:'https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/temporary-resident-visa-application-photograph-specifications.html',note:'Minimum print frame for temporary resident visas; not the Canadian passport size.'},
 schengen:{label:'Schengen — example print size',width:35,height:45,head:[.7,.8],source:'https://france-visas.gouv.fr/en/web/france-visas/faq',note:'35 mm is within the published width range; confirm exact height and application requirements with the consulate.'},
 australia:{label:'Australia passport print',width:35,height:45,head:[32/45,36/45],source:'https://www.passports.gov.au/PhotoGuidelines',note:'Chosen size within the 35–40 × 45–50 mm print range. Official printing/retouching rules still apply.'},
 uae:{label:'UAE visa — example print size',width:35,height:45,head:[.7,.8],source:'https://beta.smartservices.icp.gov.ae/echannels/web/client/manual/icao/icao_english.pdf',note:'Example within the ICP width range; exact height and digital format depend on the service.'},
 custom:{label:'Custom dimensions',width:35,height:45},
 square:{label:'2 × 2 inches',width:50.8,height:50.8},
 metric:{label:'35 × 45 mm',width:35,height:45}
};
export const routePreset=(op:number)=>['standard','stamp','india','us','uk','canada','schengen','australia','uae','custom','square','metric'][op-251]||'standard';
export function photoPixels(width:number,height:number,dpi:number){if(!Number.isFinite(width)||!Number.isFinite(height)||width<10||height<10||width>100||height>100)throw Error('Photo dimensions must be 10–100 mm.');if(!Number.isInteger(dpi)||dpi<72||dpi>600)throw Error('DPI must be a whole number between 72 and 600.');const w=physicalPixels(width,'mm',dpi),h=physicalPixels(height,'mm',dpi);validateDimensions(w,h);return {width:w,height:h};}
export const sheetSizes:Record<number,[number,number]>={268:[210,297],269:[101.6,152.4],270:[127,177.8]};
export function sheetLayout(pw:number,ph:number,sw:number,sh:number,margin:number,gap:number,count:number){
 if([pw,ph,sw,sh,margin,gap,count].some(n=>!Number.isFinite(n))||pw<=0||ph<=0||sw<=0||sh<=0||margin<0||gap<0||!Number.isInteger(count)||count<1||count>100)throw Error('Invalid sheet settings.');
 const cols=Math.floor((sw-2*margin+gap+1e-8)/(pw+gap)),rows=Math.floor((sh-2*margin+gap+1e-8)/(ph+gap));if(cols<1||rows<1)throw Error('The selected photo does not fit this sheet.');
 const total=Math.min(count,cols*rows),usedRows=Math.ceil(total/cols),top=(sh-(usedRows*ph+(usedRows-1)*gap))/2;
 return {cols,rows,capacity:cols*rows,positions:Array.from({length:total},(_,i)=>{const row=Math.floor(i/cols),inRow=Math.min(cols,total-row*cols),left=(sw-(inRow*pw+(inRow-1)*gap))/2;return {x:left+i%cols*(pw+gap),y:top+row*(ph+gap)};})};
}
export function rotatePoint(p:Point,sw:number,sh:number,degrees:number){const a=degrees*Math.PI/180,x=p.x-sw/2,y=p.y-sh/2;return {x:sw/2+x*Math.cos(a)-y*Math.sin(a),y:sh/2+x*Math.sin(a)+y*Math.cos(a)}}
export function eyeAngle(left:Point,right:Point){if(right.x-left.x<5)throw Error('Mark the left and right eye in image order.');const a=-Math.atan2(right.y-left.y,right.x-left.x)*180/Math.PI;if(Math.abs(a)>45)throw Error('Eye tilt exceeds 45 degrees. Retake the photo.');return a}
export type Crop={center:Point;scale:number;angle:number};
export function manualCrop(sw:number,sh:number,w:number,h:number,zoom:number,panX:number,panY:number,angle:number):Crop{
 if(![sw,sh,w,h,zoom,panX,panY,angle].every(Number.isFinite)||Math.min(sw,sh,w,h)<=0||zoom<1||zoom>5||Math.abs(panX)>100||Math.abs(panY)>100||Math.abs(angle)>45)throw Error('Invalid crop settings.');
 const scale=Math.max(w/sw,h/sh)*zoom;return {center:{x:sw/2+panX/100*Math.max(0,sw-w/scale)/2,y:sh/2+panY/100*Math.max(0,sh-h/scale)/2},scale,angle};
}
export function landmarkCrop(sw:number,sh:number,w:number,h:number,crown:Point,chin:Point,ratio:number,angle=0):Crop{
 if([sw,sh,w,h,crown.x,crown.y,chin.x,chin.y,ratio,angle].some(n=>!Number.isFinite(n))||Math.min(sw,sh,w,h)<=0||ratio<.4||ratio>.86)throw Error('Invalid head markers.');
 const a=rotatePoint(crown,sw,sh,angle),b=rotatePoint(chin,sw,sh,angle),head=b.y-a.y;if(head<10)throw Error('Mark crown above chin, with enough separation.');
 const scale=h*ratio/head;return {center:{x:(a.x+b.x)/2,y:a.y+(.5-.08)*h/scale},scale,angle};
}
export function cropHasPadding(c:Crop,sw:number,sh:number,w:number,h:number){
 return [-1,1].some(x=>[-1,1].some(y=>{const p=rotatePoint({x:c.center.x+x*w/(2*c.scale),y:c.center.y+y*h/(2*c.scale)},sw,sh,-c.angle);return p.x<-.01||p.y<-.01||p.x>sw+.01||p.y>sh+.01}));
}
export function mmPoints(n:number){return n*72/25.4}
export function sheetPixels(w:number,h:number,dpi:number){validDpi(dpi);const width=physicalPixels(w,'mm',dpi),height=physicalPixels(h,'mm',dpi);validateDimensions(width,height);return {width,height}}
/** Recolour only edge-connected pixels matching a user-sampled colour. */
export function replaceEdgeBackground(data:Uint8ClampedArray,w:number,h:number,sample:number[],target:number[],tolerance:number){
 if(data.length!==w*h*4||!Number.isFinite(tolerance)||tolerance<0||tolerance>150||sample.length!==3||target.length!==3)throw Error('Invalid background settings.');
 const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let head=0,tail=0,changed=0;
 const push=(i:number)=>{if(seen[i])return;seen[i]=1;const p=i*4;if(data[p+3]<20||Math.hypot(data[p]-sample[0],data[p+1]-sample[1],data[p+2]-sample[2])<=tolerance)queue[tail++]=i};
 for(let x=0;x<w;x++){push(x);push((h-1)*w+x)}for(let y=0;y<h;y++){push(y*w);push(y*w+w-1)}
 while(head<tail){const i=queue[head++],p=i*4,x=i%w,y=Math.floor(i/w);data.set([...target,255],p);changed++;if(x)push(i-1);if(x<w-1)push(i+1);if(y)push(i-w);if(y<h-1)push(i+w);}
 return changed/(w*h);
}
