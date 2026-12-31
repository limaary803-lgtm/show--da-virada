// One smoothed path shared by the road ribbon, riders, camera and scenery.
// Distances still reference the original route so the landmarks stay put.
export function createMotion(route,span,period){
 const prefix=[0];for(let i=1;i<route.length;i++)prefix.push(prefix[i-1]+Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]));
 const len=prefix.at(-1),step=4,max=len+span;
 function raw(d){let lo=0,hi=prefix.length-1;if(d>=len)lo=hi-1;else if(d>=0)while(hi-lo>1){let m=(lo+hi)>>1;if(prefix[m]<=d)lo=m;else hi=m}let a=route[lo],b=route[lo+1],t=(d-prefix[lo])/(prefix[lo+1]-prefix[lo]||1);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
 function smooth(d){const offsets=[-20,-10,0,10,20],weights=[1,4,6,4,1];let x=0,z=0;for(let i=0;i<5;i++){let p=raw(d+offsets[i]);x+=p[0]*weights[i]/16;z+=p[1]*weights[i]/16}return [x,z]}
 const points=[];for(let d=0;d<=len+step;d+=step)points.push(smooth(d));
 function xy(d){if(d<0||d>=points.length*step-step)return smooth(d);let i=Math.floor(d/step),f=d/step-i,a=points[i],b=points[i+1];return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]}
 function direction(d){let a=xy(d-6),b=xy(d+6),dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;return [dx/l,dz/l]}
 function turn(d){let a=direction(d-10),b=direction(d+10);return Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1])}
 function bank(d){let v=turn(d);return Math.max(-.34,Math.min(.34,-v*.56))}
 function sample(d,lane=1.5,out={}){let [x,z]=xy(d),[dx,dz]=direction(d),offset=(lane-1.5)*2.6;out.x=x-dz*offset;out.z=z+dx*offset;out.dx=dx;out.dz=dz;out.angle=Math.atan2(-dx,-dz);return out}
 // Weighted clock: all viewers still share the same 30-minute timeline,
 // but sharper bends take longer than equivalent stretches of straight road.
 const clock=[0],ds=[0];for(let d=0;d<max;d+=step){let next=Math.min(max,d+step),v=Math.abs(turn((d+next)/2)),weight=1+1.9*Math.min(1,v/.65);ds.push(next);clock.push(clock.at(-1)+(next-d)*weight)}
 const total=clock.at(-1);
 function interpolate(value,A,B){if(value<=0)return 0;if(value>=A.at(-1))return B.at(-1);let lo=0,hi=A.length-1;while(hi-lo>1){let m=(lo+hi)>>1;if(A[m]<=value)lo=m;else hi=m}return B[lo]+(B[hi]-B[lo])*(value-A[lo])/(A[hi]-A[lo])}
 const toTime=d=>interpolate(d,ds,clock)/total*period;
 const toDistance=t=>interpolate(Math.max(0,Math.min(period,t))/period*total,clock,ds);
 // Spatial index of all smoothed route segments, including the motorway's opposite carriageway.
 const grid=new Map(),cell=48;
 function addSegment(a,b,d,offset=0){for(let x=Math.floor(Math.min(a[0],b[0])/cell);x<=Math.floor(Math.max(a[0],b[0])/cell);x++)for(let z=Math.floor(Math.min(a[1],b[1])/cell);z<=Math.floor(Math.max(a[1],b[1])/cell);z++){let k=x+','+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push([a,b,d,offset])}}
 for(let d=-span-300;d<len;d+=step)addSegment(xy(d),xy(d+step),d);
 function addCarriageway(from,to,offset){let last=null;for(let d=from;d<=to+step;d+=step){let p=sample(d,1.5+offset/2.6),q=[p.x,p.z];if(last)addSegment(last,q,d-step,offset);last=q}}
 function clear(x,z,r){for(let a=Math.floor((x-r)/cell);a<=Math.floor((x+r)/cell);a++)for(let b=Math.floor((z-r)/cell);b<=Math.floor((z+r)/cell);b++)for(let [p,q] of grid.get(a+','+b)||[]){let dx=q[0]-p[0],dz=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz||1)));if((x-p[0]-t*dx)**2+(z-p[1]-t*dz)**2<r*r)return false}return true}
 function nearestRoad(x,z,max=42){
  let best=max*max,result=null;
  for(let a=Math.floor((x-max)/cell);a<=Math.floor((x+max)/cell);a++)for(let b=Math.floor((z-max)/cell);b<=Math.floor((z+max)/cell);b++)for(const [p,q,d,offset] of grid.get(a+','+b)||[]){
   const dx=q[0]-p[0],dz=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz||1))),dist=(p[0]+dx*t-x)**2+(p[1]+dz*t-z)**2;
   if(dist<best){best=dist;result={distance:Math.sqrt(dist),d:d+t*step,offset}}
  }
  return result
 }
 return {len,sample,turn,bank,toTime,toDistance,addCarriageway,clear,nearestRoad};
}
