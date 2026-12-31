import * as T from 'three';
import {gunzipSync} from 'fflate';
import {ELEVATIONS,HEIGHT_STEP} from './geo-heights.js';
export function terrainHeight(d){if(d<0||d>(ELEVATIONS.length-1)*HEIGHT_STEP)return 0;const q=d/HEIGHT_STEP,i=Math.floor(q),f=q-i;return ((ELEVATIONS[i]||0)*(1-f)+(ELEVATIONS[i+1]??ELEVATIONS[i])*f)/100;}
export function createGeoStream(scene,lowPower,roadClearance=null){
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 // Facade and roof detail on the original mapped buildings. No extra draw
 // calls, giant textures or repeated geometry on mobile.
 material.userData.cinematicShared=true;
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec3 facade; varying vec3 vFacade;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFacade=facade;');
  shader.fragmentShader='varying vec3 vFacade;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    if(vFacade.z>0.5){
     vec2 f=fract(vFacade.xy);
     if(vFacade.z>3.5){
      float row=step(.90,f.y);float tile=step(.96,fract(f.x+floor(vFacade.y)*.5));
      diffuseColor.rgb*=1.-.13*max(row,tile);
     }else{
      float tall=step(2.5,vFacade.z),medium=step(1.5,vFacade.z);
      float wx=mix(.22,.10,tall),wy=mix(.25,.14,medium);
      float frame=smoothstep(wx-.02,wx+.02,f.x)*(1.-smoothstep(1.-wx-.02,1.-wx+.02,f.x))*smoothstep(wy-.02,wy+.02,f.y)*(1.-smoothstep(.83,.86,f.y));
      float inner=smoothstep(wx+.045,wx+.07,f.x)*(1.-smoothstep(1.-wx-.07,1.-wx-.045,f.x))*smoothstep(wy+.045,wy+.07,f.y)*(1.-smoothstep(.77,.81,f.y));
      vec3 wall=diffuseColor.rgb;vec3 glass=mix(vec3(.075,.135,.19),vec3(.22,.36,.43),smoothstep(.23,.82,f.y));
      glass+=vec3(.10,.07,.045)*smoothstep(.61,.77,f.y);
      float mullion=1.-smoothstep(.012,.034,abs(f.x-.5));glass=mix(glass,vec3(.30,.31,.30),mullion*.72);
      float band=(1.-smoothstep(.035,.075,abs(f.y-.07)))*medium;
      diffuseColor.rgb=mix(wall,wall*.82,band*.48);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.56,.53),frame);
      diffuseColor.rgb=mix(diffuseColor.rgb,glass,inner);
      float sill=(1.-smoothstep(.018,.037,abs(f.y-.19)))*smoothstep(wx-.045,wx,f.x)*(1.-smoothstep(1.-wx,1.-wx+.045,f.x));
      diffuseColor.rgb=mix(diffuseColor.rgb,wall*.78,sill*.8);
     }
    }`);
 };
 material.customProgramCacheKey=()=> 'role-v22-facade-1';
 const meshes=new Map(),packs=new Map(),pending=new Set();let manifest=null,buildingCells=null,last=0,wanted=new Set(),generation=0;
 const ready=fetch('./assets/geo/manifest.json').then(r=>{if(!r.ok)throw Error('Mapa');return r.json()}).then(m=>{manifest=m;buildingCells=new Set(m.buildingCells||[]);return m}).catch(e=>console.warn('Mapa indisponível',e));
 async function readPack(name){if(!packs.has(name)){const p=fetch('./assets/geo/'+name).then(r=>{if(!r.ok)throw Error('Trecho');return r.arrayBuffer()}).catch(e=>{packs.delete(name);throw e});packs.set(name,p);while(packs.size>3)packs.delete(packs.keys().next().value)}return packs.get(name)}
 async function add(t){
  const key=t.pack+':'+t.offset;if(meshes.has(key)||pending.has(key))return;pending.add(key);
  try{const data=gunzipSync(new Uint8Array(await readPack(t.pack),t.offset,t.size)),dv=new DataView(data.buffer,data.byteOffset,data.byteLength),n=dv.getUint32(0,true);if(n!==t.triangles||4+n*19!==data.length)throw Error('Trecho inválido');if(!wanted.has(key))return;
   const pos=new Float32Array(n*9),colors=new Float32Array(n*9),facade=new Float32Array(n*9),palette=manifest.palette.map(x=>new T.Color(Array.isArray(x)?new T.Color(x[0],x[1],x[2]):x));let p=4;
   for(let i=0;i<n;i++){
    let k=i*9;for(let j=0;j<9;j++)pos[k+j]=dv.getInt16(p+j*2,true)*.04;const mi=dv.getUint8(p+18),c=palette[mi]||palette[0];
    if(roadClearance){
     const probes=[];for(let j=0;j<3;j++)probes.push(roadClearance(pos[k+j*3]+t.x,pos[k+j*3+2]+t.z));
     const mid=roadClearance((pos[k]+pos[k+3]+pos[k+6])/3+t.x,(pos[k+2]+pos[k+5]+pos[k+8])/3+t.z);
     const near=[...probes,mid].filter(Boolean).filter(v=>v.distance< (v.offset?5.1:9.4));
     if(near.length){
      // Terrain triangles cannot protrude into the live ribbon. Existing mapped
      // local road surfaces and building fragments crossing it are discarded.
      if([0,1,15].includes(mi)){
       const y=Math.min(...near.map(v=>v.y))-.24;
       for(let j=0;j<3;j++)if(pos[k+j*3+1]>y)pos[k+j*3+1]=y;
      }else if([2,3,4,5,6,7,8,9,10,11,12,13,16].includes(mi)){
       for(let j=1;j<3;j++){pos[k+j*3]=pos[k];pos[k+j*3+1]=pos[k+1];pos[k+j*3+2]=pos[k+2]}
      }
     }
    }
    for(let j=0;j<3;j++){colors[k+j*3]=c.r;colors[k+j*3+1]=c.g;colors[k+j*3+2]=c.b}
    if([4,6,8,10,12].includes(mi)){
     // The original building walls are quads split into two triangles. One
     // floor origin and tangent per face, keeping windows aligned vertically.
     let x0=pos[k],z0=pos[k+2],x1=pos[k+3],z1=pos[k+5],x2=pos[k+6],z2=pos[k+8];
     let dx=x1-x0,dz=z1-z0;if(Math.hypot(x2-x0,z2-z0)>Math.hypot(dx,dz)){dx=x2-x0;dz=z2-z0}
     let l=Math.hypot(dx,dz),bottom=Math.min(pos[k+1],pos[k+4],pos[k+7]),height=Math.max(pos[k+1],pos[k+4],pos[k+7])-bottom;
     if(l>.73&&height>.65){if(Math.abs(dx)>Math.abs(dz)?dx<0:dz<0){dx=-dx;dz=-dz}dx/=l;dz/=l;const u0=Math.min(x0*dx+z0*dz,x1*dx+z1*dz,x2*dx+z2*dz),floors=Math.max(1,Math.round(height/1.2)),bays=Math.max(1,Math.round(l/(height>6?1.25:1.55))),style=height>7?3:height>3.1?2:1;
      for(let j=0;j<3;j++){let a=k+j*3;facade[a]=(pos[a]*dx+pos[a+2]*dz-u0)/l*bays;facade[a+1]=(pos[a+1]-bottom)/height*floors;facade[a+2]=style}
     }
    }else if([5,7,9,11,13].includes(mi)){for(let j=0;j<3;j++){let a=k+j*3;facade[a]=(pos[a]+t.x)*1.8;facade[a+1]=(pos[a+2]+t.z)*2.7;facade[a+2]=4}}
    p+=19
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(colors,3));g.setAttribute('facade',new T.BufferAttribute(facade,3));g.computeVertexNormals();g.computeBoundingSphere();const mesh=new T.Mesh(g,material);mesh.position.set(t.x,0,t.z);scene.add(mesh);meshes.set(key,mesh);
  }catch(e){console.warn('Trecho do mapa',e)}finally{pending.delete(key)}
 }
 function update(x,z,force=false){if(!manifest||(!force&&performance.now()-last<600))return;last=performance.now();const dist=t=>Math.hypot(Math.max(t.x-x,0,x-t.x-700),Math.max(t.z-z,0,z-t.z-700));const nearby=manifest.tiles.filter(t=>dist(t)<(lowPower?210:360)).sort((a,b)=>dist(a)-dist(b)).slice(0,lowPower?4:6);wanted=new Set(nearby.map(t=>t.pack+':'+t.offset));for(const [k,m] of meshes)if(!wanted.has(k)){scene.remove(m);m.geometry.dispose();meshes.delete(k)}const now=++generation;void(async()=>{for(const t of nearby){if(now!==generation)break;await add(t)}})()}
 function canBuild(x,z,r=5){if(!buildingCells)return false;for(let a=Math.floor((x-r)/10);a<=Math.floor((x+r)/10);a++)for(let b=Math.floor((z-r)/10);b<=Math.floor((z+r)/10);b++)if(buildingCells.has(a*10000+b+5000))return false;return true}
 return {ready,update,canBuild,get count(){return meshes.size}};
}
