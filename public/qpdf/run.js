// QPDF CLI runs entirely inside a disposable local worker.
self.onmessage=async(ev)=>{
 const messages=[],warnings=[];const oldLog=console.log,oldWarn=console.warn,oldError=console.error;
 console.log=(...a)=>messages.push(a.join(' '));console.warn=(...a)=>warnings.push(a.join(' '));console.error=(...a)=>warnings.push(a.join(' '));
 try{
  if(!self.crypto||!self.crypto.getRandomValues)throw Error('Secure browser randomness is unavailable.');
  importScripts('/qpdf/qpdf.js');
  const m=await self.Module({locateFile:p=>'/qpdf/'+p});
  m.FS.writeFile('/input.pdf',new Uint8Array(ev.data.bytes));
  const code=m.callMain(ev.data.args);
  let bytes;try{bytes=m.FS.readFile('/output.pdf').slice().buffer}catch{}
  const result={code,stdout:messages.join('\n'),stderr:warnings.join('\n'),bytes};
  if(bytes)self.postMessage(result,[bytes]);else self.postMessage(result);
 }catch{self.postMessage({code:-1,stdout:'',stderr:'Local QPDF engine failed.'})}
 finally{console.log=oldLog;console.warn=oldWarn;console.error=oldError;}
};
