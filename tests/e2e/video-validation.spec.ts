import {test,expect} from '@playwright/test';
import {join} from 'node:path';
const fixture=join(process.cwd(),'tests','fixtures','video','sample.mp4');
test('engine lazy load and cancellation',async({page})=>{
 const core:string[]=[];page.on('request',r=>{if(r.url().includes('/ffmpeg/'))core.push(r.url())});
 await page.goto('/tools/video-to-gif-converter/');await page.getByLabel('Choose video files').setInputFiles(fixture);
 await expect(page.getByRole('button',{name:'Process video'})).toBeEnabled();expect(core).toEqual([]);
 await page.getByRole('button',{name:'Process video'}).click();await page.getByRole('button',{name:'Cancel processing'}).click();await expect(page.getByText('Cancelled.',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Process video'})).toBeEnabled();
});
test('unsupported media is rejected',async({page})=>{
 await page.goto('/tools/video-compressor/');await page.getByLabel('Choose video files').setInputFiles({name:'bad.txt',mimeType:'text/plain',buffer:Buffer.from('Not media')});await page.getByRole('button',{name:'Process video'}).click();await expect(page.locator('.video-workspace [role=alert]')).toContainText('Select supported media');
});
test('invalid trim range is reported',async({page})=>{
 await page.goto('/tools/video-trimmer/');await page.getByLabel('Choose video files').setInputFiles(fixture);await page.getByLabel('Start time (seconds)').fill('1.5');await page.getByLabel('End time (seconds)').fill('0.5');await page.getByRole('button',{name:'Process video'}).click();await expect(page.locator('.video-workspace [role=alert]')).toContainText('Choose a valid start and end',{timeout:30000});
});
