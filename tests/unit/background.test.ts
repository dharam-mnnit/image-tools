import {describe,it,expect} from 'vitest';
import {backgroundConfig,colorMask,applyMask,brushStroke,maskStats,rgbHex,validateMask} from '../../lib/background-formats';
import {tools} from '../../config/catalogue';
function pixels(w:number,h:number){const data=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++)data.set([255,255,255,255],4*i);return data}
describe('background operations',()=>{
 it('all twenty routes and special defaults',()=>{expect(tools.filter(t=>t.category==='background-tools'&&t.ready).map(t=>t.operation)).toEqual(Array.from({length:20},(_,i)=>311+i));expect(backgroundConfig(311).mode).toBe('person');expect(backgroundConfig(327).backdrop).toBe('blur');expect(backgroundConfig(329).mode).toBe('manual')});
 it('edge key preserves isolated matching interior',()=>{const d=pixels(5,5);for(let y=1;y<4;y++)for(let x=1;x<4;x++)d.set([200,0,0,255],(y*5+x)*4);d.set([255,255,255,255],12*4);const m=colorMask(d,5,5,'edge',[255,255,255],10,20);expect(m[0]).toBe(0);expect(m[12]).toBe(255);expect(maskStats(m).transparent).toBe(16)});
 it('all key also removes isolated matching parts',()=>{const d=pixels(3,3);d.set([200,0,0,255],4);const m=colorMask(d,3,3,'all',[255,255,255],0,20);expect(m[0]).toBe(0);expect(m[1]).toBe(255)});
 it('softness leaves partial alpha',()=>{const d=new Uint8ClampedArray([225,255,255,255]);expect(colorMask(d,1,1,'all',[255,255,255],10,40)[0]).toBe(128)});
 it('signature preserves dark ink',()=>{const d=new Uint8ClampedArray([255,255,255,255,20,30,70,255]);expect(Array.from(colorMask(d,2,1,'signature',[255,255,255],40,35))).toEqual([0,255])});
 it('green key and spill suppression',()=>{const d=new Uint8ClampedArray([0,255,0,255,40,40,200,255]);const m=colorMask(d,2,1,'green',[0,255,0],150,35);expect([...m]).toEqual([0,255]);expect(applyMask(d,m,true)[1]).toBe(0)});
 it('preserves original alpha even with restore',()=>{const d=new Uint8ClampedArray([100,50,10,128,10,20,30,0]);expect([...applyMask(d,new Uint8ClampedArray([255,255]))]).toEqual([...d]);expect(applyMask(d,new Uint8ClampedArray([128,0]))[3]).toBe(64)});
 it('continuous erase and restore brush',()=>{const m=new Uint8ClampedArray(100).fill(255);brushStroke(m,10,10,{x:2,y:5},{x:8,y:5},1,false);expect(m[55]).toBe(0);expect(m[0]).toBe(255);brushStroke(m,10,10,{x:5,y:5},{x:5,y:5},1,true);expect(m[55]).toBe(255)});
 it('rejects bad mask and key',()=>{expect(()=>rgbHex('bad')).toThrow();expect(()=>validateMask(new Uint8ClampedArray(4),2,2)).toThrow();expect(()=>colorMask(pixels(1,1),1,1,'person',[0,0,0],10,10)).toThrow()});
 it('alpha/manual modes do not invent foreground',()=>{expect([...colorMask(pixels(2,1),2,1,'alpha',[0,0,0],0,0)]).toEqual([255,255])});
});
