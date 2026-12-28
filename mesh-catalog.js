import * as T from 'three';
const loaders={moped:()=>import('./mesh-moped.js'),touring3d:()=>import('./mesh-touring3d.js'),sport3d:()=>import('./mesh-sport3d.js'),cross3d:()=>import('./mesh-cross3d.js'),scooter3d:()=>import('./mesh-scooter3d.js'),integral3d:()=>import('./mesh-integral3d.js')};
export const isImported=id=>Object.hasOwn(loaders,id);
const packs=new Map(),waiting=new Map();
export async function loadImported(id){
 if(packs.has(id))return;
 if(!waiting.has(id))waiting.set(id,(async()=>{const {default:b64}=await loaders[id]();const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));const buffer=await new Response(stream).arrayBuffer();const view=new DataView(buffer);let p=0;const levels=[];for(let l=0;l<3;l++){const arrays=[];for(let i=0;i<3;i++){const n=view.getUint32(p,true);p+=4;const block=buffer.slice(p,p+n);p+=n;arrays.push(i===0?new Int16Array(block):i===1?new Uint8Array(block):new Uint16Array(block))}levels.push(arrays)}packs.set(id,levels)})().finally(()=>waiting.delete(id)));
 return waiting.get(id)
}
const srgb=Array.from({length:256},(_,i)=>{let s=i/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4});
export function importedGeometry(id,paint,tier=0){
 const [p,c,ix]=packs.get(id)[tier];const pos=new Float32Array(p.length),color=new Float32Array(c.length),tint=paint?new T.Color('#'+paint):null;
 for(let i=0;i<p.length;i+=3){pos[i]=p[i]/1000;pos[i+1]=p[i+1]/1000;pos[i+2]=p[i+2]/1000;const r=c[i],g=c[i+1],b=c[i+2],sat=Math.max(r,g,b)-Math.min(r,g,b);const recolor=tint&&(id==='integral3d'?r<120&&g<120&&b<120&&sat<20&&pos[i+1]>1.50:sat>45&&pos[i+1]>.58);color[i]=recolor?tint.r:srgb[r];color[i+1]=recolor?tint.g:srgb[g];color[i+2]=recolor?tint.b:srgb[b]}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(color,3));geo.setIndex(new T.BufferAttribute(ix,1));geo.computeVertexNormals();const out=geo.toNonIndexed();geo.dispose();return out;
}
