import {describe,it,expect} from 'vitest';
import {PDFDocument,PDFName,PDFDict,PDFArray,PDFRawStream,decodePDFRawStream,StandardFonts,degrees} from 'pdf-lib';
import {editPdf,editKinds,defaultEdit,fixedKind,pageSpace,targetPages,validateEdit,validLink,type Edit,type EditKind} from '../../lib/editing';
import {readFile} from 'node:fs/promises';
async function fixture(form=false){const d=await PDFDocument.create(),f=await d.embedFont(StandardFonts.Helvetica);for(let i=0;i<2;i++){const p=d.addPage([400+i*20,500+i*10]);p.drawText('ORIGINAL '+i,{x:25,y:450,font:f,size:16});}if(form){const field=d.getForm().createTextField('name');field.setText('Alice');field.addToPage(d.getPage(0),{x:20,y:100,width:150,height:30});}return d.save();}
async function make(kind:EditKind):Promise<Edit>{const d={...defaultEdit(kind),id:'1',kind,pages:[0],text:kind==='number'?'7':'EDITED VALUE',url:'https://example.com',points:[{x:10,y:10},{x:25,y:30}]};if(kind==='image'||kind==='image-watermark')return {...d,image:new Uint8Array(await readFile('tests/fixtures/to-pdf/sample.png')),imageType:'png'};return d;}
function streams(doc:PDFDocument,index:number){const p=doc.getPage(index),c=p.node.Contents();return c instanceof PDFArray?c.asArray().map(r=>doc.context.lookup(r)).filter((s):s is PDFRawStream=>s instanceof PDFRawStream).map(s=>new TextDecoder().decode(decodePDFRawStream(s).decode())):[]}
describe('PDF editing',()=>{
 it('maps operations 92–115 exactly',()=>expect(Array.from({length:24},(_,i)=>fixedKind(92+i))).toEqual(editKinds));
 it('validates ranges',()=>{expect(targetPages('1,2-3,2',3,0)).toEqual([0,1,2]);expect(()=>targetPages('0',3,0)).toThrow()});
 it('rejects active URL schemes',()=>{expect(()=>validLink('javascript:alert(1)')).toThrow();expect(validLink('https://example.com')).toBe('https://example.com/')});
 it('rejects non-finite positions',async()=>{const edit=await make('text');expect(()=>validateEdit({...edit,x:NaN},2)).toThrow()});
 for(const kind of editKinds.filter(k=>!['barcode','flatten','cover'].includes(k)))it('real '+kind+' PDF alters only selected page',async()=>{const input=await fixture(),e=await make(kind),d=await PDFDocument.load(await editPdf(input,[e]));expect(d.getPageCount()).toBe(2);const original=await PDFDocument.load(input);expect(streams(d,0).join()).not.toBe(streams(original,0).join());expect(streams(d,1)).toEqual(streams(original,1));if(['link','comment','sticky'].includes(kind)){const ann=d.getPage(0).node.Annots()!;const dict=d.context.lookup(ann.get(0),PDFDict);expect(dict.get(PDFName.of('Subtype'))?.toString()).toBe(kind==='link'?'/Link':'/Text');if(kind==='link')expect(dict.lookup(PDFName.of('A'),PDFDict).get(PDFName.of('S'))?.toString()).toBe('/URI');}});
 it('inserts cover before original pages',async()=>{const d=await PDFDocument.load(await editPdf(await fixture(),[await make('cover')]));expect(d.getPages().map(p=>p.getWidth())).toEqual([400,400,420]);expect(streams(d,0).join()).toContain('Tj');});
 it('flattens real form field',async()=>{const d=await PDFDocument.load(await editPdf(await fixture(true),[await make('flatten')]));expect(d.getForm().getFields()).toHaveLength(0);expect(d.getPageCount()).toBe(2);});
 it('rejects flatten without fields',async()=>{await expect(editPdf(await fixture(),[await make('flatten')])).rejects.toThrow('No interactive');});
 it('background stream is before original content',async()=>{const d=await PDFDocument.load(await editPdf(await fixture(),[await make('background')]));expect(streams(d,0)[0]).toContain(' re f Q');});
 it('maps rotated crop box',async()=>{const d=await PDFDocument.create();const p=d.addPage([400,500]);p.setCropBox(20,30,350,420);p.setRotation(degrees(90));expect(pageSpace(p)).toEqual({w:420,h:350,m:[0,1,-1,0,370,30]});});
 it('cancellation rejects output',async()=>{const ac=new AbortController();ac.abort();await expect(editPdf(await fixture(),[await make('text')],ac.signal)).rejects.toThrow('cancelled');});
});
