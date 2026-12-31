import * as T from 'three';
import {flatten,material} from './fabrica.js';
// Simplified original 3D representations of local landmarks. Position is anchored to the mapped road.
const mat=c=>new T.MeshLambertMaterial({color:c});
function piece(g,geo,c,x,y,z){const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);g.add(m);return m}
function box(g,w,h,d,c,x,y,z){return piece(g,new T.BoxGeometry(w,h,d),c,x,y,z)}
function beam(g,a,b,w,c){let A=new T.Vector3(...a),B=new T.Vector3(...b),q=B.clone().sub(A);let m=piece(g,new T.BoxGeometry(w,q.length(),w),c,...A.add(B).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.normalize());return m}
function sign(g,scene,text,sub,w,h,x,y,z,bg='#175e45'){
 const cv=document.createElement('canvas');cv.width=1024;cv.height=270;const ctx=cv.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,1024,270);ctx.strokeStyle='#f5f4e8';ctx.lineWidth=14;ctx.strokeRect(11,11,1002,248);
 ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 98px system-ui';ctx.fillText(text,512,111,975);ctx.font='bold 59px system-ui';ctx.fillText(sub,512,206,975);
 const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(cv),depthTest:true}));s.scale.set(w,h,1);let v=new T.Vector3(x,y,z);g.updateMatrixWorld(true);s.position.copy(g.localToWorld(v));scene.add(s)
}
function add(scene,g){if(!g.children.length)return;g.updateMatrixWorld(true);let geo=flatten(g,null,()=>true,false);const m=new T.Mesh(geo,material);scene.add(m);g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})}
function at(sample,d,dy=0){let p=sample(d),g=new T.Group();g.position.set(p.x,(p.y||0)+dy,p.z);g.rotation.y=p.angle;return g}
function tower(g,x,z,H,W,D,c){box(g,W,H,D,c,x,H/2,z);for(let k=2;k<H-1;k+=2.2){box(g,W+.08,.14,D+.10,0xced4d5,x,k,z);for(let s of [-1,1])box(g,W*.73,.9,.06,0x5c849b,x,k+1,z+s*(D/2+.04))}box(g,W*.82,.75,D*.80,0x849daa,x,H+.37,z)}
function palms(g,x,z){const trunk=piece(g,new T.CylinderGeometry(.15,.23,4,7),0x9c8062,x,2,z);for(let i=0;i<6;i++){let a=i*Math.PI/3;const t=piece(g,new T.ConeGeometry(.68,2.45,5),0x3c8755,x+Math.cos(a)*.7,4.1,z+Math.sin(a)*.7);t.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(Math.cos(a),-.30,Math.sin(a)).normalize())}}
export function installLandmarks(scene,sample,L,MARKS,roadRibbon,clear=()=>true){
 function safe(g,x,z,r){g.updateMatrixWorld(true);let p=g.localToWorld(new T.Vector3(x,0,z));return clear(p.x,p.z,r)}
 // Each steel segment follows the actual curved road, with no diagonal beam across the exit.
 const steel=0x858d8c,light=0xc0c5c0,b=new T.Group();
 const start=L.bridgeStart,end=L.bridgeEnd,mid=(start+end)/2;
 function point(d,side,y){const p=sample(d);return [p.x-p.dz*side,(p.y||0)+y,p.z+p.dx*side]}
 function cableY(d){const q=Math.abs(d-mid);return q<=60?4+16*(q/60)**2:Math.max(2,20-(q-60)*.20)}
 for(const d of [mid-60,mid+60]){
  for(const side of [-1,1]){
   const x=side*9.6;beam(b,point(d,x,-2),point(d,x,20),.73,steel);
   for(let y=0;y<18;y+=3.5){beam(b,point(d-0.42,x,y),point(d+.42,x,y+3.5),.23,light);beam(b,point(d+.42,x,y),point(d-.42,x,y+3.5),.22,light)}
  }
  for(const y of [6.2,12,18.7]){beam(b,point(d,-9.6,y),point(d,9.6,y),.55,steel);beam(b,point(d,-9.6,y),point(d,9.6,y+2.7),.26,light)}
 }
 for(const side of [-1,1])for(let d=start+9;d<end-9;d+=5){
  let next=Math.min(end-9,d+5),x=side*9.3,y=cableY(d),yy=cableY(next);
  beam(b,point(d,x,y),point(next,x,yy),.23,steel);
  beam(b,point(d,x,.10),point(d,x,y),.10,light);
  beam(b,point(d,x,-.3),point(next,x,-.3),.22,steel);
  beam(b,point(d,x,-2.65),point(next,x,-2.65),.28,steel);
  beam(b,point(d,x,-2.65),point(next,x,-.3),.19,light);
  beam(b,point(d,side*8.35,.94),point(next,side*8.35,.94),.12,light);
  beam(b,point(d,side*8.35,.03),point(d,side*8.35,1),.12,light);
 }
 add(scene,b);
 for(let d of [L.bridgeStart-105,L.bridgeStart-70,L.bridgeStart-35,L.bridgeEnd+35,L.bridgeEnd+70,L.bridgeEnd+105]){let base=sample(d),g=at(sample,d),h=base.y||0;if(h>.2){for(let side of [-1,1])box(g,1.3,h,1.2,0x9ca5a2,side*5.5,-h/2,0);box(g,14.5,.35,1.5,0xadb5b0,0,-.20,0);add(scene,g)}}
 // Water around the central crossing and the seafront.
 let water=at(sample,L.bridgeCenter,-(sample(L.bridgeCenter).y||0));box(water,720,.075,300,0x4387a9,0,-.09,0);add(scene,water);
 // Beira-Mar promenade, continuous seawall, bicycle path and buildings inland.
 roadRibbon(-3500,L.bridgeStart-125,260,0x489ab8,-.08,155,false);
 roadRibbon(-3500,L.bridgeStart-125,4.4,0xd8d2c3,.018,22,false);
 roadRibbon(-3500,L.bridgeStart-125,2.8,0xc66b54,.022,25.0,false);
 roadRibbon(-3500,L.bridgeStart-125,.20,0xe9e1d7,.035,26.4,false);
 for(let d=-3450;d<L.bridgeStart-120;d+=105){let g=at(sample,d);if(safe(g,24,0,4))palms(g,24,0);if(safe(g,24,-14,4))palms(g,24,-14);for(let n=0;n<(d<0?2:0);n++){let x=-(24+n*20),z=n?-11:0;if(safe(g,x,z,17+n*2))tower(g,x,z,12+((Math.abs(d)*7+n*9)%17),9+n*3,10,0xd9d4cb)}add(scene,g)}
 // Via Expressa / main northbound interchange: wide concrete overpass and guide signs.
 const via=MARKS.find(m=>m.kind==='via').distance;let v=at(sample,via+125);
 box(v,45,.65,8,0x919a99,0,5.6,0);for(let x of [-13,8.1,21])box(v,1.3,5.2,1.3,0xb1b1ac,x,2.6,0)
 for(let s of [-1,1])box(v,.18,.9,8,0xddddce,s*20,6.15,0);
 sign(v,scene,'BR-282 • VIA EXPRESSA','São José  |  BR-101 NORTE  ↑',12,3,0,7.2,-2);add(scene,v);
 // PRF building facade: a landmark, without gameplay surveillance or operational detail.
 let prf=at(sample,L.prf);{let p=sample(L.prf);prf.position.x-=p.dz*16;prf.position.z+=p.dx*16}box(prf,12,4.0,7,0xe6e6dc,15,2.0,-1);box(prf,12.6,.45,7.5,0x234d83,15,4.14,-1);box(prf,12.1,.43,7.1,0xf2c32e,15,3.37,-1);
 box(prf,.08,1.8,5.1,0x628d9d,8.95,2.1,-1);box(prf,9,.5,6,0x234d83,11,4.0,-7);box(prf,.3,3.7,.3,0x64777f,7,1.85,-9);sign(prf,scene,'PRF','POLÍCIA RODOVIÁRIA FEDERAL',8.4,2.2,12,5.1,-1,'#174c83');add(scene,prf);
 // Governador Celso Ramos: direction sign, entrance lane and junction (sign location approximate).
 let gov=at(sample,L.gov);for(let s of [-1,1])box(gov,.35,5.8,.35,0xb9bdb9,s*8,2.9,0);beam(gov,[-8,5.6,0],[8,5.6,0],.27,0xbfc7c2);
 sign(gov,scene,'GOV. CELSO RAMOS','SC-410   →   Praias',11,2.8,0,6.15,0);box(gov,24,.06,5,0x696c6d,18,.04,-5);add(scene,gov);
 // Tijucas, river crossing and concrete parapets.
 let river=at(sample,L.tijucas);box(river,280,.065,25,0x588e9d,0,-.075,0);for(let s of [-1,1]){box(river,.24,.9,32,0xb8b7a7,s*7.1,.45,0);for(let z=-15;z<=15;z+=5)box(river,.45,.9,.36,0xd5d4c5,s*7.1,.45,z)}sign(river,scene,'RIO TIJUCAS','BR-101  •  Tijucas',7,1.8,10,3.9,-12);add(scene,river);
 let ped=at(sample,L.pedagio);box(ped,22,.6,6,0x477e9f,0,5.5,0);for(let x of [-10,10]){box(ped,.35,5,.35,0xd4d8d6,x,2.5,-1);box(ped,1.5,2.1,2.4,0xd9dbd3,x,1.05,1.6);box(ped,1.52,.9,2.45,0x73a2b6,x,1.85,1.6)}sign(ped,scene,'PORTO BELO','Praça de pedágio • BR-101',11,2.8,0,6.5,0);add(scene,ped);
 // Balneário Camboriú: skyline and seafront buildings, promenade and distant Ferris wheel.
 roadRibbon(L.bc,L.wheel-20,300,0x3e99bb,-.08,180,false);
 roadRibbon(L.bc,L.wheel-20,12,0xe8d9b4,.012,24,false);
 for(let d=L.bc;d<L.wheel-25;d+=36){let g=at(sample,d);if(safe(g,24,0,4))palms(g,24,0);for(let k=0;k<0;k++){let x=-(18+k*15),z=k*8;if(safe(g,x,z,17+k))tower(g,x,z,20+((Math.floor(d/8)+k*19)%37),7+k*2,9,k%2?0xc2d5dc:0xe1e6e5)}add(scene,g)}
 let wheel=at(sample,L.wheel-50);let ring=piece(wheel,new T.TorusGeometry(16,.38,6,40),0xe7e8e5,32,17,0);ring.rotateY(Math.PI/2);for(let i=0;i<18;i++){let a=i*Math.PI*2/18;let y=17+16*Math.cos(a),z=16*Math.sin(a);beam(wheel,[32,17,0],[32,y,z],.12,0xe4e5e2);box(wheel,1.4,1.1,1.6,0xf1f0e5,32,y,z)}beam(wheel,[32,17,0],[32,0,-8],.60,0xc2c6c6);beam(wheel,[32,17,0],[32,0,8],.60,0xc2c6c6);add(scene,wheel)
}
