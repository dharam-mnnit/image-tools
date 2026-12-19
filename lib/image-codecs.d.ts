declare module 'gifenc' {
 export function quantize(data:Uint8Array|Uint8ClampedArray,colors:number,options?:{format?:string;oneBitAlpha?:boolean|number;clearAlpha?:boolean}):number[][];
 export function applyPalette(data:Uint8Array|Uint8ClampedArray,palette:number[][],format?:string):Uint8Array;
 export function GIFEncoder():{writeFrame(index:Uint8Array,w:number,h:number,options:{palette:number[][];delay:number;repeat:number;transparent:boolean;transparentIndex:number;dispose:number}):void;finish():void;bytes():Uint8Array};
}
declare module 'upng-js' {
 const UPNG:{encode(images:ArrayBuffer[],width:number,height:number,colorCount:number,delays?:number[]):ArrayBuffer};export default UPNG;
}
