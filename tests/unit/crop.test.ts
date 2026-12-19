import {describe,it,expect} from 'vitest';
import {tools} from '../../config/catalogue';
import {cropConfig,fitRect,initialRect,validateRect,selectRect,polygonBounds,perspectiveSize,homography,fullCorners,rotationSize,dimensions} from '../../lib/crop-formats';
describe('crop geometry',()=>{
 it('all fifteen distinct routes ready and configured',()=>{expect(tools.filter(t=>t.category==='image-cropping'&&t.ready).map(t=>t.operation)).toEqual(Array.from({length:15},(_,i)=>331+i));expect(cropConfig(332)).toEqual({shape:'ellipse',ratio:[1,1]});expect(cropConfig(345).shape).toBe('perspective');expect(()=>cropConfig(346)).toThrow()});
 it('centered ratios exact',()=>{expect(initialRect(240,180,[16,9])).toEqual({x:0,y:22,width:240,height:135});expect(initialRect(240,180,[9,16])).toEqual({x:70,y:2,width:99,height:176});expect(initialRect(240,180,[1,1])).toEqual({x:30,y:0,width:180,height:180})});
 it('clamps rectangular selection to bounds',()=>{expect(fitRect({x:-2,y:3,width:80,height:99},50,40)).toEqual({x:0,y:3,width:50,height:37})});
 it('handles reverse drag',()=>{expect(selectRect({x:100,y:80},{x:10,y:20},240,180)).toEqual({x:10,y:20,width:90,height:60})});
 it('validates bounds and locked ratio',()=>{expect(()=>validateRect({x:100,y:10,width:100,height:100},120,120)).toThrow();expect(()=>validateRect({x:0,y:0,width:10,height:9},120,120,[1,1])).toThrow();expect(()=>fitRect({x:0,y:0,width:1,height:1},10,10,[16,9])).toThrow()});
 it('polygon trimmed bounds',()=>{expect(polygonBounds([{x:20,y:10},{x:100,y:20},{x:50,y:90}],240,180)).toEqual({x:20,y:10,width:80,height:80});expect(()=>polygonBounds([{x:1,y:1},{x:2,y:2},{x:3,y:3}],10,10)).toThrow()});
 it('perspective full rectangle identity',()=>{const corners=fullCorners(240,180),m=homography(corners);expect(perspectiveSize(corners,240,180)).toEqual({width:240,height:180});expect(m(.25,.5)).toEqual({x:60,y:90})});
 it('projective mapping fixes all four corners and nonaffine center',()=>{const p=[{x:20,y:10},{x:200,y:30},{x:220,y:170},{x:10,y:150}],m=homography(p);for(const [i,u,v] of [[0,0,0],[1,1,0],[2,1,1],[3,0,1]]){expect(m(u,v).x).toBeCloseTo(p[i].x);expect(m(u,v).y).toBeCloseTo(p[i].y)}expect(m(.5,.5).x).not.toBeCloseTo(p.reduce((a,b)=>a+b.x,0)/4)});
 it('rejects crossed, concave, out-of-bounds quadrilateral',()=>{const p=fullCorners(100,100);expect(()=>perspectiveSize([p[0],p[2],p[1],p[3]],100,100)).toThrow();expect(()=>perspectiveSize([p[0],p[1],{x:10,y:10},p[3]],100,100)).toThrow();expect(()=>perspectiveSize([p[0],{x:101,y:0},p[2],p[3]],100,100)).toThrow()});
 it('exact orthogonal rotation and expanded arbitrary rotation',()=>{expect(rotationSize(240,180,90)).toEqual({width:180,height:240});expect(rotationSize(240,180,180)).toEqual({width:240,height:180});expect(rotationSize(240,180,45)).toEqual({width:297,height:297})});
 it('straightening trims instead of expanding',()=>{const s=rotationSize(240,180,10,true);expect(s.width).toBeLessThan(240);expect(s.height).toBeLessThan(180);expect(s.width/s.height).toBeCloseTo(240/180,1);expect(rotationSize(240,180,0,true)).toEqual({width:240,height:180})});
 it('output caps and malformed sizes',()=>{expect(()=>dimensions(4000,4000)).toThrow();expect(()=>dimensions(0,10)).toThrow();expect(()=>rotationSize(240,180,Infinity)).toThrow()});
});
