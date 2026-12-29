// Shared road surface and convoy coordinates. All distance tiers use the same
// cross section; no LOD can move a motorcycle onto a sidewalk.
export const ROAD_WIDTH=13.3,LANES=8,SPACING=2.65;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function createFormation(sample,bank,hash,span,len){
 const start=-span-300,end=len+span+300,segments=Math.ceil((end-start)/5),step=(end-start)/segments,sections=new Map();
 function section(k){let o=sections.get(k);if(o)return o;const d=start+k*step,p=sample(d),a=sample(d-2.5),b=sample(d+2.5),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;o={x:p.x,z:p.z,y:p.y,dx:dx/l,dz:dz/l};sections.set(k,o);return o}
 function road(d,side=0,out={}){
  const k=Math.floor((d-start)/step),t=(d-start)/step-k,a=section(k),b=section(k+1);
  out.x=(a.x-a.dz*side)*(1-t)+(b.x-b.dz*side)*t;out.z=(a.z+a.dx*side)*(1-t)+(b.z+b.dx*side)*t;out.y=a.y*(1-t)+b.y*t;
  const dx=a.dx*(1-t)+b.dx*t,dz=a.dz*(1-t)+b.dz*t,l=Math.hypot(dx,dz)||1;out.dx=dx/l;out.dz=dz/l;out.angle=Math.atan2(-out.dx,-out.dz);return out
 }
 // Offset is deterministic per slot, not military rows. Small, independent
 // longitudinal and transverse variation, leaving space for tires/lean.
 function slot(i,head,guest=-1,pace={offset:0,side:0},out={},advance=0){
  const row=Math.floor(i/LANES),lane=i%LANES,rand=(key)=>(hash(key)%1000)/1000-.5;
  const drift=.32*rand('lane'+i)+.20*Math.sin(row*.47+lane*1.7)+.075*Math.sin(head*.023+i*.57);
  const offset=.65*Math.sin(row*.125+lane*2.399)+.20*rand('gap'+i)+.10*Math.sin(head*.018+i*.91);
  const leader=i<4,guestLeader=guest>=0&&guest<4;
  const diff=row-Math.floor(guest/LANES);
  // A distinct four-bike lead group, two motorcycle lengths ahead of the convoy.
  // A leader who reduces opens the same temporary zipper gap among the other three.
  const gap=i===guest||guest<0?0:leader?(guestLeader?(pace.clearance||0)*4.35:0):guestLeader?0:(pace.clearance||0)*4.35*(diff<=0?1:-1)*Math.max(0,1-Math.abs(diff)/24);
  const lead=leader?5.60:0;
  const d=head-row*SPACING+lead+(leader?offset*.24:offset)+(i===guest?pace.offset:gap)+advance;
  const curve=bank(d),natural=leader?(lane-1.5)*1.75+drift*.30:(lane-(LANES-1)/2)*1.24+drift;
  const maxSide=4.98-Math.min(.45,Math.abs(curve)*1.10);
  let side=natural;if(i===guest)side=natural+(-5.72-natural)*pace.side;
  side=clamp(side,i===guest?-5.72:-maxSide,maxSide);road(d,side,out);out.distance=d;out.side=side;out.bank=curve;out.angle+=.009*Math.sin(head*.045+i*.83);return out
 }
 return {road,slot,step,start,end};
}
