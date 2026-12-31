import * as T from 'three';
import {importedGeometry} from './mesh-catalog.js?v=malhas3';
import {flatten,material,rider,outlineMaterial,visorMaterial,variants} from './fabrica.js?v=malhas3';
// Fictional convenience stations placed along the represented route, not real businesses.
export const STOPS=[{id:'floripa',name:'Posto do Rolê — Beira-Mar',d:650},{id:'saojose',name:'Posto do Rolê — São José',d:5400},{id:'biguacu',name:'Posto do Rolê — Biguaçu',d:8700},{id:'governador',name:'Posto do Rolê — Governador',d:13550},{id:'porto',name:'Posto do Rolê — Porto Belo',d:22000}];
function box(g,w,h,d,color,x,y,z){let o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color}));o.position.set(x,y,z);g.add(o);return o}
function sign(g,scene,text,x,y,z,w,h){let cv=document.createElement('canvas');cv.width=768;cv.height=192;let c=cv.getContext('2d');c.fillStyle='#245c76';c.fillRect(0,0,768,192);c.fillStyle='#fff';c.font='bold 77px system-ui';c.textAlign='center';c.fillText(text,384,122,740);let sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(cv),depthTest:true}));g.updateMatrixWorld(true);sp.position.copy(g.localToWorld(new T.Vector3(x,y,z)));sp.scale.set(w,h,1);scene.add(sp)}
export function installStops(scene,sample,stations=STOPS,withPending=false){for(let stop of stations){let p=sample(stop.d),g=new T.Group();g.position.set(p.x,p.y||0,p.z);g.rotation.y=p.angle;
  // All on the landward side of road; parking pad, roof canopy, pumps and storefront.
  box(g,27,.12,25,0xaca9a1,-22,.05,0);box(g,8,.09,6,0xaca9a1,-9,.03,0);
  box(g,17,.5,11,0x275b73,-18,4.2,0);box(g,17.25,.15,11.25,0xf2af39,-18,4.5,0);
  for(let x of [-24,-12])for(let z of [-4.5,4.5])box(g,.32,4,.32,0xf4f0db,x,2,z);
  for(let z of [-3,2.7]){box(g,1.1,1.7,1.8,0xeae8de,-18,.85,z);box(g,1.15,.50,1.9,0x2b5c74,-18,1.2,z);box(g,.035,.35,.55,0x23333c,-17.43,1.32,z);box(g,.1,.9,.1,0x232b30,-17.3,.58,z+.72)}
  box(g,8,3.4,17,0xe9e0cc,-31,1.7,0);box(g,8.3,.35,17.3,0x2c6076,-31,3.5,0);box(g,.12,2.2,13,0x6f9bae,-26.95,1.35,0);for(let z of [-5,-1,3,6])box(g,.15,2.3,.12,0xdbe2da,-26.85,1.35,z);
  box(g,.18,2.1,1.7,0x294653,-26.82,1.05,0);
  for(let z of [-8,-4,0,4,8])box(g,4,.024,.07,0xf6f0db,-22,.135,z);
  sign(g,scene,'POSTO DO ROLÊ',-18,4.8,-4,9,2.1);sign(g,scene,'CONVENIÊNCIA',-29,3.95,0,7,1.7);
  if(withPending&&stop.id==='floripa'){
  // Imported fixed-pose people, separate from the riding rig. Their pose and clothing are original.
  for(const [id,x,z,angle] of [['spectator-dress',-27.7,2.9,Math.PI*.5],['spectator-sport',-26.2,5.2,Math.PI*.25]]){
   const body=new T.Mesh(importedGeometry(id,null,1),material);body.position.set(x,.15,z);body.rotation.y=angle;g.add(body);
   // Detach into independently culled world-space mesh before merging the station.
   g.updateMatrixWorld(true);body.geometry.applyMatrix4(body.matrixWorld);g.remove(body);body.position.set(0,0,0);body.rotation.set(0,0,0);scene.add(body);
  }
 }
 g.updateMatrixWorld(true);let geo=flatten(g,null,()=>true,false);scene.add(new T.Mesh(geo,material));g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})
 }}
