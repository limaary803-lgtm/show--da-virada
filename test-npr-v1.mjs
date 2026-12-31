import assert from 'node:assert/strict';
import * as T from 'three';
import {nprInfo,loadNpr,originalAssembly,serverNprLook,visualNprModel} from './src/npr-original.js';
import {bikeLOD,detailBike,rider} from './src/fabrica.js';
import {loadImported} from './src/mesh-catalog.js?v=malhas3';
import {groundedPose} from './src/bike-ground.js';
import {compatibleLook} from './src/v42-compat.js';
let total=0;await Promise.all(['uvex','integral3d','mxhelmet'].map(loadImported));
for(const [id,m] of Object.entries(nprInfo)){
 await loadNpr(id);const a=originalAssembly(id);assert.equal(a.body.attributes.position.count/3+a.parts.reduce((n,x)=>n+x.g.attributes.position.count/3,0),m.triangles);
 for(const w of a.parts){w.g.computeBoundingBox();assert(Math.abs(w.pivot.y+w.g.boundingBox.min.y)<.003,id+' wheel grounding');}
 const wire=serverNprLook({model:id,appearance:{}});assert.equal(wire.model,m.fallback);assert.equal(compatibleLook(wire).model,id);
 const look={gender:'male',helmet:'sl2',color:'286cdf',passenger:'female',passenger_helmet:'norisk',appearance:{bike_color:'ed4537',passenger_top:'team_flamengo'}};
 const solo={gender:'male',helmet:'sl2',color:'286cdf',passenger:'none',appearance:{bike_color:'ed4537',top:'jacket',bottom:'jeans'}};
 const withBags=originalAssembly(id,null,0,true);assert(withBags.body.attributes.position.count===a.body.attributes.position.count);withBags.body.dispose();withBags.parts.forEach(w=>w.g.dispose());
 const soloNear=detailBike(new T.Group(),id,solo);assert.equal(soloNear.wheels.length,2);
 const soloLOD=bikeLOD(null,id,{...solo,far:true});assert(soloLOD.attributes.position.count>100);soloLOD.dispose();
 const defaultLOD=bikeLOD(null,id,{});assert(defaultLOD.attributes.position.count>100);defaultLOD.dispose();
 const near=detailBike(new T.Group(),id,look);assert.equal(near.wheels.length,2);assert(Math.abs(groundedPose(near.wheelSupports).lift-.039)<.005);
 for(const opt of [{},{far:true},{horizon:true}]){const g=bikeLOD(null,id,{...look,...opt});g.computeBoundingBox();assert(Number.isFinite(g.boundingBox.min.y));assert(g.attributes.position.count>100);g.dispose();}
 const pilot=rider(id,false,look),back=rider(id,false,{...look,gender:'female',helmet:'norisk',passenger:true});pilot.head.computeBoundingBox();back.head.computeBoundingBox();assert(back.head.boundingBox.min.z-pilot.head.boundingBox.max.z>=.012,id+' heads');
 total+=m.triangles;console.log('OK',id,m.name);
}
console.log('PASS source models',Object.keys(nprInfo).length,'triangles',total);
