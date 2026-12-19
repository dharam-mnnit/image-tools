import {describe,it,expect} from 'vitest';
import {tools} from '../../config/catalogue';
import {chosenSize,socialConfig,socialDefaults,positionImage,guideRect,validStickerMargin,stickerTarget} from '../../lib/social-formats';
describe('social media presets and geometry',()=>{
 it('all fifteen routes active',()=>expect(tools.filter(t=>t.category==='social-media'&&t.ready).map(t=>t.operation)).toEqual(Array.from({length:15},(_,i)=>396+i)));
 it('default dimensions exact',()=>expect(Array.from({length:15},(_,i)=>{const s=chosenSize(396+i,0);return [s.width,s.height]})).toEqual([[1080,1080],[1080,1920],[1080,1920],[1280,720],[1280,720],[2560,1440],[851,315],[400,400],[400,400],[1584,396],[640,640],[512,512],[1500,500],[1000,1500],[1080,1080]]));
 it('alternate 4K and portrait presets',()=>{expect(chosenSize(399,2)).toMatchObject({width:3840,height:2160});expect(chosenSize(396,2)).toMatchObject({width:1080,height:1440})});
 it('cover focuses without distortion',()=>{const p=positionImage(240,120,100,100,'cover',100,100,50);expect(p.x).toBeCloseTo(-100);expect(p.y).toBeCloseTo(0);expect(p.width).toBeCloseTo(200);expect(p.height).toBeCloseTo(100)});
 it('contain centers and preserves aspect',()=>{const p=positionImage(240,120,100,100,'contain',100,50,50);expect(p.x).toBeCloseTo(0);expect(p.y).toBeCloseTo(25);expect(p.width).toBeCloseTo(100);expect(p.height).toBeCloseTo(50)});
 it('sticker margins preserve 512 canvas',()=>expect(positionImage(200,200,512,512,'contain',100,50,50,16)).toEqual({x:16,y:16,width:480,height:480}));
 it('zoom and position',()=>expect(positionImage(200,200,100,100,'cover',200,0,100)).toEqual({x:0,y:-100,width:200,height:200}));
 it('rejects invalid options',()=>{expect(()=>chosenSize(396,99)).toThrow();expect(()=>validStickerMargin(0)).toThrow();expect(()=>positionImage(1,1,50,50,'cover',0,50,50)).toThrow()});
 it('safe-area is scaled',()=>{expect(guideRect('youtube',2048,1152)?.width).toBeCloseTo(1235);expect(guideRect('youtube',2048,1152)?.height).toBeCloseTo(338);expect(guideRect('reel',1080,1920)?.height).toBe(1440)});
 it('sticker defaults fix format and cap',()=>{expect(socialDefaults(407)).toMatchObject({format:'webp',fit:'contain',background:'transparent'});expect(stickerTarget).toBe(100000);expect(socialConfig(399).maker).toBe(true)});
});
