import {describe,it,expect} from 'vitest';
import {photoPresets,routePreset,photoPixels,sheetLayout,sheetSizes,manualCrop,landmarkCrop,eyeAngle,cropHasPadding,replaceEdgeBackground,mmPoints} from '../../lib/passport-formats';
import {tools} from '../../config/catalogue';
describe('passport tools',()=>{
 it('enables all twenty routes',()=>{expect(tools.filter(t=>t.category==='passport-photos'&&t.ready).map(t=>t.operation)).toEqual(Array.from({length:20},(_,i)=>251+i))});
 it('physical sizes and print DPI',()=>{expect(photoPixels(35,45,300)).toEqual({width:413,height:531});expect(photoPixels(50.8,50.8,300)).toEqual({width:600,height:600});expect(photoPixels(25,30,300)).toEqual({width:295,height:354})});
 it('preset mapping',()=>{expect(routePreset(254)).toBe('us');expect(photoPresets[routePreset(256)].width).toBe(35);expect(photoPresets.canada.note).toContain('temporary resident')});
 it('rejects invalid physical dimensions and dpi',()=>{for(const args of [[0,45,300],[101,45,300],[35,45,601],[35,NaN,300]])expect(()=>photoPixels(args[0],args[1],args[2])).toThrow()});
 it('calculates centered full sheet in millimeters',()=>{const r=sheetLayout(35,45,210,297,5,3,100);expect(r.capacity).toBe(30);expect(r.positions).toHaveLength(30);expect(r.positions[0].x).toBeCloseTo(11.5);expect(r.positions[0].y).toBeCloseTo(6);});
 it('4x6 and 5x7 sheets fit actual units',()=>{expect(sheetLayout(35,45,...sheetSizes[269],5,3,100).capacity).toBe(6);expect(sheetLayout(35,45,...sheetSizes[270],5,3,100).capacity).toBe(9);expect(mmPoints(101.6)).toBeCloseTo(288)});
 it('partial final row centered and invalid sheet rejected',()=>{const l=sheetLayout(35,45,101.6,152.4,5,3,3);expect(l.positions[2].x).toBeCloseTo(33.3);expect(()=>sheetLayout(100,100,101.6,152.4,5,3,1)).toThrow()});
 it('cover crop maintains ratio and detects padding',()=>{const c=manualCrop(800,1000,413,531,1,0,0,0);expect(c.scale).toBeCloseTo(.531);expect(cropHasPadding(c,800,1000,413,531)).toBe(false);expect(cropHasPadding({...c,angle:30},800,1000,413,531)).toBe(true)});
 it('landmarks auto size head and angle from eyes',()=>{const c=landmarkCrop(800,1000,413,531,{x:400,y:120},{x:400,y:620},.7);expect(c.scale*500/531).toBeCloseTo(.7);expect(eyeAngle({x:320,y:350},{x:470,y:365})).toBeCloseTo(-5.71,1);expect(()=>eyeAngle({x:470,y:365},{x:320,y:350})).toThrow()});
 it('edge connected recolor preserves isolated matching pixels',()=>{const a=new Uint8ClampedArray(5*5*4);for(let i=0;i<25;i++)a.set([240,240,240,255],i*4);for(let y=1;y<4;y++)for(let x=1;x<4;x++)a.set([20,20,20,255],(y*5+x)*4);a.set([240,240,240,255],12*4);expect(replaceEdgeBackground(a,5,5,[240,240,240],[0,0,255],5)).toBeCloseTo(16/25);expect([...a.slice(0,4)]).toEqual([0,0,255,255]);expect([...a.slice(48,52)]).toEqual([240,240,240,255]);});
});
