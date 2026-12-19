import {PDFDocument,degrees} from 'pdf-lib';
export type Source={name:string;bytes:Uint8Array;count:number};
export type PageRef={key:string;source:number;page:number;rotation?:number;blank?:[number,number]};
export type Result={name:string;bytes:Uint8Array;pages:number;warning?:string};
export type Options={selected:string[];ranges:string;parts:number;position:number;blankCount:number;angle:number;targetKB:number;reverseBack:boolean};
export const defaults:Options={selected:[],ranges:'',parts:2,position:1,blankCount:1,angle:90,targetKB:500,reverseBack:false};
export const refsFor=(sources:Source[])=>sources.flatMap((s,source)=>Array.from({length:s.count},(_,page)=>({key:source+':'+page,source,page})));
export async function readSource(name:string,bytes:Uint8Array):Promise<Source>{
 if(!bytes.length || !new TextDecoder().decode(bytes.slice(0,1024)).includes('%PDF-')) throw Error(name+': not a PDF.');
 try {const doc=await PDFDocument.load(bytes);if(!doc.getPageCount())throw Error('Empty PDF');return {name,bytes,count:doc.getPageCount()};}
 catch(e){throw Error(name+': '+(String(e).toLowerCase().includes('encrypt')?'Password-protected PDFs are not supported.':'Cannot read this PDF. It may be damaged or unsupported.'));}
}
export function parseRanges(input:string,n:number):number[][]{
 if(!input.trim())throw Error('Enter page ranges, e.g. 1-3, 5.');
 return input.split(',').map(part=>{const m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);if(!m)throw Error('Invalid range: '+part);const a=Number(m[1]),b=Number(m[2]||m[1]);if(a<1||b<a||b>n)throw Error('Range must be within 1–'+n);return Array.from({length:b-a+1},(_,i)=>a+i-1);});
}
function integer(v:number,min:number,max:number,label:string){if(!Number.isInteger(v)||v<min||v>max)throw Error(label+' must be between '+min+' and '+max+'.');return v;}
export async function execute(op:number,sources:Source[],refs:PageRef[],o:Options,progress:(p:number)=>void=()=>{}):Promise<Result[]>{
 if(!sources.length)throw Error('Select a PDF first.');
 if([1,11,12,19,21,22,25].includes(op)&&sources.length<2)throw Error('Select at least two PDFs.');
 if([11,12,22].includes(op)&&sources.length!==2)throw Error('Select exactly two PDFs.');
 const multi=[1,11,12,19,20,21,22,25].includes(op);
 if(!multi&&sources.length!==1)throw Error('Select a single PDF.');
 const docs=await Promise.all(sources.map(s=>PDFDocument.load(s.bytes)));
 const selected=refs.filter(p=>o.selected.includes(p.key));
 const chosen=()=>{if(!selected.length)throw Error('Select at least one page.');return selected;};
 const base=refs.filter(p=>p.source===0);
 const groups=sources.map((_,i)=>refs.filter(p=>p.source===i));
 const results:Result[]=[];
 async function make(pages:PageRef[],name:string):Promise<Result>{
  if(!pages.length)throw Error('The output must contain at least one page.');
  const out=await PDFDocument.create();
  for(const p of pages){
   if(p.blank){out.addPage(p.blank);continue;}
   const [page]=await out.copyPages(docs[p.source],[p.page]);
   if(p.rotation)page.setRotation(degrees((page.getRotation().angle+p.rotation+360)%360));
   out.addPage(page);
  }
  const bytes=await out.save();const verify=await PDFDocument.load(bytes);
  if(verify.getPageCount()!==pages.length)throw Error('Output page verification failed.');
  return {name:name+'.pdf',bytes,pages:pages.length};
 }
 const add=async(p:PageRef[],name:string)=>{results.push(await make(p,name));progress(Math.min(95,10+results.length*5));};
 const rot=(p:PageRef)=>({...p,rotation:(p.rotation||0)+o.angle});
 const interleave=(gg:PageRef[][])=>Array.from({length:Math.max(...gg.map(g=>g.length))},(_,i)=>gg.flatMap(g=>g[i]?[g[i]]:[])).flat();
 progress(5);
 switch(op){
 case 1: case 25: await add(refs,op===25?'certificates':'merged'); break;
 case 2: {const n=integer(o.parts,1,base.length,'Pages per file');for(let i=0;i<base.length;i+=n)await add(base.slice(i,i+n),'part-'+(results.length+1));break;}
 case 3: case 7: await add(refs,'organized');break;
 case 4: await add(base.map(p=>!selected.length||o.selected.includes(p.key)?rot(p):p),'rotated');break;
 case 5: case 13: chosen();await add(base.filter(p=>!o.selected.includes(p.key)),'pages-removed');break;
 case 6: case 21: await add(chosen(),'selected-pages');break;
 case 8: chosen();await add(base.flatMap(p=>o.selected.includes(p.key)?[p,p]:[p]),'duplicated');break;
 case 9: await add([...base].reverse(),'reversed');break;
 case 10:{const pos=integer(o.position,1,base.length+1,'Insert before page')-1;const count=integer(o.blankCount,1,100,'Blank pages');const p=docs[0].getPage(Math.min(pos,base.length-1));const size=p.getSize();await add([...base.slice(0,pos),...Array.from({length:count},(_,i)=>({key:'blank'+i,source:0,page:0,blank:[size.width,size.height] as [number,number]})),...base.slice(pos)],'blank-pages-inserted');break;}
 case 11:{const pos=integer(o.position,1,base.length+1,'Insert before page')-1;await add([...base.slice(0,pos),...groups[1],...base.slice(pos)],'inserted');break;}
 case 12:{const sel=chosen().filter(p=>p.source===0);if(!sel.length)throw Error('Select pages in the first PDF to replace.');let inserted=false;await add(base.flatMap(p=>sel.some(s=>s.key===p.key)?(inserted?[]:(inserted=true,groups[1])):[p]),'replaced');break;}
 case 14:case 15:await add(base.filter((_,i)=>i%2===(op===14?0:1)),op===14?'odd-pages':'even-pages');break;
 case 16:for(const range of parseRanges(o.ranges,base.length))await add(range.map(i=>base[i]),'range-'+(results.length+1));break;
 case 17:for(const p of base)await add([p],'page-'+(results.length+1));break;
 case 18:{const limit=integer(o.targetKB,1,100000,'Target KB')*1024;let batch:PageRef[]=[];let previous:Result|undefined;
 for(const p of base){const candidate=await make([...batch,p],'part-'+(results.length+1));if(candidate.bytes.length>limit&&previous){results.push(previous);batch=[];previous=undefined;}
 if(!batch.length){const one=await make([p],'part-'+(results.length+1));if(one.bytes.length>limit){results.push({...one,warning:'A single page exceeds the requested size.'});}else{batch=[p];previous=one;}}else{batch.push(p);previous=candidate;}progress(Math.min(95,10+80*(p.page+1)/base.length));}
 if(previous)results.push(previous);break;}
 case 19:await add(interleave(groups),'mixed');break;
 case 20:for(let i=0;i<groups.length;i++)await add(groups[i].map(rot),'rotated-'+(i+1)+'-'+sources[i].name.replace(/\.pdf$/i,''));break;
 case 22:await add(interleave([groups[0],o.reverseBack?[...groups[1]].reverse():groups[1]]),'interleaved');break;
 case 23:{const parts=integer(o.parts,1,base.length,'Number of parts');let offset=0;for(let i=0;i<parts;i++){const count=Math.floor(base.length/parts)+(i<base.length%parts?1:0);await add(base.slice(offset,offset+count),'part-'+(i+1));offset+=count;}break;}
 case 24:await add(base.slice(0,1),'cover');if(base.length>1)await add(base.slice(1),'remaining-pages');break;
 default:throw Error('Unknown tool.');
 }
 progress(100);return results;
}
