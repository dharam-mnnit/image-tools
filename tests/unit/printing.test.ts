import {describe,it,expect} from 'vitest';
import {PDFDocument,StandardFonts,degrees,PDFName,PDFDict,PDFArray,PDFRawStream,decodePDFRawStream} from 'pdf-lib';
import {printPdf,defaultsFor,paperSize,papers,presetFor,selectedPrintPages,fitRect,cropBox,pageGeometry,inkCrop,bookletOrder,gridFor,posterGrid,mm} from '../../lib/printing';
async function fixture(n=4){const d=await PDFDocument.create(),f=await d.embedFont(StandardFonts.Helvetica);for(let i=0;i<n;i++){const p=d.addPage([400,500]);p.drawText('PAGE '+(i+1),{x:80,y:380,size:24,font:f});}return d.save();}
const signal=()=>new AbortController().signal;
const closeSize=(a:number[],b:number[])=>{expect(a[0]).toBeCloseTo(b[0],4);expect(a[1]).toBeCloseTo(b[1],4)};
const dims=(d:PDFDocument,i=0)=>{const g=pageGeometry(d.getPage(i));return [g.w,g.h]};
describe('print geometry',()=>{
 it('ISO A sizes and US sizes',()=>{closeSize(papers.a4,[mm(210),mm(297)]);expect(papers.letter).toEqual([612,792]);expect(papers.legal).toEqual([612,1008]);expect(presetFor(118)).toBe('a0');expect(presetFor(126)).toBe('legal')});
 it('custom inches and landscape',()=>expect(paperSize({...defaultsFor(127),unit:'in',width:8,height:10,orientation:'landscape'})).toEqual([720,576]));
 it('reject invalid custom dimensions',()=>expect(()=>paperSize({...defaultsFor(127),width:0})).toThrow());
 it('range deduplicated and ordered',()=>expect(selectedPrintPages('3,1-2,3',4)).toEqual([2,0,1]));
 it('fit/fill/stretch maintain configured bounds',()=>{expect(fitRect(400,500,200,200,'fit')).toEqual({x:20,y:0,w:160,h:200});expect(fitRect(400,500,200,200,'fill')).toEqual({x:0,y:-25,w:200,h:250});expect(fitRect(400,500,200,200,'stretch')).toEqual({x:0,y:0,w:200,h:200})});
 it('crop rotation maps visual edges to raw box',async()=>{const d=await PDFDocument.create(),p=d.addPage([400,500]);p.setRotation(degrees(90));expect(cropBox(p,{left:10,right:20,top:5,bottom:15})).toEqual({x:20,y:50,width:320,height:350})});
 it('ink detection finds nonwhite pixels and keeps blank pages',()=>{const data=new Uint8ClampedArray(100*100*4).fill(255);expect(inkCrop(data,100,100,245,0,0)).toBeNull();for(let y=20;y<80;y++)for(let x=10;x<90;x++)data[(y*100+x)*4]=0;expect(inkCrop(data,100,100,245,2,3)).toEqual({left:8,right:8,top:17,bottom:17})});
 it('booklet pads blanks and left-bound order',()=>expect(bookletOrder([0,1,2,3,4])).toEqual([[null,0],[1,null],[null,2],[3,4]]));
 it('n-up layouts and poster overlap',()=>{expect(gridFor(6,true)).toEqual([3,2]);expect(posterGrid(1000,1200,600,800,20)).toEqual({cols:2,rows:2,stepX:580,stepY:780});expect(()=>posterGrid(100,100,30,50,35)).toThrow()});
 it('cancellation rejects',async()=>{const ac=new AbortController();ac.abort();await expect(printPdf(117,await fixture(),defaultsFor(117),ac.signal)).rejects.toThrow('cancelled')});
});
describe('real PDF outputs',()=>{
 for(let op=116;op<=135;op++)it('operation '+op,async()=>{const input=await fixture(),o=defaultsFor(op);const r=await printPdf(op,input,o,signal(),()=>{},op===131?async()=>({left:10,right:10,top:10,bottom:10}):undefined);const d=await PDFDocument.load(r.bytes);expect(d.getPageCount()).toBe(r.count);
 if(op===116){expect(r.count).toBe(4);closeSize(dims(d),[360,450]);expect(d.getPage(0).getMediaBox().width).toBe(400)}
 else if(op>=117&&op<=127){expect(r.count).toBe(4);closeSize(dims(d),paperSize(o))}
 else if(op===128)closeSize(dims(d),[500,400]);else if(op===129)closeSize(dims(d),[400,500]);else if(op===130)closeSize(dims(d),[436,536]);else if(op===131)closeSize(dims(d),[320,400]);else if(op===132){expect(r.count).toBe(1);closeSize(dims(d),papers.a4)}else if(op===133){expect(r.count).toBe(2);closeSize(dims(d),[papers.a4[1],papers.a4[0]])}else if(op===134)expect(r.count).toBe(16);else if(op===135)closeSize(dims(d),[400,500]);
 });
 it('only selected pages resize and original page order remains',async()=>{const r=await printPdf(125,await fixture(),{...defaultsFor(125),pages:'2,4'},signal());const d=await PDFDocument.load(r.bytes);expect(d.getPages().map(p=>p.getWidth())).toEqual([400,612,400,612])});
 it('booklet form objects include vector source text, not raster images',async()=>{const d=await PDFDocument.load((await printPdf(133,await fixture(),defaultsFor(133),signal())).bytes);const p=d.getPage(0),resources=p.node.Resources()!,x=resources.lookup(PDFName.of('XObject'),PDFDict);const values=x.values().map(r=>d.context.lookup(r));expect(values).toHaveLength(2);for(const v of values){expect(v).toBeInstanceOf(PDFRawStream);const s=v as PDFRawStream;expect(s.dict.get(PDFName.of('Subtype'))?.toString()).toBe('/Form');expect(new TextDecoder().decode(decodePDFRawStream(s).decode())).toContain('Tj')}});
 it('reject overflowing crop and impossible margins',async()=>{await expect(printPdf(116,await fixture(),{...defaultsFor(116),crop:{left:60,right:50,top:0,bottom:0}},signal())).rejects.toThrow('retain');await expect(printPdf(132,await fixture(),{...defaultsFor(132),margin:500},signal())).rejects.toThrow('printable')});
 it('poster refuses more than 600 sheets',async()=>await expect(printPdf(134,await fixture(),{...defaultsFor(134),paper:'custom',unit:'pt',width:36,height:36,margin:0,scale:400,overlap:0},signal())).rejects.toThrow('600'));
 it('rotated crop page becomes normalized upright output',async()=>{const d=await PDFDocument.create(),p=d.addPage([400,500]);p.setRotation(degrees(90));p.setCropBox(30,20,300,400);p.drawText('visible',{x:60,y:70});const r=await printPdf(135,await d.save(),defaultsFor(135),signal());const out=await PDFDocument.load(r.bytes);closeSize(dims(out),[400,300]);expect(out.getPage(0).getRotation().angle).toBe(0)});
 it('empty source pages are accepted',async()=>{const d=await PDFDocument.create();d.addPage([400,500]);const r=await printPdf(124,await d.save(),defaultsFor(124),signal());expect((await PDFDocument.load(r.bytes)).getPageCount()).toBe(1)});
 it('crop keeps original content stream and media size',async()=>{const d=await PDFDocument.load((await printPdf(116,await fixture(),defaultsFor(116),signal())).bytes);expect(d.getPage(0).node.Contents()).toBeInstanceOf(PDFArray);expect(d.getPage(0).getWidth()).toBe(400)});
});
