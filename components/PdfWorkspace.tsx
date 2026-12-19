/* eslint-disable @next/next/no-img-element */
'use client';
import {useState,useRef,useEffect} from 'react';
import {DndContext,PointerSensor,KeyboardSensor,useSensor,useSensors,closestCenter,type DragEndEvent} from '@dnd-kit/core';
import {SortableContext,useSortable,rectSortingStrategy,arrayMove,sortableKeyboardCoordinates} from '@dnd-kit/sortable';
import {CSS} from '@dnd-kit/utilities';
import {UploadCloud,FileText,GripVertical,ArrowLeft,ArrowRight,RotateCw,Copy,Trash2,Download,ShieldCheck,X} from 'lucide-react';
import type {Tool} from '@/config/catalogue';
import {defaults,refsFor,readSource,type Source,type PageRef,type Result,type Options} from '@/lib/pdf';
import {renderSource} from '@/lib/render';
import {saveBlob,pdfBlob,downloadZip} from '@/lib/download';
const multiOps=[1,11,12,19,20,21,22,25];
const reorderOps=[1,3,7,21,25];
function Tile({p,i,thumb,source,selected,toggle,move,canMove,canSelect,last}:{p:PageRef;i:number;thumb?:string;source:string;selected:boolean;toggle:()=>void;move:(d:number)=>void;canMove:boolean;canSelect:boolean;last:boolean}){
 const {attributes,listeners,setNodeRef,transform,transition}=useSortable({id:p.key,disabled:!canMove});
 return <article ref={setNodeRef} style={{transform:CSS.Transform.toString(transform),transition}} className={'page-tile '+(selected?'selected':'')}>
  <div className="tile-top">{canSelect?<label><input type="checkbox" checked={selected} onChange={toggle}/> Page {i+1}</label>:<span>Page {i+1}</span>}{canMove&&<button className="icon-btn handle" aria-label={'Drag page '+(i+1)} {...attributes} {...listeners}><GripVertical size={17}/></button>}</div>
  <div className="preview">{thumb?<img src={thumb} alt={'Preview of '+source+' page '+(p.page+1)} style={{transform:'rotate('+(p.rotation||0)+'deg)'}}/>:<FileText size={42}/>}</div>
  <small title={source}>{source} · {p.page+1}</small>
  {canMove&&<div className="row tile-controls"><button aria-label={'Move page '+(i+1)+' left'} disabled={i===0} onClick={()=>move(-1)}><ArrowLeft size={15}/></button><button aria-label={'Move page '+(i+1)+' right'} disabled={last} onClick={()=>move(1)}><ArrowRight size={15}/></button></div>}
 </article>
}
export default function PdfWorkspace({tool}:{tool:Tool}){
 const op=tool.operation,multi=multiOps.includes(op),canMove=reorderOps.includes(op),canSelect=[3,4,5,6,8,12,13,21].includes(op);
 const [sources,setSources]=useState<Source[]>([]),[refs,setRefs]=useState<PageRef[]>([]),[options,setOptions]=useState<Options>(defaults),[thumbs,setThumbs]=useState<Record<string,string>>({}),[blank,setBlank]=useState<string[]>([]),[threshold,setThreshold]=useState(0.001),[error,setError]=useState(''),[notice,setNotice]=useState(''),[results,setResults]=useState<Result[]>([]),[loading,setLoading]=useState(false),[busy,setBusy]=useState(false),[progress,setProgress]=useState(0),[name,setName]=useState(tool.slug),[drag,setDrag]=useState(false);
 const picker=useRef<HTMLInputElement>(null),worker=useRef<Worker|null>(null),seq=useRef(0);
 const sensors=useSensors(useSensor(PointerSensor,{activationConstraint:{distance:8}}),useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates}));
 useEffect(()=>()=>{worker.current?.terminate();seq.current++},[]);
 const update=<K extends keyof Options>(key:K,value:Options[K])=>{setResults([]);setOptions(o=>({...o,[key]:value}));};
 const reset=()=>{seq.current++;worker.current?.terminate();worker.current=null;setSources([]);setRefs([]);setOptions(defaults);setThumbs({});setBlank([]);setResults([]);setError('');setNotice('');setBusy(false);setLoading(false);setProgress(0);if(picker.current)picker.current.value='';};
 async function previews(next:Source[],token:number,limit=threshold){const t:Record<string,string>={},b:string[]=[];for(let s=0;s<next.length;s++){try{await renderSource(next[s],(i,url,isBlank)=>{if(seq.current!==token)return;t[s+':'+i]=url;if(isBlank)b.push(s+':'+i);setThumbs({...t});},limit)}catch(e){if(seq.current===token)setNotice('Some previews could not be rendered: '+String(e));}}if(seq.current===token){setBlank(b);if(op===13)setOptions(o=>({...o,selected:b}));}}
 async function addFiles(list:FileList|File[]){if(busy||loading)return;setError('');setNotice('');setResults([]);setLoading(true);const token=++seq.current;try{const incoming=Array.from(list);if(!multi&&incoming.length!==1)throw Error('Choose one PDF for this tool.');const next=multi?[...sources]:[];if(next.length+incoming.length>20)throw Error('Choose at most 20 files.');if(next.reduce((n,s)=>n+s.bytes.length,0)+incoming.reduce((n,f)=>n+f.size,0)>150*1024*1024)throw Error('Combined file limit is 150 MB.');for(const f of incoming)next.push(await readSource(f.name,new Uint8Array(await f.arrayBuffer())));if([11,12,22].includes(op)&&next.length>2)throw Error('Choose exactly two files.');if(next.reduce((n,s)=>n+s.count,0)>300)throw Error('Combined page limit is 300.');if(seq.current!==token)return;setSources(next);setRefs(refsFor(next));setOptions(defaults);setThumbs({});await previews(next,token);}catch(e){if(seq.current===token)setError(e instanceof Error?e.message:String(e));}finally{if(seq.current===token)setLoading(false);if(picker.current)picker.current.value='';}}
 function toggle(key:string){update('selected',options.selected.includes(key)?options.selected.filter(k=>k!==key):[...options.selected,key]);}
 function move(i:number,d:number){setResults([]);setRefs(r=>arrayMove(r,i,i+d));}
 function onDragEnd(event:DragEndEvent){if(event.over&&event.active.id!==event.over.id){setResults([]);setRefs(r=>arrayMove(r,r.findIndex(p=>p.key===event.active.id),r.findIndex(p=>p.key===event.over!.id)));}}
 function modify(kind:string){setResults([]);setRefs(r=>kind==='rotate'?r.map(p=>options.selected.includes(p.key)?{...p,rotation:(p.rotation||0)+90}:p):kind==='duplicate'?r.flatMap(p=>options.selected.includes(p.key)?[p,{...p,key:p.key+'-copy-'+crypto.randomUUID()}]:[p]):r.filter(p=>!options.selected.includes(p.key)));if(kind==='delete')update('selected',[]);}
 function process(){setError('');setResults([]);setProgress(0);setBusy(true);const w=new Worker(new URL('../lib/pdf.worker.ts',import.meta.url));worker.current=w;w.onmessage=e=>{if(typeof e.data.progress==='number')setProgress(e.data.progress);else{if(e.data.error)setError(e.data.error);else setResults(e.data.results);setBusy(false);w.terminate();worker.current=null;}};w.onerror=()=>{setError('Processing worker failed. Try a smaller document.');setBusy(false);w.terminate();worker.current=null;};w.postMessage({op,sources,refs,options});}
 const selectAll=()=>update('selected',refs.filter(p=>op!==12||p.source===0).map(p=>p.key));
 const num=(label:string,k:'parts'|'position'|'blankCount'|'targetKB',min=1)=> <label className="field">{label}<input type="number" min={min} value={options[k]} onChange={e=>update(k,Number(e.target.value))}/></label>;
 return <section className="workspace panel">
  <input ref={picker} type="file" accept=".pdf,application/pdf" multiple={multi} hidden onChange={e=>e.target.files&&void addFiles(e.target.files)}/>
  <div className={'dropzone '+(drag?'drag':'')} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);void addFiles(e.dataTransfer.files)}}>
   <UploadCloud size={40}/><h2>{sources.length?'Add or replace PDF files':'Choose your PDF '+(multi?'files':'file')}</h2><button className="primary" onClick={()=>picker.current?.click()} disabled={busy||loading}>{multi?'Select PDF files':'Select PDF file'}</button><p>or drag and drop here · up to 150 MB total, 300 pages</p>
  </div>
  <div className="privacy"><ShieldCheck size={17}/> Your PDFs are processed on this device. No file uploads.</div>
  {error&&<p role="alert" className="error">{error}</p>}{notice&&<p role="status" className="notice">{notice}</p>}
  {sources.length>0&&<>
   <div className="row spaced"><h2>Files ({sources.length})</h2><button className="secondary" disabled={busy} onClick={reset}><X size={16}/> Clear all</button></div>
   <ul className="file-list">{sources.map((s,i)=><li key={i}><FileText size={21}/><span>{i+1}. {s.name}<small>{s.count} pages · {(s.bytes.length/1024).toFixed(1)} KB</small></span></li>)}</ul>
   {loading&&<p role="status">Rendering page previews…</p>}
   <fieldset disabled={busy||loading}>
    <div className="row spaced"><h2>Pages ({refs.length})</h2>{canSelect&&<small>{options.selected.length} selected</small>}</div>
    {canSelect&&<div className="row toolbar"><button onClick={selectAll}>Select all</button><button onClick={()=>update('selected',[])}>Deselect all</button>{op===3&&<><button disabled={!options.selected.length} onClick={()=>modify('rotate')}><RotateCw size={15}/> Rotate</button><button disabled={!options.selected.length} onClick={()=>modify('duplicate')}><Copy size={15}/> Duplicate</button><button disabled={!options.selected.length||options.selected.length===refs.length} onClick={()=>modify('delete')}><Trash2 size={15}/> Delete</button><button onClick={()=>{setResults([]);setRefs(r=>[...r].reverse())}}>Reverse</button></>}{op===13&&<button onClick={()=>update('selected',blank)}>Select detected blanks ({blank.length})</button>}</div>}
    {op===13&&<div className="notice"><p>Blank-page detection is visual, not guaranteed. Review each selected thumbnail before deletion.</p><label>Ink coverage threshold (%) <input type="number" min="0" max="5" step="0.1" value={Number((threshold*100).toFixed(2))} onChange={e=>setThreshold(Math.max(0,Math.min(.05,Number(e.target.value)/100)))}/></label> <button onClick={async()=>{setLoading(true);await previews(sources,++seq.current,threshold);setLoading(false)}}>Rescan</button></div>}
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}><SortableContext items={refs.map(p=>p.key)} strategy={rectSortingStrategy}><div className="page-grid">{refs.map((p,i)=><Tile key={p.key} p={p} i={i} thumb={thumbs[p.source+':'+p.page]} source={sources[p.source]?.name||'Blank'} selected={options.selected.includes(p.key)} toggle={()=>toggle(p.key)} move={d=>move(i,d)} canMove={canMove} canSelect={canSelect&&(op!==12||p.source===0)} last={i===refs.length-1}/>)}</div></SortableContext></DndContext>
    <div className="settings">
     {op===2&&num('Pages per output file','parts')}{op===23&&num('Number of equal parts','parts')}{[10,11].includes(op)&&num('Insert before page (last page + 1 to append)','position')}{op===10&&num('Number of blank pages','blankCount')}{op===18&&num('Maximum size per PDF (KB, 1 KB = 1024 bytes)','targetKB')}
     {[4,20].includes(op)&&<label className="field">Rotation<select value={options.angle} onChange={e=>update('angle',Number(e.target.value))}><option value={90}>90° clockwise</option><option value={180}>180°</option><option value={270}>90° counter-clockwise</option></select></label>}
     {op===16&&<label className="field">Page ranges (e.g. 1-3, 5, 7-9)<input value={options.ranges} onChange={e=>update('ranges',e.target.value)} placeholder="1-3, 4-6"/></label>}
     {op===22&&<label><input type="checkbox" checked={options.reverseBack} onChange={e=>update('reverseBack',e.target.checked)}/> Reverse second document before interleaving</label>}
     {op===12&&<p>Choose pages from file 1. All pages of file 2 replace the selection at the first selected position.</p>}
     {op===4&&<p>No selection means rotate all pages.</p>}
     {op===18&&<p>Single pages larger than the limit will be saved separately and flagged.</p>}
     <label className="field">Output filename (without extension)<input value={name} onChange={e=>setName(e.target.value)}/></label>
    </div>
    <button className="primary wide" disabled={!refs.length} onClick={process}>{tool.name}</button>
   </fieldset>
   {busy&&<div className="row"><progress value={progress} max={100}/><span>{progress}%</span><button onClick={()=>{worker.current?.terminate();worker.current=null;setBusy(false);setProgress(0);setNotice('Processing cancelled.')}}>Cancel</button></div>}
   {!!results.length&&<div className="results" role="status"><h2>Ready to download</h2>{results.map((r,i)=><div className="result" key={i}><div><strong>{r.name}</strong><small>{r.pages} pages · {(r.bytes.length/1024).toFixed(1)} KB</small>{r.warning&&<p className="notice">{r.warning}</p>}</div><button onClick={()=>saveBlob(pdfBlob(r.bytes),results.length===1?(name.trim()||tool.slug)+'.pdf':r.name)}><Download size={16}/> PDF</button></div>)}{results.length>1&&<button className="primary" onClick={()=>void downloadZip(results,name.trim()||tool.slug)}><Download size={16}/> Download all (ZIP)</button>}</div>}
  </>}
  <p className="fine">Complex forms, bookmarks, accessibility tags and digital signatures may not be preserved during PDF page copying. Encrypted source files are not supported.</p>
 </section>
}
