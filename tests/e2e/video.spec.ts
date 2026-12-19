import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import JSZip from 'jszip';
import {tools} from '../../config/catalogue';
test.describe.configure({mode:'parallel'});
const fixture=(n:string)=>join(process.cwd(),'tests','fixtures','video',n);
const exts:Record<number,string>={501:'gif',503:'webm',511:'webp',512:'zip',515:'webm',516:'mov',524:'zip',541:'mp3',542:'wav',545:'png',546:'png',549:'json'};
const sources:Record<number,string>={502:'gif',504:'webm',505:'mov',506:'avi',507:'mkv',508:'mpg',509:'3gp',510:'flv'};
for(let op=501;op<=550;op++)test('video operation '+op,async({page})=>{
 test.setTimeout(90000);
 const requests:string[]=[],uploads:string[]=[];page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:4173/'))requests.push(r.url());if(!['GET','HEAD'].includes(r.method()))uploads.push(r.url())});
 await page.goto('/tools/'+tools.find(t=>t.operation===op)!.slug+'/');await expect(page.locator('.video-workspace')).toBeVisible();
 await page.getByLabel('Choose video files').setInputFiles(op===525?[fixture('sample.mp4'),fixture('sample.webm')]:fixture(op===550?'metadata.mp4':'sample.'+(sources[op]||'mp4')));
 if(op===544)await page.getByLabel('Choose replacement audio').setInputFiles(fixture('audio.wav'));
 if(op===548)await page.getByLabel('Choose watermark image').setInputFiles(fixture('logo.png'));
 if(op===501||op===511)await page.getByLabel('Width (px)').fill('176');
 if(op>=513&&op<=521||op===523||op===525||op>=534&&op<=540){await page.getByLabel('Width (px)').fill('176');await page.getByLabel('Height (px)').fill('144')}
 if(op===521)await page.getByLabel('Target size (MB)').fill('0.1');
 if(op===526){await page.getByLabel('Crop width (px)').fill('100');await page.getByLabel('Crop height (px)').fill('100')}
 if(op===522||op===523){await page.getByLabel('Start time (seconds)').fill('0.5');await page.getByLabel('End time (seconds)').fill('1.5')}
 if(op===550)await page.setViewportSize({width:390,height:844});
 await page.getByRole('button',{name:op===549?'Inspect metadata':'Process video',exact:true}).click();
 const ready=page.getByRole('heading',{name:'Ready to download'}),err=page.locator('.video-workspace [role=alert]');await expect(ready.or(err)).toBeVisible({timeout:70000});if(await err.count())throw Error(await err.innerText());
 const dl=page.waitForEvent('download');await page.getByRole('button',{name:'Download output'}).click();const d=await dl;const path=(await d.path())!,b=await readFile(path),ext=exts[op]||'mp4';expect(d.suggestedFilename()).toMatch(new RegExp('\\.'+ext+'$'));expect(b.length).toBeGreaterThan(20);
 if(ext==='mp4'||ext==='mov')expect(b.toString('ascii',4,8)).toBe('ftyp');
 if(ext==='webm')expect(b.subarray(0,4).toString('hex')).toBe('1a45dfa3');
 if(ext==='gif')expect(b.toString('ascii',0,3)).toBe('GIF');
 if(ext==='webp')expect(b.toString('ascii',8,12)).toBe('WEBP');
 if(ext==='wav')expect(b.toString('ascii',0,4)).toBe('RIFF');
 if(ext==='png')expect(b.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');
 if(ext==='zip'){const z=await JSZip.loadAsync(b);expect(Object.keys(z.files).length).toBeGreaterThan(1)}
 if(ext==='json'){const j=JSON.parse(b.toString());expect(j.streams.some((s:{codec_type:string})=>s.codec_type==='video')).toBe(true)}
 if(['mp4','mov','webm','mp3','wav','gif','webp','png'].includes(ext)){
 const probe=spawnSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',path],{encoding:'utf8'});if(!probe.error){expect(probe.status).toBe(0);const p=JSON.parse(probe.stdout);expect(p.streams.length).toBeGreaterThan(0);if(op===550){expect(JSON.stringify(p)).not.toContain('PrivateFixture');expect(JSON.stringify(p)).not.toContain('ConfidentialFixture');expect(JSON.stringify(p)).not.toContain('PrivateVideoStream')}if(op===543)expect(p.streams.some((s:{codec_type:string})=>s.codec_type==='audio')).toBe(false);if(op===544)expect(p.streams.some((s:{codec_type:string})=>s.codec_type==='audio')).toBe(true);if(op===526)expect(p.streams[0].width).toBe(100);if(op===527)expect(p.streams[0].width).toBe(144);if(op===522||op===523)expect(Number(p.format.duration)).toBeCloseTo(1,0);if(op===525||op===533)expect(Number(p.format.duration)).toBeCloseTo(4,0);}}
 expect(requests).toEqual([]);expect(uploads).toEqual([]);if(op===550)expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
