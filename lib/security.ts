import {PDFDocument,PDFName,PDFDict,PDFArray,PDFStream,PDFObject,StandardFonts,rgb,pushGraphicsState,popGraphicsState,concatTransformationMatrix,type PDFPage} from 'pdf-lib';
import {pageSpace} from './editing';
import {prunePdf,type QpdfRunner} from './qpdf';
export type Region={page:number;x:number;y:number;w:number;h:number};
export type Mark={page:number;x:number;y:number;w:number;h:number;text:string;color:string;image?:Uint8Array;imageType?:'png'|'jpg';points?:{x:number;y:number;break?:boolean}[]};
const name=(k:string)=>PDFName.of(k);
const sub=(d:PDFDict,k:string)=>d.get(name(k))?.toString();
const comments=new Set(['/Text','/FreeText','/Line','/Square','/Circle','/Polygon','/PolyLine','/Highlight','/Underline','/Squiggly','/StrikeOut','/Stamp','/Caret','/Ink','/Popup','/Redact']);
export function validateRegions(regions:Region[],count:number){if(!regions.length||regions.length>500)throw Error('Add 1–500 redaction or masking areas.');for(const r of regions){if(!Number.isInteger(r.page)||r.page<0||r.page>=count||![r.x,r.y,r.w,r.h].every(Number.isFinite)||r.x<0||r.y<0||r.w<=0||r.h<=0||r.x+r.w>100.001||r.y+r.h>100.001)throw Error('Select a valid area inside the page.');}}
export function regionPixels(r:Region,w:number,h:number){const x=Math.max(0,Math.floor(r.x/100*w)-1),y=Math.max(0,Math.floor(r.y/100*h)-1),right=Math.min(w,Math.ceil((r.x+r.w)/100*w)+1),bottom=Math.min(h,Math.ceil((r.y+r.h)/100*h)+1);return {x,y,w:right-x,h:bottom-y};}
function dictionary(o:PDFObject|undefined){return o instanceof PDFDict?o:o instanceof PDFStream?o.dict:undefined;}
export async function cleanObjects(op:number,bytes:Uint8Array,signal?:AbortSignal,run?:QpdfRunner,progress:(p:number)=>void=()=>{}){
 const doc=await PDFDocument.load(bytes,{updateMetadata:false});const ctx=doc.context;
 const lookup=(o:PDFObject)=>{try{return ctx.lookup(o)}catch{return undefined}};
 const target=(o:PDFObject|undefined)=>{const d=dictionary(o);if(!d)return false;if(op===141)return comments.has(sub(d,'Subtype')||'');if(op===142)return sub(d,'Subtype')==='/FileAttachment'||sub(d,'Type')==='/EmbeddedFile'||d.has(name('EF'));if(op===143)return sub(d,'S')==='/JavaScript';return false;};
 const keys=op===141?[]:op===142?['EmbeddedFiles','AF','EF','Collection']:op===143?['JavaScript','JS','AA','OpenAction','XFA']:op===144?['Metadata','PieceInfo','LastModified']:null;if(!keys)throw Error('Unsupported cleanup.');
 const seen=new Set<PDFObject>();let removed=0;
 function walk(o:PDFObject|undefined){if(!o||seen.has(o))return;seen.add(o);if(o instanceof PDFArray){for(let i=o.size()-1;i>=0;i--){const child=lookup(o.get(i));if(target(child)){o.remove(i);removed++;}else walk(child);}return;}
 const d=dictionary(o);if(!d)return;for(const [k,v] of d.entries()){const child=lookup(v);if(keys!.includes(k.toString().slice(1))||target(child)){d.delete(k);removed++;}else walk(child);}}
 // Visit all dictionaries, including indirect objects, before serialization; QPDF drops unreachable objects.
 for(const [,o] of ctx.enumerateIndirectObjects()){if(signal?.aborted)throw Error('Operation cancelled.');walk(o);}
 if(op===144){if(ctx.trailerInfo.Info){delete ctx.trailerInfo.Info;removed++;}if(ctx.trailerInfo.ID){delete ctx.trailerInfo.ID;removed++;}}
 const intermediate=await doc.save({addDefaultPage:false,updateFieldAppearances:false});progress(50);const result=await prunePdf(intermediate,signal,run);const verify=await PDFDocument.load(result,{updateMetadata:false});if(verify.getPageCount()!==doc.getPageCount())throw Error('Cleanup changed page count unexpectedly.');
 if(op===144&&verify.context.trailerInfo.Info)throw Error('Metadata cleanup verification failed.');
 // Fail closed if a targeted object or key survived the rewrite.
 const verifySeen=new Set<PDFObject>();
 function verifyClean(o:PDFObject|undefined):void{if(!o||verifySeen.has(o))return;verifySeen.add(o);if(target(o))throw Error('Targeted PDF object survived cleanup.');if(o instanceof PDFArray){for(const v of o.asArray())verifyClean(verify.context.lookup(v));return;}const d=dictionary(o);if(d)for(const [k,v] of d.entries()){if(keys!.includes(k.toString().slice(1)))throw Error('Targeted PDF key survived cleanup.');verifyClean(verify.context.lookup(v));}}
 for(const [,o] of verify.context.enumerateIndirectObjects())verifyClean(o);
 progress(100);return {bytes:result,removed};
}
function local(p:PDFPage,r:Region|Mark){const {w,h,m}=pageSpace(p);return {m,x:r.x*w/100,y:h-(r.y+r.h)*h/100,w:r.w*w/100,h:r.h*h/100};}
export async function maskPdf(bytes:Uint8Array,regions:Region[],signal?:AbortSignal){const doc=await PDFDocument.load(bytes,{updateMetadata:false});validateRegions(regions,doc.getPageCount());for(const r of regions){if(signal?.aborted)throw Error('Operation cancelled.');const p=doc.getPage(r.page),b=local(p,r);p.pushOperators(pushGraphicsState(),concatTransformationMatrix(b.m[0],b.m[1],b.m[2],b.m[3],b.m[4],b.m[5]));p.drawRectangle({x:b.x,y:b.y,width:b.w,height:b.h,color:rgb(0,0,0)});p.pushOperators(popGraphicsState());}return doc.save({updateFieldAppearances:false});}
export async function signaturePdf(op:number,bytes:Uint8Array,mark:Mark,signal?:AbortSignal){const doc=await PDFDocument.load(bytes,{updateMetadata:false});validateRegions([{...mark}],doc.getPageCount());if(signal?.aborted)throw Error('Operation cancelled.');if(!/^#[0-9a-f]{6}$/i.test(mark.color))throw Error('Invalid signature color.');const c=rgb(...[1,3,5].map(i=>parseInt(mark.color.slice(i,i+2),16)/255) as [number,number,number]);const p=doc.getPage(mark.page),b=local(p,mark);p.pushOperators(pushGraphicsState(),concatTransformationMatrix(b.m[0],b.m[1],b.m[2],b.m[3],b.m[4],b.m[5]));
 try{
 if(op===145){if(!mark.points||mark.points.length<2||!mark.points.some((a,i)=>i>0&&!a.break)||mark.points.length>3000||mark.points.some(a=>!Number.isFinite(a.x)||!Number.isFinite(a.y)||a.x<0||a.x>100||a.y<0||a.y>100))throw Error('Draw a signature first.');for(let i=1;i<mark.points.length;i++){const a=mark.points[i-1],z=mark.points[i];if(z.break)continue;p.drawLine({start:{x:b.x+a.x*b.w/100,y:b.y+b.h-a.y*b.h/100},end:{x:b.x+z.x*b.w/100,y:b.y+b.h-z.y*b.h/100},thickness:Math.max(.8,Math.min(b.w,b.h)*.035),color:c});}}
 else if(op===147){if(!mark.image||mark.image.length>10*1024*1024||!mark.imageType)throw Error('Choose a PNG or JPEG image up to 10 MB.');const im=mark.imageType==='png'?await doc.embedPng(mark.image):await doc.embedJpg(mark.image);const scale=Math.min(b.w/im.width,b.h/im.height),w=im.width*scale,h=im.height*scale;p.drawImage(im,{x:b.x+(b.w-w)/2,y:b.y+(b.h-h)/2,width:w,height:h});}
 else {if(!mark.text.trim()||mark.text.length>100||/[\r\n]/.test(mark.text))throw Error('Enter a single line of text (1–100 characters).');const font=await doc.embedFont(op===146?StandardFonts.TimesRomanItalic:StandardFonts.HelveticaBold);const measure=font.widthOfTextAtSize(mark.text,1);
 if(op===148){const d=Math.min(b.w,b.h),x=b.x+b.w/2,y=b.y+b.h/2;const radius=d*.45;p.drawEllipse({x,y,xScale:radius,yScale:radius,borderColor:c,borderWidth:Math.max(.8,d*.025)});p.drawEllipse({x,y,xScale:radius*.82,yScale:radius*.82,borderColor:c,borderWidth:Math.max(.5,d*.012)});const size=Math.min(d*.13,d*.70/measure);p.drawText(mark.text,{x:x-measure*size/2,y:y-size*.35,font,size,color:c});}
 else{const size=Math.min(b.h*.65,b.w*.94/measure,72);p.drawText(mark.text,{x:b.x+(b.w-measure*size)/2,y:b.y+(b.h-size)*.5,font,size,color:c});}}
 }finally{p.pushOperators(popGraphicsState());}
 if(signal?.aborted)throw Error('Operation cancelled.');return doc.save({updateFieldAppearances:false});}
