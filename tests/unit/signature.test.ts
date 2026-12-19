import {describe,it,expect} from 'vitest';
import {inkMask,inkBounds,paperBounds,cleanPixels,validRect,chooseLanguages} from '../../lib/signature-formats';
function image(w:number,h:number,f:(x:number,y:number)=>number){const d=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=f(x,y);d.set([v,v,v,255],(y*w+x)*4)}return d}
describe('signature and document engines',()=>{
 it('finds ink with exact bounds and padding',()=>expect(inkBounds(image(10,10,(x,y)=>x>=3&&x<=5&&y>=4&&y<=6?0:255),10,10,200,1)).toEqual({x:2,y:3,width:5,height:5}));
 it('rejects empty ink',()=>expect(inkBounds(image(4,4,()=>255),4,4)).toBeNull());
 it('converts ink to transparency',()=>expect([...inkMask(new Uint8ClampedArray([0,0,0,255,255,255,255,255]),225,[0,0,0])]).toEqual([0,0,0,255,0,0,0,0]));
 it('flattens blue ink',()=>expect([...inkMask(new Uint8ClampedArray([0,0,0,255,255,255,255,255]),225,[0,56,170],true)]).toEqual([0,56,170,255,255,255,255,255]));
 it('finds bright paper border',()=>expect(paperBounds(image(100,100,(x,y)=>x>=20&&x<80&&y>=15&&y<85?240:30),100,100)).toEqual({x:20,y:15,width:60,height:70}));
 it('rejects uncertain paper border',()=>expect(paperBounds(image(100,100,()=>255),100,100)).toBeNull());
 it('lifts dark paper background',()=>{const d=image(100,100,(x,y)=>y===50?20:125+Math.round(x));const out=cleanPixels(d,100,100,'shadow');expect(out[0]).toBeGreaterThan(200);expect(out[(50*100)*4]).toBeLessThan(60)});
 it('validates crop rectangle',()=>expect(()=>validRect({x:8,y:0,width:4,height:4},10,10)).toThrow());
 it('fixed language and deduplication',()=>{expect(chooseLanguages(383,['hin'])).toEqual(['eng']);expect(chooseLanguages(384,['eng'])).toEqual(['hin']);expect(chooseLanguages(385,['eng','eng','tam','none'])).toEqual(['eng','tam']);expect(()=>chooseLanguages(385,[])).toThrow()});
});
