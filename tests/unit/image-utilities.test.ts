import {describe,it,expect} from 'vitest';
import {gridLayout,tiles,colour,palette,comparePixels} from '../../lib/image-utilities-formats';
describe('image utility geometry and colour mathematics',()=>{
it('grid positions, gap and odd last row',()=>expect(gridLayout(3,2,40,30,5)).toEqual({width:85,height:65,cells:[{x:0,y:0,width:40,height:30},{x:45,y:0,width:40,height:30},{x:0,y:35,width:40,height:30}]}));
it('exact nondivisible tile coverage',()=>{const t=tiles(101,81,3,2);expect(t.reduce((n,p)=>n+p.width*p.height,0)).toBe(8181);expect(t[5]).toEqual({x:67,y:40,width:34,height:41})});
it('invalid dimensions',()=>{expect(()=>gridLayout(10,10,4096,4096,200)).toThrow();expect(()=>tiles(1,1,2,1)).toThrow()});
it('HEX RGB HSL alpha',()=>expect(colour(255,0,0,128)).toEqual({hex:'#FF0000',rgb:[255,0,0],hsl:[0,100,50],alpha:128}));
it('palette ignores transparent pixels and reports shares',()=>expect(palette(new Uint8ClampedArray([255,0,0,255,255,0,0,255,0,0,255,255,0,255,0,0]),2).map(x=>[x.hex,x.percentage])).toEqual([['#FF0000',66.67],['#0000FF',33.33]]));
it('comparison handles tolerance and hidden transparent RGB',()=>{const a=new Uint8ClampedArray([0,0,0,0,0,0,0,255]),b=new Uint8ClampedArray([255,0,0,0,20,0,0,255]);expect(comparePixels(a,b,0)).toMatchObject({changed:1,total:2,percentage:50});expect(comparePixels(a,b,20).changed).toBe(0);expect(()=>comparePixels(a,b.slice(0,4),0)).toThrow()});
});
