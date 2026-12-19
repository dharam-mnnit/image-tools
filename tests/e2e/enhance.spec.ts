import {test,expect,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {tools} from '../../config/catalogue';
import {imageHeader} from '../../lib/image-compression-formats';
const path='tests/fixtures/enhance/';
async function choose(page:Page,op:number,file='color.png'){await page.goto('/tools/'+tools.find(t=>t.operation===op)!.slug+'/');await page.locator('.enhance-workspace input[type=file]').first().setInputFiles(path+file);await expect(page.getByRole('img',{name:'Original image'})).toBeVisible()}
async function run(page:Page){await page.getByRole('button',{name:'Process image'}).click();await expect(page.getByRole('img',{name:'Edited result'})).toBeVisible({timeout:60000})}
async function download(page:Page){const e=page.waitForEvent('download');await page.getByRole('button',{name:'Download image'}).click();return readFile((await (await e).path())!)}
async function pixels(page:Page,alt='Edited result'){return page.getByRole('img',{name:alt}).evaluate(async(img:HTMLImageElement)=>{await img.decode();const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const ctx=c.getContext('2d')!;ctx.drawImage(img,0,0);const p=(x:number,y:number)=>Array.from(ctx.getImageData(Math.floor(c.width*x),Math.floor(c.height*y),1,1).data);return{w:c.width,h:c.height,left:p(.22,.3),right:p(.8,.3),edge:p(.48,.3),corner:p(0,0),partial:p(.04,.05),all:Array.from(ctx.getImageData(0,0,c.width,c.height).data)}})}
const R=[50,100,150,255];
for(const op of [346,347,348,349,350,351,352,353,354,355,356,357,358,359,360,361,364])test('real editing route '+op,async({page})=>{
 await choose(page,op,op===351?'blurred.png':op===358?'noise.png':'color.png');
 if(op===346){await page.getByLabel('Brightness',{exact:true}).press('ArrowRight');await page.locator('.enhance-settings select').first().selectOption('invert')}
 const before=await pixels(page,'Original image');await run(page);const after=await pixels(page);
 expect(after.w).toBe(32);expect(after.h).toBe(24);expect(after.all).not.toEqual(before.all);
 if(op===347||op===350||op===360||op===364)expect(after.left[0]).toBeGreaterThan(R[0]);
 if(op===348)expect(after.left[0]).toBeLessThan(R[0]);
 if(op===349)expect(after.left[2]-after.left[0]).toBeGreaterThan(100);
 if(op===352)expect(after.edge[0]).toBeGreaterThan(before.edge[0]);
 if(op===354)expect(after.left[0]).toBe(after.left[1]);
 if(op===355)expect(after.left.slice(0,3)).toEqual([0,0,0]);
 if(op===356)expect(after.left).toEqual([205,155,105,255]);
 if(op===357)expect(after.left[0]).toBeGreaterThan(after.left[2]);
 if(op===358)expect(after.left).toEqual(R);
 if(op===359)expect(after.left[0]).toBeGreaterThan(R[0]);
 expect(imageHeader(await download(page))).toMatchObject({format:'png',width:32,height:24});
});
test('ESRGAN local learned 2x model and privacy',async({page})=>{test.setTimeout(90000);const remote:string[]=[],posts:string[]=[],modelRequests:string[]=[];page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:4173/'))remote.push(r.url());if(!['GET','HEAD'].includes(r.method()))posts.push(r.url());if(r.url().includes('esrgan-x2'))modelRequests.push(r.url())});await choose(page,362);await run(page);const p=await pixels(page);expect([p.w,p.h]).toEqual([64,48]);expect(p.left[3]).toBe(255);expect(p.left[0]).toBeLessThan(p.right[0]);expect(modelRequests.some(u=>u.endsWith('model.json'))).toBe(true);expect(modelRequests.some(u=>u.endsWith('.bin'))).toBe(true);expect(remote).toEqual([]);expect(posts).toEqual([]);expect(imageHeader(await download(page))).toMatchObject({format:'png',width:64,height:48})});
test('learned deblur actually changes blurred edge',async({page})=>{await choose(page,363,'blurred.png');const b=await pixels(page,'Original image');await run(page);const a=await pixels(page);expect(a.all).not.toEqual(b.all);expect(a.edge[0]).toBeLessThan(b.edge[0]);expect(imageHeader(await download(page))).toMatchObject({format:'png',width:32,height:24})});
test('reference guided colourization uses colour reference',async({page})=>{await choose(page,365,'gray.png');await page.getByRole('button',{name:'Process image'}).click();await expect(page.locator('.enhance-workspace [role=alert]')).toContainText('reference');await page.locator('.enhance-workspace input[type=file]').nth(1).setInputFiles(path+'color.png');await expect(page.getByRole('img',{name:'Colour reference'})).toBeVisible();await run(page);const p=await pixels(page);expect(p.left[0]).not.toBe(p.left[2]);expect(p.right[0]).not.toBe(p.right[2]);expect(imageHeader(await download(page))).toMatchObject({format:'png',width:32,height:24})});
test('mobile, alpha preserved, reset, JPEG output and privacy',async({page})=>{await page.setViewportSize({width:390,height:844});const remote:string[]=[],posts:string[]=[];page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:4173/'))remote.push(r.url());if(!['GET','HEAD'].includes(r.method()))posts.push(r.url())});await choose(page,347,'alpha.png');await run(page);const p=await pixels(page);expect(p.corner[3]).toBe(0);expect(p.partial[3]).toBe(128);await page.getByRole('button',{name:'Reset settings'}).click();await page.getByLabel('Output format').selectOption('jpeg');await run(page);expect(imageHeader(await download(page)).format).toBe('jpeg');expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);expect(remote).toEqual([]);expect(posts).toEqual([])});
test('WebP input and output, invalid file',async({page})=>{await choose(page,356,'color.webp');await page.getByLabel('Output format').selectOption('webp');await run(page);expect(imageHeader(await download(page))).toMatchObject({format:'webp',width:32,height:24});await page.locator('.enhance-workspace input[type=file]').first().setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('bad')});await expect(page.locator('.enhance-workspace [role=alert]')).toBeVisible()});
