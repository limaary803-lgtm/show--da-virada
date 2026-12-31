import * as T from 'three';
import {flatten} from './fabrica.js';
import {VEHICLES,parallelPoint,opposingVehicles,waitingVehicles} from './traffic-layout.js';
export function createTraffic(scene,loader,sample,sections,span,motion,lowPower,forbidden=[]){
 const models=new Map(),mat=new T.MeshLambertMaterial({vertexColors:true});mat.userData.cinematicShared=true;
 const matrix=new T.Matrix4(),quat=new T.Quaternion(),spinning=new T.Quaternion(),axis=new T.Vector3(0,1,0),axle=new T.Vector3(1,0,0),one=new T.Vector3(1,1,1),pos=new T.Vector3(),center=new T.Vector3(),p={};
 const cap=lowPower?34:52;
 const cache=new Map();
 function inst(geo,n){const m=new T.InstancedMesh(geo,mat,n);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);return m}
 function isWheel(o){for(let x=o;x;x=x.parent)if(x.name?.startsWith('Wheel_'))return true;return false}
 const ready=Promise.all(VEHICLES.map(async id=>{
  try{
   const {scene:root}=await loader.loadAsync('./assets/traffic/'+id+'.glb');root.updateMatrixWorld(true);
   const geo=flatten(root,null,o=>!isWheel(o),false);const body=inst(geo,cap),wheelNodes=[];root.traverse(o=>{if(o.name.startsWith('Wheel_'))wheelNodes.push(o)});
   if(!wheelNodes.length)throw Error('Rodas ausentes');const centers=wheelNodes.map(n=>n.getWorldPosition(new T.Vector3()));
   const wgeo=flatten(wheelNodes[0],null,()=>true,false);wgeo.translate(-centers[0].x,-centers[0].y,-centers[0].z);wgeo.computeBoundingBox();const radius=centers[0].y||.32;
   const wheels=inst(wgeo,cap*centers.length),variants=[body];
   if(!lowPower&&['hatch','sedan','suv','pickup'].includes(id)){const tones={hatch:'d7d8d5',sedan:'365f87',suv:'393c41',pickup:'b9a287'};variants.push(inst(flatten(root,tones[id],o=>!isWheel(o),false),cap))}
   models.set(id,{body,variants,wheels,centers,radius,counts:variants.map(()=>0),wc:0});
   root.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose()}});
  }catch(e){console.warn('Trânsito GLB',id,e)}
 }));
 function update(at,head,seconds){
  const radius=lowPower?135:195;
  for(const m of models.values()){m.counts.fill(0);m.wc=0}
  const vehicles=[...opposingVehicles(sections,at,seconds,radius),...waitingVehicles(sections,at,head,span,motion.toTime,radius,forbidden)];
  for(const v of vehicles){const m=models.get(v.type);if(!m)continue;const variant=v.seed%m.variants.length,i=m.counts[variant]++;if(i>=cap){m.counts[variant]=cap;continue}
   parallelPoint(sample,v.d,v.side,p);const angle=p.angle+(v.reverse?Math.PI:0);quat.setFromAxisAngle(axis,angle);pos.set(p.x,p.y+.055,p.z);matrix.compose(pos,quat,one);m.variants[variant].setMatrixAt(i,matrix);
   for(const c of m.centers){center.copy(c).applyQuaternion(quat).add(pos);spinning.setFromAxisAngle(axle,-v.travel/m.radius).premultiply(quat);matrix.compose(center,spinning,one);m.wheels.setMatrixAt(m.wc++,matrix)}
  }
  for(const m of models.values()){for(let i=0;i<m.variants.length;i++){m.variants[i].count=m.counts[i];m.variants[i].instanceMatrix.needsUpdate=true}m.wheels.count=m.wc;m.wheels.instanceMatrix.needsUpdate=true}
 }
 return {ready,update,models}
}
