'use client';
/* eslint-disable @next/next/no-img-element -- local blob images */
import {useEffect,useRef,useState} from 'react';
import {UploadCloud,ShieldCheck,Download,RotateCcw} from 'lucide-react';
import type {Tool} from '@/config/catalogue';
import {readBackground,type BackgroundSource} from '@/lib/background';
import {editMode,settingsFor,type Settings} from '@/lib/enhance-formats';
import {editImage,type EditOutput} from '@/lib/enhance';
import {saveBlob} from '@/lib/download';
function Preview({blob,alt}:{blob:Blob;alt:string}){const [url,setUrl]=useState('');useEffect(()=>{const u=URL.createObjectURL(blob),t=setTimeout(()=>setUrl(u),0);return()=>{clearTimeout(t);URL.revokeObjectURL(u)}},[blob]);return url?<img src={url} alt={alt}/>:null}
export default function EnhanceWorkspace({tool}:{tool:Tool}){
 const mode=editMode(tool.operation),all=mode==='editor';const [source,setSource]=useState<BackgroundSource|null>(null),[reference,setReference]=useState<BackgroundSource|null>(null),[settings,setSettings]=useState(()=>settingsFor(mode)),[format,setFormat]=useState<'png'|'jpeg'|'webp'>('png'),[quality,setQuality]=useState(.92),[result,setResult]=useState<EditOutput|null>(null),[busy,setBusy]=useState(false),[processing,setProcessing]=useState(false),[error,setError]=useState(''),[progress,setProgress]=useState(''),[drag,setDrag]=useState(false);
 const input=useRef<HTMLInputElement>(null),refInput=useRef<HTMLInputElement>(null),seq=useRef(0),abort=useRef<AbortController|null>(null);useEffect(()=>()=>{seq.current++;abort.current?.abort()},[]);
 function invalidate(){setResult(null);setError('')}
 async function load(file?:File,ref=false){if(!file||busy)return;const id=++seq.current;setBusy(true);invalidate();if(ref)setReference(null);else setSource(null);try{const s=await readBackground(file);if(id===seq.current){if(ref)setReference(s);else setSource(s)}}catch(e){if(id===seq.current)setError(e instanceof Error?e.message:String(e))}finally{if(id===seq.current)setBusy(false)}}
 function change(k:keyof Settings,value:number|string){setSettings(s=>({...s,[k]:value}));invalidate()}
 async function run(){if(!source||busy)return;const id=++seq.current,controller=new AbortController();abort.current=controller;setBusy(true);setProcessing(true);setProgress('Processing image locally…');invalidate();try{const r=await editImage(source,mode,settings,reference,format,quality,controller.signal,s=>{if(seq.current===id)setProgress(s)});if(seq.current===id)setResult(r)}catch(e){if(seq.current===id)setError(e instanceof Error?e.message:String(e))}finally{if(seq.current===id){setBusy(false);setProcessing(false);abort.current=null;setProgress('')}}}
 const slider=(k:keyof Settings,label:string,min:number,max:number,step=1)=><label className="field">{label}: {settings[k]}<input aria-label={label} type="range" min={min} max={max} step={step} value={settings[k]} onChange={e=>change(k,Number(e.target.value))}/></label>;
 return <div className="panel workspace enhance-workspace">
 <input type="file" hidden ref={input} accept=".jpg,.jpeg,.png,.webp" onChange={e=>{void load(e.target.files?.[0]);e.target.value=''}}/>
 <input type="file" hidden ref={refInput} accept=".jpg,.jpeg,.png,.webp" onChange={e=>{void load(e.target.files?.[0],true);e.target.value=''}}/>
 <button className={'drop-zone '+(drag?'drag-over':'')} disabled={busy} onClick={()=>input.current?.click()} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);if(e.dataTransfer.files.length!==1){setError('Choose one image.');return}void load(e.dataTransfer.files[0])}}><UploadCloud size={28}/><strong>{source?'Replace image':'Choose image or drop here'}</strong><small>Still JPG, PNG, WebP · 15 MB · 8 megapixels</small></button>
 <div className="privacy"><ShieldCheck size={17}/> Images stay on this device. No external image uploads.</div>
 {error&&<p className="error" role="alert">{error}</p>}
 {mode==='upscale'&&<p className="fine">Real ESRGAN Slim 2× neural inference on CPU. Maximum input: 256 × 256 pixels. The model is served locally; results may invent fine detail. For larger images use the regular image resizer.</p>}
 {mode==='deblur'&&<p className="fine">Local learned 7×7 regression kernels trained on synthetic Gaussian blur. Works best for mild defocus; not severe motion blur. Maximum 2 megapixels.</p>}
 {mode==='colorize'&&<p className="fine">Reference-guided ML colourization learns chroma from a colour image you choose, then predicts colours from luminance and local contrast. It does not recognize objects or recover original historical colours. Maximum 2 megapixels.</p>}
 {mode==='noise'&&<p className="fine">Median filtering removes isolated noise but may soften details. Maximum 2 megapixels.</p>}
 {source&&<><div className="row wrap"><strong>{source.name}</strong><span className="fine">{source.width} × {source.height} px</span><button className="secondary" disabled={busy} onClick={()=>{setSettings(settingsFor(mode));invalidate()}}><RotateCcw size={15}/> Reset settings</button></div>
 <div className="enhance-layout"><div><h3>Original</h3><div className="enhance-checker"><Preview blob={source.blob} alt="Original image"/></div>{mode==='colorize'&&<div><button className="secondary" disabled={busy} onClick={()=>refInput.current?.click()}>{reference?'Replace colour reference':'Choose colour reference'}</button>{reference&&<div className="enhance-reference"><Preview blob={reference.blob} alt="Colour reference"/><small>{reference.name}</small></div>}</div>}</div>
 <div><h3>Settings</h3><fieldset className="enhance-settings" disabled={busy}>
 {(all||mode==='brightness')&&slider('brightness','Brightness',-100,100)}
 {(all||mode==='contrast')&&slider('contrast','Contrast',-100,100)}
 {(all||mode==='saturation')&&slider('saturation','Saturation',-100,100)}
 {(all||mode==='exposure')&&slider('exposure','Exposure (EV)',-3,3,.1)}
 {(all||mode==='sharpness')&&slider('sharpness','Sharpening',0,3,.1)}
 {(all||mode==='blur')&&slider('blur','Blur radius',0,30)}
 {(all||mode==='pixelate')&&slider('pixelate','Pixel block size',0,80)}
 {(all||mode==='noise')&&slider('noise','Median radius',0,2)}
 {(all||mode==='color')&&<>{slider('red','Red balance',-100,100)}{slider('green','Green balance',-100,100)}{slider('blue','Blue balance',-100,100)}</>}
 {(all||mode==='gamma')&&slider('gamma','Gamma',.2,4,.1)}
 {mode==='threshold'&&slider('threshold','Threshold',0,255)}
 {all&&<label className="field">Filter<select value={settings.filter} onChange={e=>change('filter',e.target.value)}><option value="none">None</option><option value="gray">Grayscale</option><option value="invert">Invert</option><option value="sepia">Sepia</option></select></label>}
 {['gray','invert','sepia','auto','lowlight','colorize','deblur'].includes(mode)&&slider('amount','Strength',0,100)}
 {mode==='deblur'&&<label className="field">Blur severity<select value={settings.deblurLevel} onChange={e=>change('deblurLevel',Number(e.target.value))}><option value="0">Mild</option><option value="1">Medium</option><option value="2">Stronger</option></select></label>}
 {mode==='upscale'&&<p className="fine">Output: {source.width*2} × {source.height*2} px (2×)</p>}
 <label className="field">Output format<select value={format} onChange={e=>{setFormat(e.target.value as typeof format);invalidate()}}><option value="png">PNG (transparency)</option><option value="jpeg">JPEG (white background)</option><option value="webp">WebP (transparency)</option></select></label>
 {format!=='png'&&<label className="field">Quality: {Math.round(quality*100)}%<input type="range" min=".1" max="1" step=".01" value={quality} onChange={e=>{setQuality(Number(e.target.value));invalidate()}}/></label>}
 </fieldset><div className="row wrap"><button className="primary" disabled={busy} onClick={run}>Process image</button>{processing&&<button className="secondary" onClick={()=>abort.current?.abort()}>Cancel</button>}</div></div></div></>}
 {busy&&<p role="status">{progress||'Loading image locally…'}</p>}
 {result&&source&&<section className="enhance-result"><h2>Result</h2><div className="enhance-checker"><Preview blob={result.blob} alt="Edited result"/></div><p>{result.width} × {result.height} px · {(result.blob.size/1024).toFixed(1)} KB</p><button className="primary" onClick={()=>saveBlob(result.blob,source.name.replace(/\.[^.]+$/,'')+'-edited.'+(format==='jpeg'?'jpg':format))}><Download size={16}/> Download image</button></section>}
 </div>
}
