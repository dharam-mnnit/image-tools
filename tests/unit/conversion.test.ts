import {describe,it,expect} from 'vitest';
import JSZip from 'jszip';
import {tools} from '../../config/catalogue';
import {base64,groupText,toCsv,toHtml,toMarkdown,encodeBmp,encodeTiff,makeXlsx} from '../../lib/conversion-formats';
import {selectedPages} from '../../lib/conversion';
const data=new Uint8ClampedArray([255,0,0,255,0,255,0,255,0,0,255,255,255,255,255,255]);
const pages=[{page:2,lines:[['<script>','hello, "world"'],['=1+1']],text:'<script> & #hello'}];
describe('Phase 4',()=>{
 it('20 new routes with distinct operation IDs',()=>{const t=tools.filter(t=>t.category==='pdf-conversion');expect(t).toHaveLength(20);expect(t.every(t=>t.ready)).toBe(true);expect(t.map(t=>t.operation)).toEqual(Array.from({length:20},(_,i)=>46+i))});
 it('page range preserves request order and deduplicates',()=>{expect(selectedPages('3,1-3,5',5)).toEqual([3,1,2,5]);expect(selectedPages('',3)).toEqual([1,2,3]);expect(()=>selectedPages('0',5)).toThrow();expect(()=>selectedPages('4-2',5)).toThrow()});
 it('aligns approximate text rows and columns',()=>{expect(groupText([{str:'second',x:100,y:100,width:30,height:10},{str:'third',x:10,y:80,width:30,height:10},{str:'first',x:10,y:100,width:30,height:10}])).toEqual([['first','second'],['third']])});
 it('HTML escapes untrusted text',()=>{expect(toHtml(pages)).toContain('&lt;script&gt;');expect(toHtml(pages)).not.toContain('<script>')});
 it('Markdown escapes markup',()=>expect(toMarkdown(pages)).toContain('\\#hello'));
 it('CSV quotes fields and neutralizes formulas',()=>{const t=toCsv(pages);expect(t).toContain('"hello, ""world"""');expect(t).toContain('"\'=1+1"')});
 it('Base64 round trips across chunk boundaries',()=>{const d=Uint8Array.from({length:50001},(_,i)=>i%256);expect(Buffer.from(base64(d),'base64')).toEqual(Buffer.from(d))});
 it('BMP header, stride and bottom-up pixel order',()=>{const bytes=encodeBmp(2,2,data),v=new DataView(bytes.buffer);expect(String.fromCharCode(...bytes.slice(0,2))).toBe('BM');expect(v.getUint32(2,true)).toBe(70);expect(v.getInt32(18,true)).toBe(2);expect([...bytes.slice(54,60)]).toEqual([255,0,0,255,255,255])});
 it('TIFF header and RGB strip tags',()=>{const b=encodeTiff(2,2,data),v=new DataView(b.buffer);expect(v.getUint16(2,true)).toBe(42);const n=v.getUint16(8,true);let strip=0;for(let i=0;i<n;i++){const p=10+i*12;if(v.getUint16(p,true)===273)strip=v.getUint32(p+8,true)}expect([...b.slice(strip,strip+6)]).toEqual([255,0,0,0,255,0])});
 it('XLSX archive contains escaped inline strings, not executable formulas',async()=>{const z=await JSZip.loadAsync(await makeXlsx(pages));expect(z.file('xl/workbook.xml')).not.toBeNull();const xml=await z.file('xl/worksheets/sheet1.xml')!.async('string');expect(xml).toContain('t="inlineStr"');expect(xml).toContain('&lt;script&gt;');expect(xml).not.toContain('<f>')});
});
