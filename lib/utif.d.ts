declare module 'utif'{
 interface IFD{width:number;height:number;t256?:number[];t257?:number[]}
 const UTIF:{decode(b:ArrayBuffer):IFD[];decodeImage(b:ArrayBuffer,ifd:IFD):void;toRGBA8(ifd:IFD):Uint8Array};export default UTIF;
}
