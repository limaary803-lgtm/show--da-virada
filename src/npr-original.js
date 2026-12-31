// Genuine mesh data extracted from the supplied V2 game. No external assets or network services.
import * as T from 'three';
import {gunzipSync} from 'fflate';
import {nprInfo,nprPalette} from './npr-original-info.js';
export {nprInfo,nprPalette};
const loaders={
 npr00:()=>import('./mesh-npr00-new.js'),npr01:()=>import('./mesh-npr01-new.js'),npr02:()=>import('./mesh-npr02-new.js'),npr03:()=>import('./mesh-npr03-new.js'),npr04:()=>import('./mesh-npr04-new.js'),npr05:()=>import('./mesh-npr05-new.js'),npr06:()=>import('./mesh-npr06-new.js'),npr07:()=>import('./mesh-npr07-new.js'),npr08:()=>import('./mesh-npr08-new.js'),npr09:()=>import('./mesh-npr09-new.js'),npr10:()=>import('./mesh-npr10-new.js')
};
export const isNpr=id=>Object.hasOwn(nprInfo,id);
const cache=new Map(),pending=new Map();
export async function loadNpr(id){
 if(cache.has(id))return;if(pending.has(id))return pending.get(id);
 const task=(async()=>{const {default:b64}=await loaders[id](),raw=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),d=gunzipSync(raw),v=new DataView(d.buffer,d.byteOffset,d.byteLength);let off=0;const sets=[];
 for(let k=0;k<6;k++){let n=v.getUint32(off,true),l=v.getUint32(off+4,true);off+=8;const p=new Float32Array(n*3),norm=new Float32Array(n*3),mat=new Uint8Array(n);
 for(let i=0;i<n;i++){for(let j=0;j<3;j++){p[i*3+j]=v.getInt16(off+i*14+j*2,true)/10000;norm[i*3+j]=v.getInt16(off+i*14+6+j*2,true)/10000;}mat[i]=v.getInt16(off+i*14+12,true)}off+=n*14;let ix=new Uint16Array(l);for(let i=0;i<l;i++)ix[i]=v.getUint16(off+i*2,true);off+=l*2;sets.push({p,norm,mat,ix});}
 if(off!==d.length)throw Error('Pacote NPR inválido');cache.set(id,sets);
 })().finally(()=>pending.delete(id));pending.set(id,task);return task;
}
export function originalAssembly(id,paint,trim=0,keepBags=false){
 const m=nprInfo[id],sets=cache.get(id);if(!sets)throw Error('Malha NPR não carregada');
 const tint=paint?new T.Color('#'+paint):null;
 function geometry(s,index){const p=[],n=[],c=[];for(let i=0;i<s.ix.length;i+=3){
   const a=s.ix[i],b=s.ix[i+1],d=s.ix[i+2],z=(s.p[a*3+2]+s.p[b*3+2]+s.p[d*3+2])/3,y=(s.p[a*3+1]+s.p[b*3+1]+s.p[d*3+1])/3,x=Math.abs((s.p[a*3]+s.p[b*3]+s.p[d*3])/3),mi=s.mat[a];
   if(index===0&&((trim&1)&&z>.28&&y<.83&&x>.16&&[5,9,14,29].includes(mi)||(trim&2)&&mi===m.paint&&y>.42&&x>.10||(trim&4)&&z<-.45&&y>.7&&[7,23].includes(mi)))continue;
   for(const k of [a,b,d]){p.push(...s.p.subarray(k*3,k*3+3));n.push(...s.norm.subarray(k*3,k*3+3));const mi=s.mat[k];if(index===0&&tint&&mi===m.paint)c.push(tint.r,tint.g,tint.b);else c.push(-1-(mi+.5)/nprPalette.length,0,0);}
 }
 const g=new T.BufferGeometry();if(index===1||index===2)g.userData.contactHalf=m.wheels[index-1][4];g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g;}
 // The supplied archive still contains the alforge mesh in section 5;
 // leave the original data intact but never attach it to any event motorcycle.
 const body=geometry(sets[0],0);return {body,parts:m.wheels.map((w,i)=>({g:geometry(sets[i+1],i+1),pivot:new T.Vector3(...w.slice(0,3)),radius:w[3]}))};
}
// Additional motorcycle geometries from the existing Rolê project, lit by
// the same NPR material; the eleven original ZIP meshes remain unchanged.
export const nprExtras={
 pop:{name:'Honda Pop 110i',pilot:'npr00'},biz:{name:'Honda Biz',pilot:'npr00'},
 bros:{name:'Honda Bros',pilot:'npr04'},crosser:{name:'Yamaha Crosser',pilot:'npr04'},
 ybr:{name:'Yamaha YBR',pilot:'npr01'},cb300:{name:'Honda CB 300',pilot:'npr06'},
 cb500x:{name:'Honda CB 500X',pilot:'npr10'},s1000:{name:'BMW S1000RR',pilot:'npr03'},
 panigale:{name:'Ducati Panigale',pilot:'npr03'},scooter3d:{name:'Honda PCX · scooter',pilot:'npr00'},
 z1000:{name:'Kawasaki Z1000',pilot:'npr06'},ml125:{name:'Honda ML 125',pilot:'npr01'},
 moped:{name:'Bicicleta motorizada',pilot:'npr00'}
};
export const nprCatalog={...Object.fromEntries(Object.entries(nprInfo).map(([id,m])=>[id,m.name])),...Object.fromEntries(Object.entries(nprExtras).map(([id,m])=>[id,m.name]))};
// Store a legacy motorcycle id plus a versioned visual reference. Old panels retain a valid vehicle.
export function serverNprLook(o){if(!isNpr(o.model))return {...o,appearance:{...(o.appearance||{}),npr_bike:"legacy"}};return {...o,model:nprInfo[o.model].fallback,appearance:{...(o.appearance||{}),npr_bike:o.model}}}
export function visualNprModel(o){const id=o?.appearance?.npr_bike;return isNpr(id)&&nprInfo[id].fallback===o.model?id:o?.model}
export function paletteTexture(){const a=new Float32Array(nprPalette.length*3*4);for(let i=0;i<nprPalette.length;i++)for(let j=0;j<3;j++)a.set(nprPalette[i][j],(j*nprPalette.length+i)*4);const t=new T.DataTexture(a,nprPalette.length,3,T.RGBAFormat,T.FloatType);t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t}
export function decodeNprColor(r,g,b){if(r>=0)return [r,g,b];return nprPalette[Math.max(0,Math.min(nprPalette.length-1,Math.floor((-1-r)*nprPalette.length+.001)))][1].slice(0,3)}

