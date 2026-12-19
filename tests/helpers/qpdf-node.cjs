// Test-only native Node wrapper around the same pinned WASM CLI. No production server.
global.fetch=undefined;
const fs=require('node:fs'),qpdf=require('@jspawn/qpdf-wasm');
(async()=>{const req=JSON.parse(fs.readFileSync(0,'utf8')),messages=[],warnings=[],log=console.log,warn=console.warn,err=console.error;
console.log=(...a)=>messages.push(a.join(' '));console.warn=(...a)=>warnings.push(a.join(' '));console.error=(...a)=>warnings.push(a.join(' '));
let result;try{const m=await qpdf();m.FS.writeFile('/input.pdf',Buffer.from(req.bytes,'base64'));const code=m.callMain(req.args);let bytes;try{bytes=Buffer.from(m.FS.readFile('/output.pdf')).toString('base64')}catch{}result={code,stdout:messages.join('\n'),stderr:warnings.join('\n'),bytes};}catch(e){result={code:-1,stdout:'',stderr:String(e)}}finally{console.log=log;console.warn=warn;console.error=err}process.exitCode=0;process.stdout.write(JSON.stringify(result));})()
