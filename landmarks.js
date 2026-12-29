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
 let b=at(sample,L.bridgeCenter),steel=0x858d8c,light=0xc0c5c0,deck=0x555e60;
 // Hercílio Luz: two steel portals, lattice towers and suspended central span; artistic scale.
 box(b,15,.45,285,deck,0,-.40,0);
 for(let z of [-60,60]){
  for(let side of [-1,1]){
   let x=side*7.9;box(b,.73,20,.72,steel,x,9.9,z);
   for(let y=0;y<18;y+=3.5){beam(b,[x-.36,y,z-.36],[x+.36,y+3.5,z+.36],.23,light);beam(b,[x+.36,y,z-.36],[x-.36,y+3.5,z+.36],.22,light)}
   box(b,2.3,.9,2.3,0x858a82,x,-.8,z);box(b,1.2,1.2,1.2,steel,x,20.0,z)
  }
  for(let y of [5.0,11.5,18.7]){beam(b,[-7.9,y,z],[7.9,y,z],.62,steel);beam(b,[-7.9,y,z],[7.9,y+3.7,z],.30,light);beam(b,[7.9,y,z],[-7.9,y+3.7,z],.30,light)}
 }
 function cableY(z){let q=Math.abs(z);return q<=60?3+17*(q/60)**2:20-(q-60)*.20}
 for(let s of [-1,1]){
  for(let z=-140;z<140;z+=5){let y1=cableY(z),y2=cableY(z+5);beam(b,[s*7.65,y1,z],[s*7.65,y2,z+5],.25,steel);if(y1>1)beam(b,[s*7.65,.12,z],[s*7.65,y1,z],.105,light);beam(b,[s*7.5,-.2,z],[s*7.5,-.2,z+5],.23,steel);beam(b,[s*7.5,-2.7,z],[s*7.5,-2.7,z+5],.30,steel);beam(b,[s*7.5,-2.7,z],[s*7.5,-.2,z+5],.20,steel)}
  for(let z=-140;z<=140;z+=5){box(b,.12,1.0,.12,light,s*7.1,.48,z);box(b,.14,.10,5,light,s*7.1,1.0,z)}
 }
 for(let z of [-132,-108,-85,85,108,132])for(let s of [-1,1])box(b,.8,13,.75,steel,s*6.7,-6.7,z);
 add(scene,b);
 for(let d of [L.bridgeStart-105,L.bridgeStart-70,L.bridgeStart-35,L.bridgeEnd+35,L.bridgeEnd+70,L.bridgeEnd+105]){let base=sample(d),g=at(sample,d),h=base.y||0;if(h>.2){for(let side of [-1,1])box(g,1.3,h,1.2,0x9ca5a2,side*5.5,-h/2,0);box(g,14.5,.35,1.5,0xadb5b0,0,-.20,0);add(scene,g)}}
 // Water around the central crossing and the seafront.
 let water=at(sample,L.bridgeCenter,-(sample(L.bridgeCenter).y||0));box(water,720,.075,300,0x4387a9,0,-.09,0);add(scene,water);
 // Beira-Mar promenade, continuous seawall, bicycle path and buildings inland.
 roadRibbon(-3500,L.bridgeStart-125,260,0x489ab8,-.08,145,false);
 roadRibbon(-3500,L.bridgeStart-125,4.4,0xd8d2c3,.018,10,false);
 roadRibbon(-3500,L.bridgeStart-125,2.8,0xc66b54,.022,12.8,false);
 roadRibbon(-3500,L.bridgeStart-125,.20,0xe9e1d7,.035,14.1,false);
 for(let d=-3450;d<L.bridgeStart-120;d+=105){let g=at(sample,d);if(safe(g,10,0,8))palms(g,10,0);if(safe(g,10,-14,8))palms(g,10,-14);for(let n=0;n<2;n++){let x=-(24+n*20),z=n?-11:0;if(safe(g,x,z,17+n*2))tower(g,x,z,12+((Math.abs(d)*7+n*9)%17),9+n*3,10,0xd9d4cb)}add(scene,g)}
 // Via Expressa / main northbound interchange: wide concrete overpass and guide signs.
 const via=MARKS.find(m=>m.kind==='via').distance;let v=at(sample,via+125);
 box(v,45,.65,8,0x919a99,0,5.6,0);for(let s of [-1,1]){box(v,1.4,5.2,1.4,0xb1b1ac,s*10,2.6,0);box(v,1.3,5.2,1.3,0xb1b1ac,s*18,2.6,0)}
 for(let s of [-1,1])box(v,.18,.9,8,0xddddce,s*20,6.15,0);
 sign(v,scene,'BR-282 • VIA EXPRESSA','São José  |  BR-101 NORTE  ↑',12,3,0,7.2,-2);add(scene,v);
 // PRF building facade: a landmark, without gameplay surveillance or operational detail.
 let prf=at(sample,L.prf);box(prf,12,4.0,7,0xe6e6dc,15,2.0,-1);box(prf,12.6,.45,7.5,0x234d83,15,4.14,-1);box(prf,12.1,.43,7.1,0xf2c32e,15,3.37,-1);
 box(prf,.08,1.8,5.1,0x628d9d,8.95,2.1,-1);box(prf,9,.5,6,0x234d83,11,4.0,-7);box(prf,.3,3.7,.3,0x64777f,7,1.85,-9);sign(prf,scene,'PRF','POLÍCIA RODOVIÁRIA FEDERAL',8.4,2.2,12,5.1,-1,'#174c83');add(scene,prf);
 // Governador Celso Ramos: direction sign, entrance lane and junction (sign location approximate).
 let gov=at(sample,L.gov);for(let s of [-1,1])box(gov,.35,5.8,.35,0xb9bdb9,s*8,2.9,0);beam(gov,[-8,5.6,0],[8,5.6,0],.27,0xbfc7c2);
 sign(gov,scene,'GOV. CELSO RAMOS','SC-410   →   Praias',11,2.8,0,6.15,0);box(gov,24,.06,5,0x696c6d,18,.04,-5);add(scene,gov);
 // Tijucas, river crossing and concrete parapets.
 let river=at(sample,L.tijucas);box(river,280,.065,25,0x588e9d,0,-.075,0);for(let s of [-1,1]){box(river,.24,.9,32,0xb8b7a7,s*7.1,.45,0);for(let z=-15;z<=15;z+=5)box(river,.45,.9,.36,0xd5d4c5,s*7.1,.45,z)}sign(river,scene,'RIO TIJUCAS','BR-101  •  Tijucas',7,1.8,10,3.9,-12);add(scene,river);
 let ped=at(sample,L.pedagio);box(ped,22,.6,6,0x477e9f,0,5.5,0);for(let x of [-10,-5,0,5,10]){box(ped,.35,5,.35,0xd4d8d6,x,2.5,-1);box(ped,1.5,2.1,2.4,0xd9dbd3,x,1.05,1.6);box(ped,1.52,.9,2.45,0x73a2b6,x,1.85,1.6)}sign(ped,scene,'PORTO BELO','Praça de pedágio • BR-101',11,2.8,0,6.5,0);add(scene,ped);
 // Balneário Camboriú: skyline and seafront buildings, promenade and distant Ferris wheel.
 roadRibbon(L.bc,L.wheel-20,300,0x3e99bb,-.08,155,false);
 roadRibbon(L.bc,L.wheel-20,20,0xe8d9b4,.012,17,false);
 for(let d=L.bc;d<L.wheel-25;d+=36){let g=at(sample,d);if(safe(g,11,0,8))palms(g,11,0);for(let k=0;k<3;k++){let x=-(18+k*15),z=k*8;if(safe(g,x,z,17+k))tower(g,x,z,20+((Math.floor(d/8)+k*19)%37),7+k*2,9,k%2?0xc2d5dc:0xe1e6e5)}add(scene,g)}
 let wheel=at(sample,L.wheel-50);let ring=piece(wheel,new T.TorusGeometry(16,.38,6,40),0xe7e8e5,32,17,0);ring.rotateY(Math.PI/2);for(let i=0;i<18;i++){let a=i*Math.PI*2/18;let y=17+16*Math.cos(a),z=16*Math.sin(a);beam(wheel,[32,17,0],[32,y,z],.12,0xe4e5e2);box(wheel,1.4,1.1,1.6,0xf1f0e5,32,y,z)}beam(wheel,[32,17,0],[32,0,-8],.60,0xc2c6c6);beam(wheel,[32,17,0],[32,0,8],.60,0xc2c6c6);add(scene,wheel)
}
