import {describe,it,expect} from 'vitest';
import {csvRows,tableText,markdownText,decodeBase64} from '../../lib/to-pdf-formats';
import {wrapLines} from '../../lib/to-pdf';
describe('Phase 5 input parsing',()=>{
 it('CSV quotes and line endings',()=>expect(csvRows('a,"b,c"\r\n"quoted ""word""",d\n')).toEqual([['a','b,c'],['quoted "word"','d']]));
 it('CSV multiline cell',()=>expect(csvRows('"a\nb",c')).toEqual([['a\nb','c']]));
 it('reject malformed CSV',()=>expect(()=>csvRows('"missing')).toThrow());
 it('print CSV rows',()=>expect(tableText([['a','b'],['c\nd','e']])).toBe('a | b\nc d | e'));
 it('markdown readable',()=>expect(markdownText('# Title\n**bold** [link](https://example.com)')).toBe('Title\nbold link'));
 it('Base64 raw',()=>expect([...decodeBase64('YWJj').bytes]).toEqual([97,98,99]));
 it('Base64 data URI',()=>expect(decodeBase64('data:image/png;base64,YQ==').mime).toBe('image/png'));
 it('reject malformed Base64',()=>expect(()=>decodeBase64('!!')).toThrow());
 it('wrap without clipping long words',()=>expect(wrapLines('abcdefghij',4,s=>s.length)).toEqual(['abcd','efgh','ij']));
 it('preserve paragraphs',()=>expect(wrapLines('a\n\nb',10,s=>s.length)).toEqual(['a','','b']));
});
