export type Point={x:number;y:number};
export type Rect=Point&{width:number;height:number};
export type Ratio=readonly [number,number];
export type CropShape='rectangle'|'ellipse'|'rounded'|'polygon'|'rotate'|'flip-x'|'flip-y'|'straighten'|'perspective';
export const cropConfigs:{shape:CropShape;ratio?:Ratio}[]=[
 {shape:'rectangle'},{shape:'ellipse',ratio:[1,1]},{shape:'rectangle',ratio:[1,1]},{shape:'ellipse'},{shape:'polygon'},{shape:'rounded'},
 {shape:'rectangle',ratio:[1,1]},{shape:'rectangle',ratio:[4,3]},{shape:'rectangle',ratio:[16,9]},{shape:'rectangle',ratio:[9,16]},
 {shape:'rotate'},{shape:'flip-x'},{shape:'flip-y'},{shape:'straighten'},{shape:'perspective'}
];
export function cropConfig(op:number){const cfg=cropConfigs[op-331];if(!cfg)throw Error('Unknown crop operation.');return cfg}
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
export function dimensions(w:number,h:number){if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>8192||h>8192||w*h>8_000_000)throw Error('Output exceeds 8 megapixels or 8192 pixels per side. Reduce the selection.');return {width:w,height:h}}
export function fitRect(box:Rect,w:number,h:number,ratio?:Ratio):Rect{
 if(![box.x,box.y,box.width,box.height,w,h].every(Number.isFinite)||w<1||h<1)throw Error('Invalid crop dimensions.');
 const x=clamp(Math.round(box.x),0,w-1),y=clamp(Math.round(box.y),0,h-1),aw=clamp(Math.round(box.width),1,w-x),ah=clamp(Math.round(box.height),1,h-y);
 if(!ratio)return {x,y,width:aw,height:ah};
 const [a,b]=ratio,k=Math.floor(Math.min(aw/a,ah/b));if(k<1)throw Error('Selection is too small for this aspect ratio.');
 return {x:x+Math.floor((aw-a*k)/2),y:y+Math.floor((ah-b*k)/2),width:a*k,height:b*k};
}
export function selectRect(a:Point,b:Point,w:number,h:number,ratio?:Ratio){return fitRect({x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),width:Math.abs(a.x-b.x),height:Math.abs(a.y-b.y)},w,h,ratio)}
export function initialRect(w:number,h:number,ratio?:Ratio){return fitRect({x:0,y:0,width:w,height:h},w,h,ratio)}
export function validateRect(r:Rect,w:number,h:number,ratio?:Ratio){dimensions(r.width,r.height);if(!Number.isInteger(r.x)||!Number.isInteger(r.y)||r.x<0||r.y<0||r.x+r.width>w||r.y+r.height>h)throw Error('Crop must be inside the image.');if(ratio&&r.width*ratio[1]!==r.height*ratio[0])throw Error('Crop dimensions must match the selected aspect ratio.')}
const cross=(a:Point,b:Point,c:Point)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
export function validPoints(points:Point[],w:number,h:number){if(points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.y<0||p.x>w||p.y>h))throw Error('Points must be inside the image.');}
export function polygonArea(points:Point[]){return points.reduce((area,p,i)=>{const q=points[(i+1)%points.length];return area+p.x*q.y-q.x*p.y},0)/2}
export function polygonBounds(points:Point[],w:number,h:number):Rect{validPoints(points,w,h);if(points.length<3||points.length>64||Math.abs(polygonArea(points))<1)throw Error('Mark at least three non-collinear points (up to 64).');const x=Math.floor(Math.min(...points.map(p=>p.x))),y=Math.floor(Math.min(...points.map(p=>p.y)));const width=Math.ceil(Math.max(...points.map(p=>p.x)))-x,height=Math.ceil(Math.max(...points.map(p=>p.y)))-y;validateRect({x,y,width,height},w,h);return {x,y,width,height}}
export function fullCorners(w:number,h:number):Point[]{return [{x:0,y:0},{x:w,y:0},{x:w,y:h},{x:0,y:h}]}
export function perspectiveSize(p:Point[],w:number,h:number){validPoints(p,w,h);if(p.length!==4||p.some((a,i)=>cross(a,p[(i+1)%4],p[(i+2)%4])<=0)||polygonArea(p)<4)throw Error('Select four distinct convex corners clockwise: top-left, top-right, bottom-right, bottom-left.');return dimensions(Math.max(1,Math.round(Math.max(dist(p[0],p[1]),dist(p[3],p[2])))),Math.max(1,Math.round(Math.max(dist(p[0],p[3]),dist(p[1],p[2])))))}
/** Projective mapping of unit square to ordered quadrilateral, not affine stretching. */
export function homography(p:Point[]){const [a,b,c,d]=p,dx=b.x-c.x,dy=b.y-c.y,ex=d.x-c.x,ey=d.y-c.y,sx=a.x-b.x+c.x-d.x,sy=a.y-b.y+c.y-d.y,den=dx*ey-ex*dy;if(Math.abs(den)<1e-10)throw Error('Degenerate perspective selection.');const g=(sx*ey-ex*sy)/den,h=(dx*sy-sx*dy)/den;const A=b.x-a.x+g*b.x,B=d.x-a.x+h*d.x,D=b.y-a.y+g*b.y,E=d.y-a.y+h*d.y;return (u:number,v:number):Point=>{const z=g*u+h*v+1;return {x:(A*u+B*v+a.x)/z,y:(D*u+E*v+a.y)/z}}}
export function rotationSize(w:number,h:number,degrees:number,trim=false){if(!Number.isFinite(degrees)||Math.abs(degrees)>360)throw Error('Choose a valid rotation angle.');const t=degrees*Math.PI/180,c=Math.abs(Math.cos(t)),s=Math.abs(Math.sin(t));if(!trim)return dimensions(Math.max(1,Math.ceil(w*c+h*s-1e-8)),Math.max(1,Math.ceil(w*s+h*c-1e-8)));
 // Largest centered rectangle of the original aspect ratio, whose corners lie in the rotated source.
 const factor=Math.min(w/(w*c+h*s),h/(w*s+h*c));return dimensions(Math.max(1,Math.floor(w*factor+1e-8)),Math.max(1,Math.floor(h*factor+1e-8)))}
