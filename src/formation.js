import {LEADER_GAP} from './convoy-movement.js';
import {SCATTER} from './formation-layout.js';
// Shared road surface and convoy coordinates. All distance tiers use the same
// cross section; no LOD can move a motorcycle onto a sidewalk.
export const ROAD_WIDTH=16.4,LANES=8,SPACING=2.65;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function createFormation(sample,bank,hash,span,len,{chaotic=false}={}){
 const start=-span-300-LEADER_GAP,end=len+span+300,segments=Math.ceil((end-start)/5),step=(end-start)/segments,sections=new Map();
 function section(k){let o=sections.get(k);if(o)return o;const d=start+k*step,p=sample(d),a=sample(d-2.5),b=sample(d+2.5),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;o={x:p.x,z:p.z,y:p.y,dx:dx/l,dz:dz/l};sections.set(k,o);return o}
 function road(d,side=0,out={}){
  const k=Math.floor((d-start)/step),t=(d-start)/step-k,a=section(k),b=section(k+1);
  out.x=(a.x-a.dz*side)*(1-t)+(b.x-b.dz*side)*t;out.z=(a.z+a.dx*side)*(1-t)+(b.z+b.dx*side)*t;out.y=a.y*(1-t)+b.y*t;out.grade=(b.y-a.y)/step;
  const dx=a.dx*(1-t)+b.dx*t,dz=a.dz*(1-t)+b.dz*t,l=Math.hypot(dx,dz)||1;out.dx=dx/l;out.dz=dz/l;out.angle=Math.atan2(-out.dx,-out.dz);return out
 }
 // Scatter actual individual locations, not fixed lanes. A deterministic
 // blue-noise layout keeps the same reserved spawn IDs on every device.
 const layout=[];
 function coord(i){
  if(!layout.length){
   const bytes=Uint8Array.from(atob(SCATTER),c=>c.charCodeAt(0)),view=new DataView(bytes.buffer);
   for(let n=0;n<bytes.length/4;n++)layout.push({behind:Math.floor(n/LANES)*SPACING+view.getInt16(n*4,true)/1000+(n>=4?LEADER_GAP:0),side:view.getInt16(n*4+2,true)/1000})
  }
  return layout[i]
 }
 // Keep each rider inside a fixed longitudinal reservation. Even simultaneous
 // braking never needs the rest of the crowd to move out of the way.
 const retreats=new Map();
 function retreatLimit(i,lateral=.96){
  const key=i+':'+lateral;if(retreats.has(key))return retreats.get(key);
  const p=coord(i);let limit=1.35;
  for(let j=Math.max(0,i-48);j<Math.min(layout.length,i+49);j++){
   if(j===i)continue;const q=coord(j),db=q.behind-p.behind,dx=Math.abs(q.side-p.side);
   if(db<=0||dx>=lateral)continue;
   limit=Math.min(limit,db-2.1*Math.sqrt(1-(dx/lateral)**2)-.075);
  }
  limit=Math.max(0,limit);retreats.set(key,limit);return limit;
 }
 function slot(i,head,guest=-1,pace={offset:0,side:0},out={},advance=0){
  const p=coord(i),d=head-p.behind+(i===guest?clamp(pace.offset||0,-retreatLimit(i),0):0),side=p.side;
  road(d,side,out);out.distance=d;out.side=side;out.bank=bank(d);return out
 }
 return {road,slot,coord,retreatLimit,step,start,end};
}
