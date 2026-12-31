import {uploadedModels} from './new-models.js';
import * as T from 'three';
import { gunzipSync } from 'fflate';
import {revisedFinish,finishZone,discardArtifact} from './finish-tuned.js';
export const realSources=new Set(["titan", "xre", "s1000", "crossnew", "diavel", "lander", "mt25", "yamaharetro", "bonneville", "z1000", "africa", "tenere250", "zh2", "yamahanaked","atv","repsol93"]);
const loaders={hayabusa:()=>import('./mesh-hayabusa-new.js'),scooter3d:()=>import('./mesh-scooter3d-new.js'),componente31:()=>import('./mesh-componente31-new.js'),ml125:()=>import('./mesh-ml125-new.js'),panigale:()=>import('./mesh-panigale-new.js'),titan150:()=>import('./mesh-titan150-new.js'),titanclassic:()=>import('./mesh-titanclassic-new.js'),untitled:()=>import('./mesh-untitled-new.js'),z50:()=>import('./mesh-z50-new.js'),uvex:()=>import('./mesh-uvex-new.js'),atv:()=>import("./mesh-atv-pending.js"),repsol93:()=>import("./mesh-repsol93-pending.js"),mxhelmet:()=>import("./mesh-mxhelmet-pending.js"),"spectator-dress":()=>import("./mesh-spectator-dress-pending.js"),"spectator-sport":()=>import("./mesh-spectator-sport-pending.js"),s1000:()=>import('./mesh-s1000-real.js'),crossnew:()=>import('./mesh-crossnew-real.js'),diavel:()=>import('./mesh-diavel-real.js'),lander:()=>import('./mesh-lander-real.js'),mt25:()=>import('./mesh-mt25-real.js'),yamaharetro:()=>import('./mesh-yamaharetro-real.js'),bonneville:()=>import('./mesh-bonneville-real.js'),z1000:()=>import('./mesh-z1000-real.js'),africa:()=>import('./mesh-africa-real.js'),tenere250:()=>import('./mesh-tenere250-real.js'),zh2:()=>import('./mesh-zh2-real.js'),yamahanaked:()=>import('./mesh-yamahanaked-real.js'),titan:()=>import('./mesh-titan-real.js'),xre:()=>import('./mesh-xre-real.js'),moped:()=>import('./mesh-moped.js'),touring3d:()=>import('./mesh-touring3d.js'),sport3d:()=>import('./mesh-sport3d.js'),cross3d:()=>import('./mesh-cross3d.js'),integral3d:()=>import('./mesh-integral3d.js')};
for(const [id,m] of Object.entries(uploadedModels)){realSources.add(id);if(!m.nativeWheels)revisedFinish[id]=m.finish;}
export const isImported=id=>Object.hasOwn(loaders,id);
const packs=new Map(),waiting=new Map();
export async function loadImported(id){
 if(packs.has(id))return;
 if(!waiting.has(id))waiting.set(id,(async()=>{const {default:b64}=await loaders[id]();const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));let buffer;try{if(typeof DecompressionStream!=='function')throw Error('gzip nativo indisponível');const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));buffer=await new Response(stream).arrayBuffer();}catch{const decoded=gunzipSync(bytes);buffer=decoded.buffer.slice(decoded.byteOffset,decoded.byteOffset+decoded.byteLength);}const view=new DataView(buffer);let p=0;const levels=[];for(let l=0;l<3;l++){const arrays=[];for(let i=0;i<3;i++){const n=view.getUint32(p,true);p+=4;const block=buffer.slice(p,p+n);p+=n;arrays.push(i===0?new Int16Array(block):i===1?new Uint8Array(block):new Uint16Array(block))}levels.push(arrays)}packs.set(id,levels)})().finally(()=>waiting.delete(id)));
 return waiting.get(id)
}
const srgb=Array.from({length:256},(_,i)=>{let s=i/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4});
export function importedGeometry(id,paint,tier=0){
 const [p,c,ix]=packs.get(id)[tier];const pos=new Float32Array(p.length),color=new Float32Array(c.length),tint=paint?new T.Color('#'+paint):null;
 for(let i=0;i<p.length;i+=3){pos[i]=p[i]/1000;pos[i+1]=p[i+1]/1000;pos[i+2]=p[i+2]/1000;const r=c[i],g=c[i+1],b=c[i+2],sat=Math.max(r,g,b)-Math.min(r,g,b);const recolor=tint&&(id==='uvex'?pos[i+1]>1.43&&!(pos[i+2]<-.10&&pos[i+1]<1.70):id==='mxhelmet'?r>170&&g>170&&b>170:id==='integral3d'?r<120&&g<120&&b<120&&sat<20&&pos[i+1]>1.50:sat>45&&pos[i+1]>.58);color[i]=recolor?tint.r:srgb[r];color[i+1]=recolor?tint.g:srgb[g];color[i+2]=recolor?tint.b:srgb[b]}
 if(id==='integral3d'){const shell=new T.Color('#'+(paint||'252a30')),visor=new T.Color('#172b40');for(let i=0;i<pos.length;i+=3){const x=pos[i],y=pos[i+1],z=pos[i+2];const dim=(c[i]+c[i+1]+c[i+2])/3;const t=z<-.095&&y>1.43&&y<1.74&&dim<102?visor:shell; color[i]=t.r;color[i+1]=t.g;color[i+2]=t.b}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(color,3));geo.setIndex(new T.BufferAttribute(ix,1));geo.computeVertexNormals();
 if(tier===0&&(realSources.has(id)||importedAxles[id]||["mxhelmet","uvex","integral3d"].includes(id))){
  const normal=geo.attributes.normal.array,groups=new Map();
  for(let i=0;i<pos.length;i+=3){const key=[Math.round(pos[i]*115),Math.round(pos[i+1]*115),Math.round(pos[i+2]*115)].join(',');let a=groups.get(key);if(!a){a=[];groups.set(key,a)}a.push(i);}
  const saved=normal.slice();
  for(const a of groups.values()){if(a.length<2||a.length>64)continue;for(const i of a){let x=0,y=0,z=0;for(const j of a){if(saved[i]*saved[j]+saved[i+1]*saved[j+1]+saved[i+2]*saved[j+2]<.40)continue;x+=saved[j];y+=saved[j+1];z+=saved[j+2]}let len=Math.hypot(x,y,z);if(len>.001){normal[i]=x/len;normal[i+1]=y/len;normal[i+2]=z/len}}}
 }
 const out=geo.toNonIndexed();geo.dispose();return out;
}
// Axles measured on the original imported meshes (metres), from side projection.
// rear/front: vertical centre, longitudinal centre, tire lateral half-width.
export const importedAxles={
 atv:[[.40,.61,.18,-.385],[.40,.61,.18,.385],[.405,-.61,.18,-.385],[.405,-.61,.18,.385]],
 repsol93:[[.36,.796,.103],[.326,-.796,.078]],
s1000:[[0.31, 0.74, 0.1], [0.31, -0.71, 0.075]],
crossnew:[[0.34, 0.73, 0.075], [0.34, -0.74, 0.06]],
diavel:[[0.29, 0.78, 0.115], [0.29, -0.78, 0.08]],
lander:[[0.32, 0.7, 0.075], [0.34, -0.74, 0.06]],
mt25:[[0.31, 0.64, 0.087], [0.31, -0.68, 0.072]],
yamaharetro:[[0.33, 0.76, 0.075], [0.33, -0.75, 0.065]],
bonneville:[[0.33, 0.74, 0.08], [0.33, -0.72, 0.07]],
z1000:[[0.3, 0.77, 0.1], [0.3, -0.72, 0.075]],
africa:[[0.31, 0.7, 0.08], [0.34, -0.74, 0.065]],
tenere250:[[0.31, 0.65, 0.075], [0.34, -0.73, 0.06]],
zh2:[[0.31, 0.73, 0.1], [0.31, -0.73, 0.075]],
yamahanaked:[[0.3, 0.76, 0.1], [0.3, -0.73, 0.075]],

 titan:[[.326,.716,.070],[.333,-.716,.060]],
 xre:[[.345,.748,.078],[.383,-.748,.060]],
 moped:[[.423,.665,.047],[.423,-.644,.047]],
 touring3d:[[.288,.603,.086],[.285,-.690,.082]],
 sport3d:[[.339,.655,.112],[.340,-.655,.088]],
 cross3d:[[.336,.665,.080],[.334,-.646,.073]],
 scooter3d:[[.210,.544,.085],[.210,-.720,.085]]
};
for(const [id,m] of Object.entries(uploadedModels))importedAxles[id]=m.axles;
const finishCache=new Map();
function stableFinish(r,g,b,y,paint){
 const lum=(r+g+b)/3,sat=Math.max(r,g,b)-Math.min(r,g,b);
 if(sat>.105&&y>.53)return paint;
 if(sat>.14&&y<.53&&r>g&&g>b&&g>.1)return new T.Color('#b39960');
 const levels=['22272e','353d46','59646e','aab4bd','e5e8e6'];
 let key=levels[lum<.035?0:lum<.09?1:lum<.22?2:lum<.5?3:4];
 if(!finishCache.has(key))finishCache.set(key,new T.Color('#'+key));
 return finishCache.get(key);
}
// Remove residual fused tire triangles ahead of/below the axle. The front fender and
// suspension above the centerline stay intact. Wheel assembly itself is generated separately.
function residualTire(a,i,axes){
 for(const [cy,cz,w,cx=0] of axes){
  let shell=0,outer=0,frontCrown=0;
  for(let j=i;j<i+3;j++){
   const x=a.getX(j)-cx,y=a.getY(j)-cy,z=a.getZ(j)-cz,r=Math.hypot(y,z);
   const frontEdge=cz<0?z<-.30*cy:z>.30*cy;
   const safeZone=y<.30*cy&&(frontEdge||y<-.20*cy);
   if(safeZone&&Math.abs(x)<w+.10&&r>cy*.69&&r<cy*1.30)shell++;
   if(safeZone&&Math.abs(x)<w+.065&&r>cy*.76&&r<cy*1.21)outer++;
   if(cz<0&&z<-.19*cy&&y<.86*cy&&Math.abs(x)<w*.92&&r>cy*.68&&r<cy*1.27)frontCrown++;
  }
  if(shell===3||outer>=2||frontCrown>=2)return true;
 }
 return false;
}
export function importedBody(id,paint,tier=0){
 const raw=importedGeometry(id,null,tier),a=raw.attributes.position,n=raw.attributes.normal,c=raw.attributes.color,positions=[],normals=[],colors=[];
 const sharpColors={titan:'cc2419',xre:'d22922',moped:'292f36',touring3d:'43505c',sport3d:'205cc1',cross3d:'e96919',scooter3d:'e6b747',z1000:'389e46',zh2:'2e9c46',crossnew:'e56820',yamaharetro:'546d88',diavel:'ac282b',atv:'343d44'};
 const bodyPaint=new T.Color('#'+(paint||revisedFinish[id]?.paint||sharpColors[id]||'737983')),white=new T.Color('#f2f0e8'),black=new T.Color('#242930'),charcoal=new T.Color('#3c454e'),metal=new T.Color('#a6b2bb'),darkMetal=new T.Color('#666e75'),glass=new T.Color('#7e9eaf'),gold=new T.Color('#bf923c');
 const palette={paint:bodyPaint,black,seat:new T.Color('#262930'),charcoal,metal,darkMetal,glass:new T.Color('#32444e'),lamp:white,accent:paint?bodyPaint:new T.Color('#f1e6d0'),redAccent:paint?bodyPaint:new T.Color('#c82b30')};
 for(let i=0;i<a.count;i+=3){
  let x=0,y=0,z=0,r=0,g=0,b=0;for(let j=0;j<3;j++){let k=i+j;x+=a.getX(k)/3;y+=a.getY(k)/3;z+=a.getZ(k)/3;r+=c.getX(k)/3;g+=c.getY(k)/3;b+=c.getZ(k)/3}
  // The imported asset is fused. Remove triangles inside measured tire volumes;
  // new wheel meshes and their independently rotating hubs fill those apertures.
  const sourceReal=realSources.has(id);
  if(uploadedModels[id]&&(y<.13||(y<.23&&Math.abs(x)>.17&&z>-.40&&z<.48)))continue;
  if(residualTire(a,i,importedAxles[id])||importedAxles[id].some(([cy,cz,w,cx=0])=>{const distance=Math.hypot(y-cy,z-cz),extra=['mt25','panigale','ml125','s1000'].includes(id);return Math.abs(x-cx)<w+(extra?.11:sourceReal?.045:.075)&&distance<cy*(extra?1.12:1.02)&&(y<cy+.25||!extra||distance<cy*.91)})||discardArtifact(id,x,y,z,importedAxles[id]))continue;
  if(sourceReal){
   const zone=finishZone(id,x,y,z,n.getX(i),(r+g+b)/3,Math.max(r,g,b)-Math.min(r,g,b));
   const tint=zone?palette[zone]:paint&&(id==='atv'?y>.72&&(r+g+b)/3>.45:y>.53&&(Math.max(r,g,b)-Math.min(r,g,b)>.10||(r+g+b)/3>.48))?bodyPaint:null;
   for(let j=0;j<3;j++){const k=i+j;positions.push(a.getX(k),a.getY(k),a.getZ(k));normals.push(n.getX(k),n.getY(k),n.getZ(k));const base=tint||(z>.55&&y>.48&&r>g*1.65&&r>b*1.65&&r>.13?palette.redAccent:stableFinish(r,g,b,y,bodyPaint));colors.push(base.r,base.g,base.b)}continue;}
  const max=Math.max(r,g,b),min=Math.min(r,g,b),sat=max-min,lum=(r+g+b)/3;let t;
  if(id==='scooter3d')t=y>.96&&z>.08?black:(y>.58&&z<-.60&&lum>.35?white:bodyPaint);
  else if(id==='moped')t=paint&&y>.45&&y<1.14&&Math.abs(x)<.16&&lum<.32?bodyPaint:lum<.035?black:lum>.24?metal:charcoal;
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

// Preserve the original downloaded body AND rims/tires, split by measured wheel volumes.
export function nativeAssemblyGeometry(id,paint,tier=0){
 const raw=importedGeometry(id,null,tier),a=raw.attributes.position,n=raw.attributes.normal,c=raw.attributes.color;
 const axes=importedAxles[id],sets=Array.from({length:axes.length+1},()=>({p:[],n:[],c:[]}));
 const tint=paint?new T.Color('#'+paint):null;
 const bodyPaint=tint||new T.Color('#'+uploadedModels[id].finish.paint),seat=new T.Color('#242a31'),gray=new T.Color('#424952'),silver=new T.Color('#aab2b7'),redSeat=new T.Color('#bd2527'),glass=new T.Color('#36434d'),lamp=new T.Color('#dedfda');
 for(let i=0;i<a.count;i+=3){
  let x=0,y=0,z=0,r=0,g=0,b=0;
  for(let j=0;j<3;j++){let k=i+j;x+=a.getX(k)/3;y+=a.getY(k)/3;z+=a.getZ(k)/3;r+=c.getX(k)/3;g+=c.getY(k)/3;b+=c.getZ(k)/3;}
  const wheel=axes.findIndex(([cy,cz,w,cx=0])=>Math.abs(x-cx)<w+.038&&Math.hypot(y-cy,z-cz)<cy+.014);
  if(wheel<0&&residualTire(a,i,axes))continue;
  const out=sets[wheel+1];
  // Preserve painted panels, lights, metal and the distinctive red Hayabusa seat unless a custom colour is requested.
  const lum=(r+g+b)/3,sat=Math.max(r,g,b)-Math.min(r,g,b),ax=Math.abs(x);let finish=null;
  if(wheel<0){
   if(id==='hayabusa'){
    // Use coherent NPR fairing zones; preserve the original silhouette, lights, red seat and black intakes.
    if(z<-.55&&y>.99&&ax<.20)finish=glass;
    else if(z>-.02&&z<.42&&y>.70&&r>g*1.5&&r>b*1.5)finish=redSeat;
    else if(z>.37&&y>.83&&ax<.16&&lum<.35)finish=seat;
    else if(y>.38&&y<.95&&z<.18&&z>-.83&&ax>.11&&lum>.07&&sat<.24)finish=bodyPaint;
    else if(y>.70&&z>-.48&&z<.14&&lum>.10&&sat<.27)finish=bodyPaint;
    else if(z>.30&&y>.58&&ax>.09&&lum>.12&&sat<.25)finish=bodyPaint;
   }else if(id==='scooter3d'){
    if(z<-.47&&y>.64&&y<.91&&lum>.38&&sat<.15)finish=lamp;
    else if(z>.04&&z<.65&&y>.67&&ax<.19&&lum<.22)finish=seat;
    else if(y>.33&&y<1.00&&ax>.10&&(b>r*1.18&&b>g*1.04||z<-.22&&lum>.09&&sat<.22))finish=bodyPaint;
   }else if(id==='titan150'){
    if(y>.52&&b>r*1.20&&b>g*1.10&&b>.05)finish=bodyPaint;
    else if(z>.13&&z<.73&&y>.72&&ax<.14&&lum<.22)finish=seat;
   }
   if(!finish&&y<.57&&sat<.075&&lum>.20)finish=silver;
   if(!finish)finish=stableFinish(r,g,b,y,bodyPaint);
  }
  for(let j=0;j<3;j++){let k=i+j;out.p.push(a.getX(k),a.getY(k),a.getZ(k));out.n.push(n.getX(k),n.getY(k),n.getZ(k));out.c.push(finish?finish.r:c.getX(k),finish?finish.g:c.getY(k),finish?finish.b:c.getZ(k));}
 }
 raw.dispose();return sets.map(({p,n,c})=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g;});
}
