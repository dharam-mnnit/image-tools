import type {Result} from './pdf';
export function saveBlob(blob:Blob,name:string){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
export function pdfBlob(bytes:Uint8Array){return new Blob([new Uint8Array(bytes).buffer],{type:'application/pdf'});}
export async function downloadZip(results:Result[],name:string){const {default:JSZip}=await import('jszip');const zip=new JSZip();results.forEach((r,i)=>zip.file((i+1)+'-'+r.name,r.bytes));saveBlob(await zip.generateAsync({type:'blob'}),name+'.zip');}
