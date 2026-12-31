import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadNpr,nprExtras,serverNprLook,originalAssembly} from './src/npr-original.js';
import {compatibleLook} from './src/v42-compat.js';
import {bikeLOD,detailBike,rider} from './src/fabrica.js';
import {loadImported,isImported} from './src/mesh-catalog.js?v=malhas3';
if(!globalThis.ProgressEvent)globalThis.ProgressEvent=class{constructor(t,o){Object.assign(this,o)}};
await Promise.all(['uvex','integral3d','mxhelmet'].map(loadImported));
for(const [id,m] of Object.entries(nprExtras)){
 await loadNpr(m.pilot);
 let root;
 if(isImported(id)){await loadImported(id);root=new T.Group();}
 else {const b=fs.readFileSync('dist/assets/'+id+'.glb');const g=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');root=g.scene;root.position.y-=new T.Box3().setFromObject(root).min.y;root.updateMatrixWorld(true)}
 for(const passenger of ['none','female']){
  const opts={model:id,gender:'male',helmet:'sl2',color:'286cdf',passenger,passenger_helmet:'norisk',appearance:{bike_color:'default',top:'jacket',bottom:'jeans'}};
  assert.equal(compatibleLook(serverNprLook(opts)).model,id);
  const a=detailBike(root,id,opts);assert.equal(a.wheels.length,2,id);
  const pilot=rider(id,false,opts);assert(pilot.body.attributes.position.count>0);assert(pilot.head.attributes.position.count>0);
  let l=bikeLOD(root,id,{...opts,far:true});l.computeBoundingBox();assert(Number.isFinite(l.boundingBox.min.y));assert(l.attributes.position.count>100);l.dispose();
 }
 console.log('OK',id,m.name);
}
console.log('PASS',Object.keys(nprExtras).length,'additional NPR-style motorcycles');
