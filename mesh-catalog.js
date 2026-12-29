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
 if(id==='integral3d'){const shell=new T.Color('#'+(paint||'252a30')),visor=new T.Color('#172b40');for(let i=0;i<pos.length;i+=3){const x=pos[i],y=pos[i+1],z=pos[i+2];const dim=(c[i]+c[i+1]+c[i+2])/3;const t=z<-.095&&y>1.43&&y<1.74&&dim<102?visor:shell; color[i]=t.r;color[i+1]=t.g;color[i+2]=t.b}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(color,3));geo.setIndex(new T.BufferAttribute(ix,1));geo.computeVertexNormals();const out=geo.toNonIndexed();geo.dispose();return out;
}
// Axles measured on the original imported meshes (metres), from side projection.
// rear/front: vertical centre, longitudinal centre, tire lateral half-width.
export const importedAxles={
 moped:[[.423,.665,.047],[.423,-.644,.047]],
 touring3d:[[.288,.603,.086],[.285,-.690,.082]],
 sport3d:[[.339,.655,.112],[.340,-.655,.088]],
 cross3d:[[.336,.665,.080],[.334,-.646,.073]],
 scooter3d:[[.210,.544,.085],[.210,-.720,.085]]
};
export function importedBody(id,paint,tier=0){
 const raw=importedGeometry(id,null,tier),a=raw.attributes.position,n=raw.attributes.normal,c=raw.attributes.color,positions=[],normals=[],colors=[];
 const sharpColors={moped:'292f36',touring3d:'43505c',sport3d:'205cc1',cross3d:'e96919',scooter3d:'e6b747'};
 const bodyPaint=new T.Color('#'+(paint||sharpColors[id])),white=new T.Color('#f2f0e8'),black=new T.Color('#242930'),charcoal=new T.Color('#3c454e'),metal=new T.Color('#a6b2bb'),darkMetal=new T.Color('#666e75'),glass=new T.Color('#7e9eaf'),gold=new T.Color('#bf923c');
 for(let i=0;i<a.count;i+=3){
  let x=0,y=0,z=0,r=0,g=0,b=0;for(let j=0;j<3;j++){let k=i+j;x+=a.getX(k)/3;y+=a.getY(k)/3;z+=a.getZ(k)/3;r+=c.getX(k)/3;g+=c.getY(k)/3;b+=c.getZ(k)/3}
  // The imported asset is fused. Remove triangles inside measured tire volumes;
  // new wheel meshes and their independently rotating hubs fill those apertures.
  if(importedAxles[id].some(([cy,cz,w])=>Math.abs(x)<w+.075&&Math.hypot(y-cy,z-cz)<cy*1.02))continue;
  const max=Math.max(r,g,b),min=Math.min(r,g,b),sat=max-min,lum=(r+g+b)/3;let t;
  if(id==='scooter3d')t=y>.96&&z>.08?black:(y>.58&&z<-.60&&lum>.35?white:bodyPaint);
  else if(id==='moped')t=lum<.035?black:lum>.24?metal:(paint&&y>.5?bodyPaint:charcoal);
  else if(y>.72&&z<-.55&&sat<.10&&lum>.07)t=glass;
  else if(lum<.035)t=black;
  else if(sat>.065&&max===r&&g>b&&g>.08&&y<.67)t=gold;
  else if(y<.66&&sat<.10)t=lum>.19?metal:lum>.07?darkMetal:black;
  else if(id==='sport3d'&&lum>.48&&sat<.14)t=white;
  else if(id==='touring3d'&&lum>.46&&sat<.12)t=metal;
  else if(y>.77&&z>.15&&lum<.13)t=black;
  else if(sat>.07||id==='touring3d'&&y>.62)t=bodyPaint;
  else t=lum>.22?metal:lum>.07?charcoal:black;
  for(let j=0;j<3;j++){const k=i+j;positions.push(a.getX(k),a.getY(k),a.getZ(k));normals.push(n.getX(k),n.getY(k),n.getZ(k));colors.push(t.r,t.g,t.b)}
 }
 raw.dispose();const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(positions,3));out.setAttribute('normal',new T.Float32BufferAttribute(normals,3));out.setAttribute('color',new T.Float32BufferAttribute(colors,3));return out
}
