// Existing parallel carriageway shared by road rendering and scenery traffic.
// Two lanes in each direction; bridge and its immediate approaches stay clear.
export const OPPOSITE_CENTER=16.0,OPPOSITE_WIDTH=8.2,OPPOSITE_LANES=[14.05,17.95],WAIT_SIDE=-10.65;
export function trafficSections(landmarks,len,span){
 return [{start:-span-230,end:landmarks.bridgeStart-155},{start:landmarks.bridgeEnd+155,end:len-45}].filter(s=>s.end>s.start+70);
}
export function parallelPoint(sample,d,side=0,out={}){
 const p=sample(d),a=sample(d-2.5),b=sample(d+2.5),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;
 out.x=p.x-dz/l*side;out.z=p.z+dx/l*side;out.y=p.y||0;out.dx=dx/l;out.dz=dz/l;
 out.angle=Math.atan2(-dx,-dz);return out
}
const mod=(n,m)=>((n%m)+m)%m;
const rng=n=>{n=Math.imul(n^n>>>16,0x45d9f3b);n=Math.imul(n^n>>>16,0x45d9f3b);return (n^n>>>16)>>>0};
const types=['hatch','sedan','suv','pickup','hatch','sedan','truck','bus','sedan','pickup','trailer','coach','hatch','suv'];
export const VEHICLES=['hatch','sedan','suv','pickup','truck','trailer','bus','coach'];
export function opposingVehicles(sections,at,time,radius){
 const result=[];
 for(let k=0;k<sections.length;k++){const s=sections[k],lo=Math.max(s.start+12,at-radius),hi=Math.min(s.end-12,at+radius);if(hi<lo)continue;
  for(let lane=0;lane<2;lane++){
   const length=s.end-s.start,count=Math.max(1,Math.floor(length/(lane?31:25))),gap=length/count,speed=lane?13.6:10.2,anchor=(lane?.72:.14)*gap-mod(time,length/speed)*speed;
   const start=Math.ceil((lo-s.start-anchor)/gap),end=Math.floor((hi-s.start-anchor)/gap);
   for(let j=start;j<=end;j++){let id=mod(j,count),seed=rng(id+k*8191+lane*617);const d=s.start+anchor+j*gap,type=types[seed%types.length];if(k===1&&d<s.start+430&&(type==='bus'||type==='coach'))continue;result.push({type,id:k+':'+lane+':'+id,d:s.start+anchor+j*gap,side:OPPOSITE_LANES[lane],reverse:true,travel:mod(time,100000)*speed,seed})}
  }
 }return result
}
// Decorative stationary vehicles on the outside shoulder. None occupies the
// motorcycle corridor. They move into their lane only after the last bike
// passes, never catch the tail, and never affect participant control.
export function waitingVehicles(sections,at,head,span,toTime,radius,forbidden=[]){
 const result=[],tail=head-span;
 for(let k=0;k<sections.length;k++){
  const s=sections[k],seen=new Set();
  const consider=(lo,hi)=>{
   for(let n=Math.ceil(Math.max(s.start+20,lo)/82);n<=Math.floor(Math.min(s.end-20,hi)/82);n++){
    if(seen.has(n))continue;seen.add(n);const seed=rng(n+k*7289),start=n*82+(seed%21)-10;
    if(start<s.start+28||start>s.end-28||forbidden.some(x=>Math.abs(x-start)<62)||k===1&&start<s.start+430)continue;
    // Monotonic mapping leaves at least 21 m between released vehicles,
    // even when the convoy slows down. Every one stays behind the tail.
    const travel=Math.max(0,(tail-start-30)*.65),d=start+travel,side=WAIT_SIDE+(-3.25-WAIT_SIDE)*Math.min(1,travel/42);
    if(d>s.end-21||Math.abs(d-at)>radius+8)continue;
    result.push({type:types[seed%types.length],id:'wait:'+k+':'+n,d,side,reverse:false,travel,seed})
   }
  };
  consider(at-radius-15,at+radius+15);
  consider((at-radius-15-.65*(tail-30))/.35,(at+radius+15-.65*(tail-30))/.35);
 }return result
}
