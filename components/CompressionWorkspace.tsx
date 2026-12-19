'use client';
import {useState,useRef,useEffect} from 'react';
import {UploadCloud,FileText,ShieldCheck,Download,CheckCircle2,AlertTriangle,X} from 'lucide-react';
import type {Tool} from '@/config/catalogue';
import {readSource,type Source} from '@/lib/pdf';
import {kbForName,limits,optimize,savings,type CompressionSettings,type Optimized} from '@/lib/compression';
import {rasterize} from '@/lib/compression-render';
import {downloadZip,pdfBlob,saveBlob} from '@/lib/download';

function bytes(n:number){return n>=1024*1024?(n/1024/1024).toFixed(2)+' MB':(n/1024).toFixed(1)+' KB';}
export default function CompressionWorkspace({tool}:{tool:Tool}){
 const op=tool.operation,batch=op===41,metadata=op===43,transform=[42,44,45].includes(op),targetPreset=kbForName(tool.name),custom=op===40,hasTarget=targetPreset!==undefined||custom;
 const [sources,setSources]=useState<Source[]>([]),[results,setResults]=useState<Optimized[]>([]),[mode,setMode]=useState<'preserve'|'raster'>(hasTarget?'raster':'preserve'),[dpi,setDpi]=useState(144),[quality,setQuality]=useState(.75),[threshold,setThreshold]=useState(165),[target,setTarget]=useState(500),[busy,setBusy]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[progress,setProgress]=useState(0),[drag,setDrag]=useState(false),[agree,setAgree]=useState(false);
 const picker=useRef<HTMLInputElement>(null),abort=useRef<AbortController|null>(null),seq=useRef(0);
 useEffect(()=>()=>{abort.current?.abort();seq.current++},[]);
 const warnLoss=!metadata&&(transform||mode==='raster');
 const clearOutput=()=>{setResults([]);setError('');setNotice('');setProgress(0);};
 async function addFiles(input:FileList|File[]){if(busy||loading)return;clearOutput();setLoading(true);const token=++seq.current;
  try{const files=Array.from(input);if(!files.length)return;if(!batch&&files.length!==1)throw Error('Select one PDF. Use Batch PDF Compressor for multiple files.');
   if(files.length>limits.maxFiles||files.reduce((sum,f)=>sum+f.size,0)>limits.maxBytes)throw Error('File limit: 20 PDFs and 150 MB combined.');
   const next:Source[]=[];for(const f of files){next.push(await readSource(f.name,new Uint8Array(await f.arrayBuffer())));if(seq.current!==token)return;}
   if(next.reduce((sum,s)=>sum+s.count,0)>limits.maxPages)throw Error('Combined page limit is 300.');
   if(seq.current===token){setSources(next);setAgree(false);}
  }catch(e){if(seq.current===token)setError(e instanceof Error?e.message:String(e));}
  finally{if(seq.current===token)setLoading(false);if(picker.current)picker.current.value='';}
 }
 function change(fn:()=>void){clearOutput();fn();}
 function reset(){seq.current++;abort.current?.abort();abort.current=null;setSources([]);clearOutput();setAgree(false);setBusy(false);setLoading(false);if(picker.current)picker.current.value='';}
 async function run(){
  clearOutput();setBusy(true);const controller=new AbortController();abort.current=controller;const token=++seq.current;
  const opts:CompressionSettings={mode:transform?'raster':mode,dpi,quality,threshold,color:op===44?'gray':op===45?'bw':'color',targetKB:targetPreset??(custom?target:undefined)};
  const done:Optimized[]=[];const errors:string[]=[];
  try{for(let i=0;i<sources.length;i++){
    if(controller.signal.aborted||seq.current!==token)break;
    try{const r=await optimize(sources[i],opts,rasterize,controller.signal,f=>{if(seq.current===token)setProgress(Math.round(100*(i+f)/sources.length));},metadata?'metadata':transform?'transform':'compress');if(seq.current===token&&!controller.signal.aborted){done.push(r);setResults([...done]);}}
    catch(e){if(controller.signal.aborted)break;errors.push(sources[i].name+': '+(e instanceof Error?e.message:String(e)));if(!batch)break;}
   }
   if(seq.current===token){if(controller.signal.aborted)setNotice('Processing cancelled. Completed files are still available.');else if(errors.length)setError(errors.join(' · '));else setProgress(100);}
  }finally{if(seq.current===token){setBusy(false);abort.current=null;}}
 }
 const name=metadata?'Remove metadata':transform?tool.name:batch?'Compress all PDFs':'Compress PDF';
 return <section className="workspace panel">
  <input ref={picker} type="file" accept=".pdf,application/pdf" multiple={batch} hidden onChange={e=>e.target.files&&void addFiles(e.target.files)}/>
  <div className={'dropzone '+(drag?'drag':'')} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);void addFiles(e.dataTransfer.files)}}>
    <UploadCloud size={40}/><h2>{sources.length?'Choose replacement PDF files':'Choose your PDF '+(batch?'files':'file')}</h2>
    <button className="primary" onClick={()=>picker.current?.click()} disabled={busy||loading}>{batch?'Select PDF files':'Select PDF file'}</button><p>or drag and drop here · up to 150 MB total, 300 pages</p>
  </div>
  <div className="privacy"><ShieldCheck size={17}/> Your PDFs are processed on this device. No file uploads.</div>
  {error&&<p role="alert" className="error">{error}</p>}{notice&&<p role="status" className="notice">{notice}</p>}
  {loading&&<p role="status">Reading and validating PDFs…</p>}
  {!!sources.length&&<>
   <div className="row spaced"><h2>Files ({sources.length})</h2><button disabled={busy} onClick={reset}><X size={16}/> Clear all</button></div>
   <ul className="file-list">{sources.map((s,i)=><li key={i}><FileText size={21}/><span>{s.name}<small>{s.count} pages · {bytes(s.bytes.length)}</small></span></li>)}</ul>
   <fieldset disabled={busy||loading}>
    <div className="settings compression-settings">
     {hasTarget&&<div className="target-box"><strong>Maximum output size</strong>{custom?<label className="field">Target size (KB, 1 KB = 1024 bytes)<input type="number" min={1} max={102400} value={target} onChange={e=>change(()=>setTarget(Number(e.target.value)))}/></label>:<span>{tool.name.split(' to ')[1]} ({bytes(targetPreset!*1024)})</span>}<small>We try progressively stronger settings. The target is not guaranteed.</small></div>}
     {!metadata&&!transform&&<label className="field">Compression method<select value={mode} onChange={e=>change(()=>{setMode(e.target.value as 'preserve'|'raster');setAgree(false)})}><option value="preserve">Preserve text & vector content (best-effort rewrite)</option><option value="raster">Stronger compression (image-based PDF)</option></select></label>}
     {warnLoss&&<>
       <div className="compression-fields"><label className="field">{hasTarget?'Starting resolution':'Page resolution'} (DPI)<select value={dpi} onChange={e=>change(()=>setDpi(Number(e.target.value)))}>{[36,50,72,96,120,144,150,200,300].map(d=><option key={d} value={d}>{d} DPI</option>)}</select></label>
       {op!==45&&<label className="field">JPEG quality ({Math.round(quality*100)}%)<input type="range" min={0.08} max={1} step={.01} value={quality} onChange={e=>change(()=>setQuality(Number(e.target.value)))}/></label>}
       {op===45&&<label className="field">Black/white threshold ({threshold})<input type="range" min={0} max={255} value={threshold} onChange={e=>change(()=>setThreshold(Number(e.target.value)))}/></label>}</div>
       <div className="notice"><strong><AlertTriangle size={17} style={{display:'inline',verticalAlign:'middle'}}/> Image-based output</strong><p>Every page becomes an image. Searchable text, form fields, links and signatures may be lost. Readability can decrease at low resolution. Large pages are subject to a pixel cap.{op===42?' This reduces whole-page resolution, not individual embedded images.':''}</p><label><input type="checkbox" checked={agree} onChange={e=>setAgree(e.target.checked)}/> I accept these changes and will review the output.</label></div>
     </>}
     {!metadata&&!transform&&mode==='preserve'&&<p className="fine">Rewrites the PDF using compressed object streams without rasterizing text. If the result is larger, the original is returned. Stronger size reductions may require image-based compression.</p>}
     {metadata&&<p className="notice">Removes standard document information and XMP metadata. This is not redaction or a complete privacy scrub: visible identifiers, attachments, annotations and other hidden content may still exist.</p>}
    </div>
    <button className="primary wide" disabled={warnLoss&&!agree} onClick={()=>void run()}>{name}</button>
   </fieldset>
   {busy&&<div className="row" role="status"><progress value={progress} max={100}/><span>{progress}%</span><button onClick={()=>abort.current?.abort()}>Cancel</button></div>}
   {!!results.length&&<div className="results" aria-live="polite"><h2>Ready to download</h2>{results.map((r,i)=><div className="compression-result" key={i}>
    <div className="row spaced"><strong>{r.name}</strong><button onClick={()=>saveBlob(pdfBlob(r.bytes),r.name)}><Download size={16}/> PDF</button></div>
    <div className="size-comparison"><div><small>Original size</small><strong>{bytes(r.originalBytes)}</strong></div><div><small>Output size</small><strong>{bytes(r.bytes.length)}</strong></div><div><small>Size change</small><strong>{savings(r.originalBytes,r.bytes.length)>=0? savings(r.originalBytes,r.bytes.length).toFixed(1)+'% smaller':(-savings(r.originalBytes,r.bytes.length)).toFixed(1)+'% larger'}</strong></div></div>
    <small>{r.pages} pages · {r.method==='original'?'Original retained':r.method==='rewrite'?'Object-stream rewrite':r.method==='metadata'?'Metadata removed':'Image-based PDF · up to '+r.dpi+' DPI'}{r.quality!==undefined&&op!==45?' · JPEG '+Math.round(r.quality*100)+'%':''}</small>
    {r.targetMet!==undefined&&<p className={r.targetMet?'privacy':'notice'}>{r.targetMet?<CheckCircle2 size={17}/>:<AlertTriangle size={17} style={{display:'inline'}}/>} {r.targetMet?'Target met':'Target not reached'} — maximum {bytes(r.targetBytes!)}</p>}
    {r.warning&&<p className="notice">{r.warning}</p>}
   </div>)}{results.length>1&&!busy&&<button className="primary" onClick={()=>void downloadZip(results,'optimized-pdfs')}><Download size={16}/> Download all (ZIP)</button>}</div>}
  </>}
  <p className="fine">Encrypted PDFs are not supported. Rewriting or rendering may invalidate digital signatures. Keep an unchanged backup of your document.</p>
 </section>
}
