import {describe,it,expect} from 'vitest';
import {PDFDocument,StandardFonts} from 'pdf-lib';
import {counts,readingMinutes,readerPages,extractEmails,extractPhones,extractUrls,safeFilename,uniqueFilename,csvReport,diffLines,literalMatches,inspectFonts,pixelDifference} from '../../lib/reader-formats';
describe('reader helpers',()=>{
 it('counts words and Unicode code points',()=>expect(counts('Hello world 😀')).toEqual({words:2,characters:13,charactersWithoutWhitespace:11}));
 it('validates reading speed',()=>{expect(readingMinutes(400,200)).toBe(2);expect(()=>readingMinutes(1,0)).toThrow()});
 it('chooses page ranges with deduplication',()=>{expect(readerPages('2,1-2',3)).toEqual([2,1]);expect(()=>readerPages('4',3)).toThrow()});
 it('extracts and deduplicates emails',()=>expect(extractEmails('a@example.com a@example.com b+tag@example.org')).toEqual(['a@example.com','b+tag@example.org']));
 it('finds phone candidates without dates',()=>expect(extractPhones('+91 98765 43210\n2026-12-18')).toEqual(['+91 98765 43210']));
 it('strips URL punctuation',()=>expect(extractUrls('See https://example.com.')).toEqual(['https://example.com']));
 it('sanitizes attachment paths and handles collisions',()=>{expect(safeFilename('../../CON.txt')).toBe('file-CON.txt');const seen=new Set<string>();expect(uniqueFilename('a.txt',seen)).toBe('a.txt');expect(uniqueFilename('A.txt',seen)).toBe('A-2.txt')});
 it('neutralizes CSV formulas',()=>expect(csvReport(['text'],[['=1+1']])).toContain("'=1+1"));
 it('finds added and removed lines',()=>expect(diffLines('A\nB','A\nC')).toEqual([{type:'same',text:'A'},{type:'removed',text:'B'},{type:'added',text:'C'}]));
 it('searches literal punctuation, obeying case',()=>{expect(literalMatches('A+B a+b AAB','a+b',false).count).toBe(2);expect(literalMatches('A+B a+b','a+b',true).count).toBe(1)});
 it('marks changed pixels',()=>{const a=new Uint8ClampedArray([0,0,0,255,255,255,255,255]),b=new Uint8ClampedArray([10,0,0,255,0,0,0,255]);expect(pixelDifference(a,b,20).percent).toBe(50)});
 it('inspects real page font resources',async()=>{const d=await PDFDocument.create(),p=d.addPage(),f=await d.embedFont(StandardFonts.Helvetica);p.drawText('hello',{font:f});const rows=await inspectFonts(await d.save(),[1]);expect(rows[0]).toMatchObject({page:1,baseFont:'Helvetica',embedded:false})});
});
