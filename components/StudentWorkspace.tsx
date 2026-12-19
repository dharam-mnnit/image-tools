'use client';
import {useEffect,useRef,useState} from 'react';
import {Download,ShieldCheck} from 'lucide-react';
import type {Tool} from '@/config/catalogue';
import {studentSpecs,studentDefaults,marksData,score,type StudentOptions} from '@/lib/student-formats';
import {generateStudent} from '@/lib/student';
import {PdfPreview} from './ProfessionalWorkspace';
import {readBackground} from '@/lib/background';
import {pdfBlob,saveBlob} from '@/lib/download';
type Result=Awaited<ReturnType<typeof generateStudent>>;
export default function StudentWorkspace({tool}:{tool:Tool}){
 const op=tool.operation,s=studentSpecs[op],paper=op>=464&&op<=466;
 const [o,setO]=useState<StudentOptions>(()=>studentDefaults(op)),[result,setResult]=useState<Result|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[imageName,setImageName]=useState('');const seq=useRef(0);useEffect(()=>()=>{seq.current++},[]);
 function change(next:StudentOptions){setO(next);setResult(null);setError('')}
 function update(key:string,value:string){change({...o,values:{...o.values,[key]:value}})}
 async function run(){const token=++seq.current;setBusy(true);setError('');setResult(null);try{const r=await generateStudent(op,o);if(seq.current===token)setResult(r)}catch(e){if(seq.current===token)setError(e instanceof Error?e.message:String(e))}finally{if(seq.current===token)setBusy(false)}}
 async function loadImage(file:File){const token=++seq.current;setBusy(true);setError('');setResult(null);try{const source=await readBackground(file),c=document.createElement('canvas');c.width=source.width;c.height=source.height;c.getContext('2d')!.putImageData(source.data,0,0);const b=await new Promise<Blob>((resolve,reject)=>c.toBlob(x=>x?resolve(x):reject(Error('Unable to encode photograph.')),'image/png'));c.width=0;const bytes=new Uint8Array(await b.arrayBuffer());if(seq.current===token){setO(prev=>({...prev,image:{bytes,type:'png'}}));setImageName(file.name)}}catch(e){if(seq.current===token)setError(e instanceof Error?e.message:String(e))}finally{if(seq.current===token)setBusy(false)}}
 let summary:{label:string;value:string}[]=[];try{if(s.calculator){const r=score(o.values,op===480);summary=[{label:'Questions',value:String(r.total)},{label:'Earned marks',value:String(r.earned)},{label:'Deduction',value:String(r.deduction)},{label:'Net score',value:r.net+' / '+r.maximum},{label:'Percentage',value:r.percentage.toFixed(2)+'%'},{label:'Attempt accuracy',value:r.accuracy.toFixed(2)+'%'}]}else if(op===472||op===473){const r=marksData(o.values.rows,o.values.pass);summary=[{label:'Total',value:r.got.toFixed(2)+' / '+r.max.toFixed(2)},{label:'Percentage',value:r.percentage.toFixed(2)+'%'},{label:'Overall result',value:r.passed?'Pass':'Fail'}]}}catch{/* input still incomplete */}
 return <section className="panel workspace student-workspace">
 <div className="privacy"><ShieldCheck size={17}/> Processing runs on your device. No student details or files are uploaded.</div>
 {op===458&&<p className="notice">Printable practice OMR only, not a scanner or official exam form. Print at actual size and check exam requirements.</p>}
 {op===476&&<p className="notice">For authorized school identification cards only. This output is not a government ID or verified credential.</p>}
 {op===473&&<p className="notice">Illustrative grade thresholds: A+ 90%, A 80%, B 70%, C 60%, D 50%, E at or above pass threshold. Any failed subject makes the overall result fail.</p>}
 {paper&&<p className="fine">Grid spacing is in physical millimeters. Select actual-size / 100% in the PDF print dialog.</p>}
 {error&&<p className="error" role="alert">{error}</p>}
 <fieldset disabled={busy} className="professional-fieldset"><div className="row spaced"><h2>{s.calculator?'Marking scheme':paper?'Paper settings':'Document details'}</h2><div className="row"><button onClick={()=>{change(studentDefaults(op,true));setImageName('')}}>Load sample</button><button onClick={()=>{change(studentDefaults(op));setImageName('')}}>Reset</button></div></div>
 <div className="professional-grid">{s.fields.map(f=><label key={f.key} className={'field '+(f.kind==='long'?'professional-full':'')}>{f.label}{f.required?' *':''}{f.kind==='long'?<textarea rows={f.key==='rows'?7:4} maxLength={40000} value={o.values[f.key]} onChange={e=>update(f.key,e.target.value)}/>:f.kind==='select'?<select value={o.values[f.key]} onChange={e=>update(f.key,e.target.value)}>{f.choices!.map(c=><option key={c}>{c}</option>)}</select>:<input type={f.kind==='number'?'number':'text'} min={f.kind==='number'?0:undefined} step={f.kind==='number'?'any':undefined} maxLength={350} value={o.values[f.key]} onChange={e=>update(f.key,e.target.value)}/>} {f.hint&&<small>{f.hint}</small>}</label>)}</div>
 {s.photo&&<div className="professional-upload"><label className="field">Optional student photo<input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={e=>{const f=e.target.files?.[0];if(f)void loadImage(f);e.target.value=''}}/></label>{imageName&&<div className="row"><span className="fine">{imageName}</span><button onClick={()=>{change({...o,image:undefined});setImageName('')}}>Remove image</button></div>}</div>}
 {summary.length>0&&<div className="professional-totals" aria-label="Calculated results">{summary.map(a=><div key={a.label}><span className="fine">{a.label}</span><strong>{a.value}</strong></div>)}</div>}
 <div className="professional-grid professional-options">{!s.fixed&&<><label className="field">Page size<select value={o.size} onChange={e=>change({...o,size:e.target.value as StudentOptions['size']})}><option value="a4">A4</option><option value="letter">US Letter</option><option value="legal">Legal</option></select></label><label className="field">Orientation<select value={o.orientation} onChange={e=>change({...o,orientation:e.target.value as StudentOptions['orientation']})}><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label></>}{!paper&&<label className="field">Accent color<input type="color" value={o.accent} onChange={e=>change({...o,accent:e.target.value})}/></label>}</div>
 <button className="primary wide" onClick={()=>void run()}>{s.calculator?'Generate score report PDF':'Generate PDF'}</button></fieldset>
 {busy&&<p role="status">Generating locally…</p>}
 {result&&<section className="results"><div className="row spaced"><div><h2>Ready to download</h2><p>{result.pages} page{result.pages===1?'':'s'} · {(result.bytes.length/1024).toFixed(1)} KB</p></div><button className="primary" onClick={()=>saveBlob(pdfBlob(result.bytes),tool.slug+'.pdf')}><Download size={16}/> Download PDF</button></div>{result.warning&&<p className="notice">{result.warning}</p>}<PdfPreview bytes={result.bytes} pages={result.pages}/></section>}
 <p className="fine">Review your output before printing or sharing. Sample data is fictional.</p>
 </section>
}
