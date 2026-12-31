// Shared road/tyre datum. Wheels are built around their actual measured axles.
// Local forward is -Z; the road plane is y + grade*z = 0.
export const ROAD_SURFACE_Y=.037;
const CONTACT_EPS=.002;
export function roadStations(start,end,origin,step){
 const stations=[start];
 for(let k=Math.floor((start-origin)/step)+1;origin+k*step<end-1e-6;k++){
  const d=origin+k*step;if(d>start+1e-6)stations.push(d);
 }
 stations.push(end);return stations;
}
export function groundedPose(wheels,grade=0,stunt=0,bank=0,out={}){
 grade=Number.isFinite(grade)?grade:0;
 const pitch=Math.atan(grade)+stunt,c=Math.cos(pitch),s=Math.sin(pitch);
 const up=c+grade*s,uz=-s+grade*c,ux=up*Math.sin(bank),uy=up*Math.cos(bank);
 const radial=Math.hypot(uy,uz),axial=Math.abs(ux);
 let lowest=Infinity;
 for(const w of wheels||[]){
  const r=w.radius*radial,h=w.half*axial;
  // Support of the rounded tyre cross-section, or flat distant cylinder.
  const ext=w.flat?r+h:Math.max(r,.99*r+.44*h,.965*r+.74*h,.91*r+.96*h,.84*r+h);
  lowest=Math.min(lowest,w.x*ux+w.y*uy+w.z*uz-ext);
 }
 out.pitch=pitch;out.bank=bank;out.lift=ROAD_SURFACE_Y+CONTACT_EPS-(Number.isFinite(lowest)?lowest:0);
 return out;
}
export function headAnchor(head){
 if(!head.boundingBox)head.computeBoundingBox();
 const b=head.boundingBox;return [(b.min.x+b.max.x)/2,b.max.y+.27,(b.min.z+b.max.z)/2];
}