export function stopPoints(stop,sample){let p=sample(stop.d);const world=(x,z)=>new T.Vector3(p.x+Math.cos(p.angle)*x+Math.sin(p.angle)*z,(p.y||0)+.14,p.z-Math.sin(p.angle)*x+Math.cos(p.angle)*z);return {p,park:world(-14,0),pump:world(-17,2.7),shop:world(-26,0),beside:world(-13,1.2)}}
export function standing(id,opts={}){let g=new T.Group(),v=variants[id]||variants.titan;
 const c=hex=>parseInt(hex,16);
 function ball(x,y,z,rx,ry,rz,hex,parent=g){let a=new T.Mesh(new T.SphereGeometry(1,10,7),new T.MeshToonMaterial({color:c(hex)}));a.position.set(x,y,z);a.scale.set(rx,ry,rz);parent.add(a);return a}
 function leg(x,side){let p=new T.Group();p.position.set(x,.80,0);g.add(p);ball(0,-.29,0,.105,.33,.105,v[3],p);ball(0,-.67,-.06,.11,.08,.16,'333a42',p);return p}
 ball(0,1.08,0,.23,.31,.15,v[2]);for(let side of [-1,1]){ball(side*.26,1.06,0,.085,.25,.09,v[2]);ball(side*.27,.81,0,.07,.075,.07,v[1]);}
 ball(0,1.43,0,.073,.115,.073,v[1]);const legs=[leg(-.12,-1),leg(.12,1)];let h=rider(id,false,{...opts,passenger:false,standing:true});let head=new T.Mesh(h.head,material);head.position.set(0,0,0);g.add(head);let outline=new T.Mesh(h.head,outlineMaterial);outline.position.copy(head.position);g.add(outline);if(h.visor){let visor=new T.Mesh(h.visor,visorMaterial);visor.position.copy(head.position);g.add(visor)}return {g,legs}
}
// The local face points along -Z. Aim it at an actual point on the road.
export function spectatorFacing(p,road){return Math.atan2(p.x-road.x,p.z-road.z)}
// Spectators with cartoon silhouettes and natural gestures, built once per color.
export function spectatorGeometry(i){
 const g=new T.Group(),skin=[0xe8b58f,0xb7815b,0x9c6748,0xe9c7a1][i%4],shirt=[0x267bd7,0xd64836,0x5cb9c8,0xa1b95b,0xeaa43b][i%5],hair=[0x343638,0x6e4c37,0xaaa9a7,0x4b332e][i%4];
 function ell(x,y,z,rx,ry,rz,c){let o=new T.Mesh(new T.SphereGeometry(1,9,6),new T.MeshLambertMaterial({color:c}));o.scale.set(rx,ry,rz);o.position.set(x,y,z);g.add(o)}
 function arm(a,b,c,r=.075){let v=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(v);let m=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),7),new T.MeshLambertMaterial({color:c}));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());m.position.copy(v.add(q).multiplyScalar(.5));g.add(m)}
 ell(0,1.07,0,.23,.34,.15,shirt);ell(0,1.59,0,.29,.30,.265,skin);ell(0,1.70,.025,.295,.24,.27,hair);
 for(let s of [-1,1]){ell(s*.285,1.59,0,.037,.065,.048,skin);ell(s*.10,.48,0,.09,.36,.095,0x315a86);ell(s*.10,.11,-.05,.105,.08,.15,0xeeeae1);if(i===2&&s===1){arm([.20,1.29,0],[.33,1.43,-.10],shirt);arm([.33,1.43,-.10],[.32,1.78,-.15],shirt,.066);ell(.32,1.82,-.15,.065,.09,.043,skin)}
 else if(i===0||i===4){arm([s*.20,1.27,0],[s*.23,1.12,-.12],shirt);arm([s*.23,1.12,-.12],[s*.07,1.40,-.33],shirt,.065);ell(s*.07,1.40,-.33,.056,.067,.052,skin)}
 else{ell(s*.25,1.04,.02,.079,.24,.08,shirt);ell(s*.25,.82,.02,.071,.075,.066,skin)}ell(s*.089,1.60,-.247,.026,.034,.013,0x252b30)}
 if(i===0||i===4)box(g,.18,.10,.027,0x222b34,0,1.43,-.35);
 let geo=flatten(g,null,()=>true,false);g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});return geo
}
