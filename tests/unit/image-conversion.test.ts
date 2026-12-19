import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {detectFormat,imageBounds,base64Encode,base64Decode,wrapRasterSvg,makeIco,conversionPair,outputMime,safeStem} from '../../lib/image-conversion-formats';
const source=(name:string)=>new Uint8Array(readFileSync('tests/fixtures/to-pdf/sample.'+name));
describe('image conversion helpers',()=>{
 it('detects JPEG PNG WebP GIF BMP TIFF SVG HEIC and AVIF',()=>expect(['jpg','png','webp','gif','bmp','tiff','svg','heic','avif'].map(n=>detectFormat(source(n)))).toEqual(['jpeg','png','webp','gif','bmp','tiff','svg','heic','avif']));
 it('reads real BMP dimensions',()=>expect(imageBounds(source('bmp'),'bmp')).toEqual({width:120,height:80}));
 it('reads AVIF and HEIC image dimensions',()=>{expect(imageBounds(source('avif'),'avif')).toMatchObject({width:120,height:80});expect(imageBounds(source('heic'),'heic')?.width).toBeGreaterThan(0)});
 it('rejects arbitrary content',()=>expect(()=>detectFormat(new TextEncoder().encode('not an image'))).toThrow());
 it('preserves image bytes in Base64',()=>{const a=source('png');expect(base64Decode(base64Encode(a)).bytes).toEqual(a);expect(base64Decode('data:image/png;base64,'+base64Encode(a)).format).toBe('png')});
 it('rejects false MIME and invalid Base64',()=>{expect(()=>base64Decode('data:image/jpeg;base64,'+base64Encode(source('png')))).toThrow(/MIME/);expect(()=>base64Decode('bad!')).toThrow(/Base64/);expect(()=>base64Decode('aGVsbG8=')).toThrow()});
 it('embeds unchanged raster bytes in SVG',()=>{const b=source('png'),s=wrapRasterSvg(b,'png',120,80);expect(s).toContain('viewBox="0 0 120 80"');expect(s).toContain(base64Encode(b));expect(detectFormat(new TextEncoder().encode(s))).toBe('svg')});
 it('rejects bad ICO size',()=>expect(()=>makeIco([{size:32,png:source('png')}])).toThrow(/dimensions/));
 it('maps fixed operations',()=>{expect(conversionPair(221)).toEqual(['jpeg','png']);expect(conversionPair(234)).toEqual(['jpeg','avif']);expect(conversionPair(247)).toEqual(['jpeg','ico']);expect(conversionPair(248)).toBeUndefined()});
 it('uses matching JPEG and ICO MIME and safe filenames',()=>{expect(outputMime('jpg')).toBe('image/jpeg');expect(outputMime('ico')).toBe('image/x-icon');expect(safeStem('a:b.jpg')).toBe('a_b')});
});
