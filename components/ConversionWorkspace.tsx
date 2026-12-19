'use client';
import {useEffect,useRef,useState} from 'react';
import {UploadCloud,FileText,ShieldCheck,Download,X,Play,Pause,Square,Volume2} from 'lucide-react';
import {readSource,type Source} from '@/lib/pdf';
import {convertPdf,selectedPages,conversionLimits,imageOps,zipConverted,type Converted,type ConversionOptions} from '@/lib/conversion';
import {saveBlob} from '@/lib/download';
import type {Tool} from '@/config/catalogue';
const sizes=(n:number)=>n>=1048576?(n/1048576).toFixed(2)+' MB':(n/1024).toFixed(1)+' KB';
const notes:Record<number,string>={
 50:'BMP files use uncompressed 24-bit RGB and can be large.',51:'TIFF files use baseline uncompressed RGB, one file per page.',
 53:'Exports readable text in basic HTML, not the original design.',54:'Exports escaped text with page headings, not reconstructed formatting.',
 56:'Rows and columns are inferred from text positions. Output contains page, row, column and text fields; review table data.',
 57:'Encodes the entire original PDF as raw Base64 text. This is not compression or encryption.',
 59:'Pages are stacked vertically. Large outputs are automatically scaled to fit canvas limits.',
 60:'Exports small PNG page thumbnails (up to 320 pixels on the longest side).',
 61:'English OCR runs locally on pages without selectable text. Existing text pages are copied. Recognition can be inaccurate and scanned pages are rebuilt; review the text.',
 62:'Word file contains editable extracted text, not a pixel-perfect recreation of fonts, tables, or layouts.',
 63:'Excel contains extracted text cells with page, row and column indices. Table detection is heuristic; formulas and formatting are not reconstructed.',
 64:'Each PDF page becomes a centered image on a PowerPoint slide. Text within slides is not editable.',
 65:'Read extracted text aloud with installed local speech voices only. Voice support varies by browser/device; text download is always available.'
};
export default function ConversionWorkspace({tool}:{tool:Tool}){
 const op=tool.operation,visual=imageOps.includes(op)||op===61,canQuality=[46,47,49,58,59,64].includes(op),canFormat=op===58||op===59;
 const [source,setSource]=useState<Source|null>(null),[range,setRange]=useState(''),[dpi,setDpi]=useState(op===61?200:144),[quality,setQuality]=useState(.85),[format,setFormat]=useState<ConversionOptions['format']>('jpg'),[busy,setBusy]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[jobStatus,setJobStatus]=useState(''),[progress,setProgress]=useState(0),[files,setFiles]=useState<Converted[]>([]),[speechText,setSpeechText]=useState(''),[voices,setVoices]=useState<SpeechSynthesisVoice[]>([]),[voice,setVoice]=useState(''),[speed,setSpeed]=useState(1),[playing,setPlaying]=useState(false),[paused,setPaused]=useState(false),[drag,setDrag]=useState(false);
 const input=useRef<HTMLInputElement>(null),abort=useRef<AbortController|null>(null),seq=useRef(0),speechSeq=useRef(0);
 useEffect(()=>()=>{seq.current++;abort.current?.abort();speechSeq.current++;if(op===65&&'speechSynthesis'in window)window.speechSynthesis.cancel()},[op]);
 useEffect(()=>{if(op!==65||!('speechSynthesis'in window))return;const synth=window.speechSynthesis;const load=()=>setVoices(synth.getVoices().filter(v=>v.localService));load();synth.addEventListener('voiceschanged',load);return()=>synth.removeEventListener('voiceschanged',load)},[op]);
 function stopSpeech(){speechSeq.current++;if(op===65&&'speechSynthesis'in window)window.speechSynthesis.cancel();setPlaying(false);setPaused(false);}
 function clearResults(){stopSpeech();setFiles([]);setSpeechText('');setError('');setNotice('');setProgress(0);}
 function change(fn:()=>void){clearResults();fn();}
 function reset(){seq.current++;abort.current?.abort();setSource(null);setRange('');setLoading(false);setBusy(false);clearResults();if(input.current)input.current.value='';}
 async function choose(list:FileList|File[]){if(busy||loading)return;clearResults();setLoading(true);const token=++seq.current;try{if(list.length!==1)throw Error('Select one PDF.');const f=list[0];if(f.size>conversionLimits.bytes)throw Error('PDF exceeds the 150 MB input limit.');const s=await readSource(f.name,new Uint8Array(await f.arrayBuffer()));if(seq.current===token){setSource(s);setRange(s.count>100?'1-100':'');}}catch(e){if(seq.current===token)setError(e instanceof Error?e.message:String(e));}finally{if(seq.current===token)setLoading(false);if(input.current)input.current.value='';}}
 async function run(){if(!source)return;clearResults();setBusy(true);setJobStatus('Preparing PDF…');const token=++seq.current;const controller=new AbortController();abort.current=controller;
 try{const pages=op===57?[1]:selectedPages(range,source.count);const result=await convertPdf(op,source,{pages,dpi,quality,format},controller.signal,p=>{if(seq.current===token)setProgress(Math.round(p*100))},s=>{if(seq.current===token)setJobStatus(s)});if(seq.current===token&&!controller.signal.aborted){setFiles(result.files);setSpeechText(result.text||'');setNotice(result.warning||'');setProgress(100);}}
 catch(e){if(seq.current===token){if(controller.signal.aborted)setNotice('Conversion cancelled.');else setError(e instanceof Error?e.message:String(e));}}finally{if(seq.current===token){setBusy(false);abort.current=null;}}
 }
 function cancel(){seq.current++;abort.current?.abort();abort.current=null;setBusy(false);setNotice('Conversion cancelled.');setProgress(0);}
 function play(){if(!speechText||!voices.length||!('speechSynthesis'in window))return;stopSpeech();const chosen=voices.find(v=>v.voiceURI===voice)||voices[0];const token=++speechSeq.current;const chunks=speechText.match(/.{1,180}(?:\s|$)|\S{1,180}/gs)||[];let i=0;setPlaying(true);setPaused(false);const next=()=>{if(token!==speechSeq.current)return;if(i>=chunks.length){setPlaying(false);return;}const u=new SpeechSynthesisUtterance(chunks[i++]);u.voice=chosen;u.lang=chosen.lang;u.rate=speed;u.onend=next;u.onerror=()=>{if(token===speechSeq.current){setPlaying(false);setNotice('Local speech playback was unavailable. You can still download the extracted text.')}};window.speechSynthesis.speak(u)};next();}
 async function zip(){try{const result=await zipConverted(files,'converted-pdf.zip');saveBlob(result.blob,result.name)}catch(e){setError('Could not create ZIP: '+String(e));}}
 return <section className="workspace panel">
 <input ref={input} type="file" hidden accept=".pdf,application/pdf" onChange={e=>e.target.files&&void choose(e.target.files)}/>
 <div className={'dropzone '+(drag?'drag':'')} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);void choose(e.dataTransfer.files)}}>
 <UploadCloud size={40}/><h2>{source?'Choose a replacement PDF':'Choose your PDF file'}</h2><button className="primary" disabled={busy||loading} onClick={()=>input.current?.click()}>Select PDF file</button><p>or drag and drop here · up to 150 MB</p></div>
 <div className="privacy"><ShieldCheck size={17}/> Processing stays in your browser. No file uploads.</div>
 {notes[op]&&<p className="notice">{notes[op]}</p>}
 {error&&<p className="error" role="alert">{error}</p>}{notice&&<p className="notice" role="status">{notice}</p>}{loading&&<p role="status">Reading PDF…</p>}
 {source&&<><div className="row spaced"><h2>Selected PDF</h2><button disabled={busy} onClick={reset}><X size={16}/> Clear</button></div><ul className="file-list"><li><FileText size={20}/><span>{source.name}<small>{source.count} pages · {sizes(source.bytes.length)}</small></span></li></ul>
 <fieldset disabled={busy||loading}><div className="settings compression-settings">
 {op!==57&&<label className="field">Pages (blank = all, max 100)<input placeholder="e.g. 1,3-5" value={range} onChange={e=>change(()=>setRange(e.target.value))}/></label>}
 {visual&&op!==60&&<label className="field">Resolution (DPI)<select value={dpi} onChange={e=>change(()=>setDpi(Number(e.target.value)))}>{[36,72,96,120,144,150,200,300].map(d=><option key={d} value={d}>{d} DPI</option>)}</select></label>}
 {canFormat&&<label className="field">Image format<select value={format} onChange={e=>change(()=>setFormat(e.target.value as ConversionOptions['format']))}><option value="jpg">JPG</option><option value="png">PNG</option><option value="webp">WebP</option></select></label>}
 {canQuality&&(!canFormat||format!=='png')&&<label className="field">Image quality ({Math.round(quality*100)}%)<input type="range" min={.1} max={1} step={.05} value={quality} onChange={e=>change(()=>setQuality(Number(e.target.value)))}/></label>}
 </div><button className="primary wide" onClick={()=>void run()}>{op===65?'Extract text for reading':'Convert PDF'}</button></fieldset>
 {busy&&<div className="row" role="status"><progress value={progress} max={100}/><span>{progress}%</span><span>{jobStatus}</span><button onClick={cancel}>Cancel</button></div>}
 {!!files.length&&<div className="results" aria-live="polite"><h2>Ready to download</h2>{files.map((f,i)=><div className="compression-result" key={i}><div className="row spaced"><div><strong>{f.name}</strong><small>{sizes(f.blob.size)}</small></div><button onClick={()=>saveBlob(f.blob,f.name)}><Download size={16}/> Download</button></div>{f.preview&&i<12&&<ImagePreview blob={f.blob}/>}</div>)}{files.length>1&&<button className="primary" onClick={()=>void zip()}><Download size={16}/> Download all (ZIP)</button>}</div>}
 {op===65&&speechText&&<div className="panel speech-panel"><h2><Volume2 size={20}/> Read aloud</h2>{voices.length?<><label className="field">Local voice<select value={voice} onChange={e=>{stopSpeech();setVoice(e.target.value)}}>{<option value="">Default installed voice</option>}{voices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}</select></label><label className="field">Speed ({speed.toFixed(1)}×)<input type="range" min={.5} max={2} step={.1} value={speed} onChange={e=>{stopSpeech();setSpeed(Number(e.target.value))}}/></label><div className="row"><button onClick={play} disabled={playing}><Play size={16}/> Play</button><button disabled={!playing} onClick={()=>{if(paused){window.speechSynthesis.resume();setPaused(false)}else{window.speechSynthesis.pause();setPaused(true)}}}><Pause size={16}/>{paused?'Resume':'Pause'}</button><button disabled={!playing} onClick={stopSpeech}><Square size={16}/> Stop</button></div></>:<p className="notice">No installed local speech voice is available in this browser. Download the extracted text instead.</p>}<label className="field">Extracted text<textarea readOnly rows={8} value={speechText}/></label></div>}
 </>}
 <p className="fine">Encrypted PDFs are not supported. Image dimensions are capped for browser memory. Always review the converted output.</p>
 </section>
}
/* eslint-disable @next/next/no-img-element */
function ImagePreview({blob}:{blob:Blob}){const [url,setUrl]=useState('');useEffect(()=>{const u=URL.createObjectURL(blob);const timer=setTimeout(()=>setUrl(u),0);return()=>{clearTimeout(timer);URL.revokeObjectURL(u)}},[blob]);return url?<img src={url} alt="Converted page preview" className="conversion-preview"/>:null;}
