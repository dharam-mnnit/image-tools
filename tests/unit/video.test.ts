import {describe,it,expect} from 'vitest';
import {videoNames,defaultVideoOptions,inspectProbe,range,splitRanges,atempo,fitFilter,targetBitrate,cropFilter,outputSize} from '../../lib/video-formats';
describe('video specs',()=>{
 it('50 unique tools',()=>expect(new Set(videoNames).size).toBe(50));
 it('probe validates duration and dimensions',()=>{expect(inspectProbe({streams:[{codec_type:'video',width:176,height:144},{codec_type:'audio'}],format:{duration:'2'}})).toMatchObject({duration:2,audio:true});expect(()=>inspectProbe({streams:[]})).toThrow()});
 it('range validates and clamps end',()=>{expect(range(1,2,2)).toEqual([1,2]);expect(()=>range(2,1,3)).toThrow()});
 it('splits in order',()=>expect(splitRanges(2.5,1)).toEqual([[0,1],[1,2],[2,2.5]]));
 it('bounds tempo',()=>{expect(atempo(.25)).toBe('atempo=0.5,atempo=0.5');expect(atempo(8)).toBe('atempo=2,atempo=2,atempo=2');expect(()=>atempo(0)).toThrow()});
 it('even dimensions and contain fit',()=>{expect(outputSize(641,361)).toEqual([640,360]);expect(fitFilter(640,360,'contain')).toContain('pad=640:360');expect(()=>outputSize(1920,1920)).toThrow()});
 it('target bitrate and invalid target',()=>{expect(targetBitrate(1024*1024,10,true)).toBeGreaterThan(100);expect(()=>targetBitrate(0,0,true)).toThrow()});
 it('crop within source',()=>{expect(cropFilter(defaultVideoOptions(526),176,144)).toBe('crop=160:120:0:0');expect(()=>cropFilter(defaultVideoOptions(526),100,100)).toThrow()});
});
