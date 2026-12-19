'use client';
/* eslint-disable @next/next/no-img-element -- local generated output */
import {useEffect,useRef,useState} from 'react';
import {ShieldCheck,Download,UploadCloud,X,ArrowUp,ArrowDown} from 'lucide-react';
import {type Tool} from '@/config/catalogue';
import {defaultVideoOptions,type VideoOptions} from '@/lib/video-formats';
import type {VideoEngine,VideoResult} from '@/lib/video-engine';
import {saveBlob} from '@/lib/download';
export default function VideoWorkspace({tool}:{tool:Tool}){
 const op=tool.operation;
 const [files,setFiles]=useState<File[]>([]),[extra,setExtra]=useState<File>(),[o,setO]=useState(()=>defaultVideoOptions(op)),[result,setResult]=useState<VideoResult>(),[status,setStatus]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[progress,setProgress]=useState<number>(),[preview,setPreview]=useState(''),[output,setOutput]=useState(''),[mediaInfo,setMediaInfo]=useState(''),[report,setReport]=useState('');
 const engine=useRef<VideoEngine|null>(null),seq=useRef(0);
 useEffect(()=>()=>{seq.current++;engine.current?.cancel()},[]);
 useEffect(()=>{if(!files[0])return;const url=URL.createObjectURL(files[0]);const id=setTimeout(()=>{setPreview(url);setMediaInfo('')},0);return()=>{clearTimeout(id);URL.revokeObjectURL(url)}},[files]);
 useEffect(()=>{if(!result)return;const url=URL.createObjectURL(result.blob);const id=setTimeout(()=>{setOutput(url);if(result.name.endsWith('.json'))void result.blob.text().then(setReport)},0);return()=>{clearTimeout(id);URL.revokeObjectURL(url)}},[result]);
 function clear(){setResult(undefined);setError('');setStatus('');setProgress(undefined);setReport('')}
 function update<K extends keyof VideoOptions>(k:K,value:VideoOptions[K]){clear();setO(p=>({...p,[k]:value}))}
 function select(list:File[]){clear();if(!list.length)return;if(list.some(f=>!f.size)||list.length>(op===525?5:1)||list.reduce((s,f)=>s+f.size,0)>100*1024*1024){setError('Choose '+(op===525?'up to 5 videos':'one video')+' with a combined size up to 100 MB.');return}setFiles(list)}
 function move(i:number,d:number){clear();setFiles(p=>{const a=p.slice();[a[i],a[i+d]]=[a[i+d],a[i]];return a})}
 function cancel(){seq.current++;engine.current?.cancel();engine.current=null;setBusy(false);setStatus('Cancelled.');setProgress(undefined)}
 async function run(){clear();setBusy(true);const token=++seq.current;try{const {VideoEngine}=await import('@/lib/video-engine');if(token!==seq.current)return;const e=new VideoEngine();engine.current=e;const r=await e.run(op,files,o,extra,(s,p)=>{if(token===seq.current){setStatus(s);setProgress(p)}});if(token===seq.current){setResult(r);setStatus('Ready to download.');setProgress(1)}}catch(e){if(token===seq.current){setError(e instanceof Error?e.message:String(e));setStatus('')}}finally{if(token===seq.current){engine.current=null;setBusy(false)}}}
 const field=(label:string,k:keyof VideoOptions,min:number,max:number,step=1)=><label className="field">{label}<input type="number" min={min} max={max} step={step} value={Number.isNaN(o[k])?'':String(o[k])} onChange={e=>update(k,e.target.valueAsNumber)}/></label>;
 const dimensions=op===501||op===511||op>=513&&op<=521||op===523||op===525||op>=534&&op<=540;
 const fps=op===501||op===511||op===512||op>=502&&op<=510||op>=513&&op<=521||op===523||op===525||op>=530&&op<=540&&op!==533;
 return <section className="panel workspace video-workspace"><div className="privacy"><ShieldCheck size={17}/> Video files stay in your browser. No file uploads.</div><p className="fine">Up to 100 MB combined and 180 seconds per input. The video engine downloads from this site on first use (~32 MB). Processing is slower on low-memory devices.</p>
 <fieldset disabled={busy} className="professional-fieldset">
 <label className="video-drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy)select(Array.from(e.dataTransfer.files))}}><UploadCloud size={30}/><strong>{op===525?'Choose or drop 2–5 videos':'Choose or drop a video'}</strong><small>MP4, WebM, MOV, AVI, MKV, MPEG, 3GP, FLV, GIF and other supported formats</small><input aria-label="Choose video files" type="file" accept="video/*,.gif,.mkv,.avi,.flv,.mpeg,.mpg,.3gp,.wmv,.ts,.ogv" multiple={op===525} onChange={e=>{select(Array.from(e.target.files||[]));e.target.value=''}}/></label>
 {files.length>0&&<ul className="video-file-list">{files.map((f,i)=><li key={i}><span>{f.name} · {(f.size/1024/1024).toFixed(2)} MB</span><div className="row">{op===525&&<><button aria-label={'Move file '+(i+1)+' up'} disabled={i===0} onClick={()=>move(i,-1)}><ArrowUp size={16}/></button><button aria-label={'Move file '+(i+1)+' down'} disabled={i===files.length-1} onClick={()=>move(i,1)}><ArrowDown size={16}/></button></>}<button aria-label={'Remove file '+(i+1)} onClick={()=>{clear();setFiles(p=>p.filter((_,j)=>j!==i))}}><X size={16}/></button></div></li>)}</ul>}
 {files.length>0&&preview&&<div className="video-preview">{files[0].name.toLowerCase().endsWith('.gif')?<img src={preview} alt="Source GIF"/>:<video key={preview} src={preview} controls preload="metadata" playsInline onLoadedMetadata={e=>{const v=e.currentTarget;setMediaInfo(v.videoWidth+' × '+v.videoHeight+' · '+v.duration.toFixed(2)+' seconds')}} onError={()=>setMediaInfo('Browser preview unavailable; the local decoder may still process this format.')}/>}<p className="fine">{mediaInfo}</p></div>}
 <div className="professional-grid professional-options">
 {dimensions&&field('Width (px)','width',16,1920)}{dimensions&&op!==501&&op!==511&&field('Height (px)','height',16,1920)}
 {fps&&field('Frames per second','fps',1,30)}
 {op!==549&&op!==545&&op!==546&&op!==541&&op!==542&&op!==501&&op!==511&&op!==512&&!(op>=517&&op<=521)&&field('Compression quality (lower is higher quality)','quality',18,40)}
 {op>=517&&op<=521&&(op===521?field('Target size (MB)','targetMB',.063,100,.1):<p className="notice">Target: {o.targetMB} MB (1 MB = 1,048,576 bytes). Best effort; actual output is reported.</p>)}
 {(op===522||op===523||op===545||op===546)&&field(op>=545?'Frame time (seconds)':'Start time (seconds)','start',0,180,.01)}
 {(op===522||op===523)&&field('End time (seconds)','end',.01,180,.01)}
 {op===524&&field('Seconds per clip','split',.1,180,.1)}
 {op===526&&<>{field('Left offset (px)','x',0,4096)}{field('Top offset (px)','y',0,4096)}{field('Crop width (px)','cropWidth',16,4096)}{field('Crop height (px)','cropHeight',16,4096)}</>}
 {op===527&&<label className="field">Rotation<select value={o.angle} onChange={e=>update('angle',Number(e.target.value))}><option value={90}>90° clockwise</option><option value={180}>180°</option><option value={270}>90° counterclockwise</option></select></label>}
 {op===528&&<label className="field">Flip direction<select value={o.flip} onChange={e=>update('flip',e.target.value as VideoOptions['flip'])}><option value="horizontal">Horizontal</option><option value="vertical">Vertical</option></select></label>}
 {op>=530&&op<=532&&field('Playback speed (×)','speed',op===531?.25:op===532?1: .25,op===531?1:8,.25)}
 {op===533&&field('Number of repetitions','loops',2,10)}
 {op>=534&&op<=540&&<label className="field">Fit mode<select value={o.fit} onChange={e=>update('fit',e.target.value as VideoOptions['fit'])}><option value="contain">Fit with black bars</option><option value="cover">Crop to fill</option></select></label>}
 {(op===544||op===548)&&<label className="field">{op===544?'Choose replacement audio':'Choose watermark image'}<input type="file" accept={op===544?'audio/*,.mp4,.m4a':'.png,.jpg,.jpeg,.webp'} onChange={e=>{clear();setExtra(e.target.files?.[0])}}/></label>}
 {op===544&&field('Audio volume','volume',0,2,.1)}
 {op===547&&<><label className="field">Overlay text<input value={o.text} maxLength={200} onChange={e=>update('text',e.target.value)}/></label><label className="field">Text colour<input type="color" value={o.color} onChange={e=>update('color',e.target.value)}/></label></>}
 {(op===547||op===548)&&<label className="field">Overlay placement<select value={o.position} onChange={e=>update('position',e.target.value as VideoOptions['position'])}><option value="top">Top</option><option value="center">Center</option><option value="bottom">Bottom</option></select></label>}
 </div>
 {(op===522||op===523)&&<p className="notice">{op===522?'Keep only the selected interval.':'Remove the selected interval and join the rest.'}</p>}
 {op===529&&<p className="notice">Reverse accepts up to 20 seconds and 720p.</p>}{op===550&&<p className="notice">Removes original container tags and chapters by re-encoding. Visible details, embedded information or encoder-generated tags may remain. Not full redaction.</p>}
 <button className="primary wide" disabled={!files.length||op===525&&files.length<2||(op===544||op===548)&&!extra} onClick={()=>void run()}>{op===549?'Inspect metadata':'Process video'}</button>
 </fieldset>
 {busy&&<div className="results" role="status"><p>{status}</p>{progress!==undefined&&<progress max={1} value={progress}/>}<button onClick={cancel}>Cancel processing</button></div>}
 {error&&<p className="error" role="alert">{error}</p>}{!busy&&status&&<p role="status">{status}</p>}
 {result&&<section className="results"><h2>Ready to download</h2><p>{result.name} · {(result.blob.size/1024/1024).toFixed(3)} MB</p>{result.message&&<p className="notice">{result.message}</p>}
 {output&&result.blob.type.startsWith('video/')&&<video src={output} controls playsInline preload="metadata" aria-label="Output video"/>}
 {output&&result.blob.type.startsWith('audio/')&&<audio src={output} controls aria-label="Output audio"/>}
 {output&&result.blob.type.startsWith('image/')&&<img src={output} alt="Generated video output"/>}
 {result.name.endsWith('.json')&&<pre className="video-report">{report}</pre>}
 <button className="primary" onClick={()=>saveBlob(result.blob,result.name)}><Download size={16}/> Download output</button></section>}
 </section>
}
