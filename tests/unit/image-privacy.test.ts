import {describe,it,expect} from 'vitest';
import {readFile} from 'node:fs/promises';
import {parse} from 'exifr';
import {attachExif,emptyMeta,exifSegment,normalizeRegion,faceRegion,validateRegions,watermarkRect,cameraInfo} from '../../lib/image-privacy-formats';
import {tools} from '../../config/catalogue';
describe('image privacy',()=>{
 it('all 10 routes active',()=>expect(tools.filter(t=>t.category==='image-privacy'&&t.ready).map(t=>t.operation)).toEqual(Array.from({length:10},(_,i)=>386+i)));
 it('normalizes reverse drag',()=>expect(normalizeRegion({x:50,y:60},{x:10,y:20},100,100)).toEqual({x:10,y:20,width:40,height:40}));
 it('pads and clamps face region',()=>expect(faceRegion({xCenter:.1,yCenter:.5,width:.3,height:.4},100,100)).toEqual({x:0,y:24,width:30,height:52}));
 it('rejects invalid redaction',()=>expect(()=>validateRegions([{x:99,y:0,width:2,height:5}],100,100)).toThrow());
 it('requires areas',()=>expect(()=>validateRegions([],100,100)).toThrow());
 it('positions watermark',()=>expect(watermarkRect(100,100,20,10,'bottom-right',5)).toEqual({x:75,y:85,width:20,height:10}));
 it('reads actual fixture GPS',async()=>{const m=await parse(await readFile('tests/fixtures/privacy/metadata.jpg'),{gps:true});expect(m.latitude).toBeCloseTo(12.5);expect(m.longitude).toBeCloseTo(77.5);expect(m.Make).toBe('Fixture Camera')});
 it('writes actual EXIF bytes and reads values',async()=>{const jpeg=await readFile('tests/fixtures/background/grace-hopper.jpg');const bytes=attachExif(jpeg,{...emptyMeta(),artist:'Test Artist',description:'Test description',date:'2026:12:19 09:30:00'});const m=await parse(bytes);expect(m.Artist).toBe('Test Artist');expect(m.ImageDescription).toBe('Test description')});
 it('rejects invalid fields',()=>{expect(()=>exifSegment({...emptyMeta(),artist:'हिंदी'})).toThrow('ASCII');expect(()=>exifSegment({...emptyMeta(),date:'2026:02:31 08:00:00'})).toThrow('valid');expect(()=>exifSegment(emptyMeta())).toThrow()});
 it('filters camera fields',()=>expect(cameraInfo({Make:'Camera',Model:'1',latitude:12,Artist:'Author'})).toEqual({Make:'Camera',Model:'1'}));
});