export function originalPilot(id,opts={}){
 const sets=cache.get(id); if(!sets)return null;
 function geometry(s){const p=new Float32Array(s.ix.length*3),n=new Float32Array(p.length),c=new Float32Array(p.length);for(let i=0;i<s.ix.length;i++){const k=s.ix[i];p.set(s.p.subarray(k*3,k*3+3),i*3);n.set(s.norm.subarray(k*3,k*3+3),i*3);c[i*3]=-1-(s.mat[k]+.5)/nprPalette.length;}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.computeBoundingBox();return g}
 return {body:geometry(sets[3]),head:geometry(sets[4]),visor:null};
}
const byLegacy=Object.fromEntries(Object.entries(nprInfo).map(([id,m])=>[m.fallback,id]));
export function eventNprModel(id){return isNpr(id)||Object.hasOwn(nprExtras,id)?id:byLegacy[id]||({cf450mt:'npr10',cb500x:'npr10',bros:'npr04',crosser:'npr04',cg125:'npr00',pop:'npr00',delivery:'npr00',ybr:'npr01',biz:'npr00',scooter3d:'npr00',cross3d:'npr07',xt660r:'npr05',s1000:'npr03',panigale:'npr03',touring3d:'npr09',sport3d:'npr03'})[id]||'npr00'}
