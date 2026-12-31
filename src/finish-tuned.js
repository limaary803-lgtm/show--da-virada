// Finish corrections on the uploaded bike meshes, no replacement geometry.
// The source bakes lighting and texture into tiny triangles; coherent NPR zones
// give the bodywork an actual paint colour instead of recolouring highlights.
export const revisedFinish = {
 s1000: {type:'sport',paint:'eae9e4',seat:.88},
 repsol93: {type:'sport',paint:'e96925',seat:.84},
 africa: {type:'trail',paint:'ba252c',seat:.94},
 bonneville: {type:'classic',paint:'90989e',seat:.81},
 yamahanaked: {type:'naked',paint:'a0a6ad',seat:.84},
 mt25: {type:'naked',paint:'303d62',seat:.81},
 tenere250: {type:'trail',paint:'255db5',seat:.94},
 lander: {type:'trail',paint:'e5e5e1',seat:.94}
};
export function finishZone(id,x,y,z,nx,lum,sat){
 const f=revisedFinish[id];if(!f)return null;
 const ax=Math.abs(x),front=z<-.47,side=ax>.085;
 // Cockpit, mirror stems, grips, windscreen and the centre of the saddle.
 if(y>f.seat+.23&&z<-.12)return front&&ax<.20?'glass':'black';
 if(z>.15&&y>f.seat-.075&&ax<.15)return 'seat';
 if(z<-.43&&y>.73&&ax<.095&&(f.type==='naked'||f.type==='classic'))return lum>.29?'lamp':'black';
 if(y>.96&&z<-.05&&ax>.24&&f.type!=='sport')return 'black';
 if(f.type==='sport'){
  if(z<-.58&&y>1.03&&ax<.19)return 'glass';
  if(z<-.62&&y>.75&&y<.94&&ax<.13&&lum>.46&&id==='s1000')return 'lamp';
  if((y>.38&&y<1.02&&z<.17&&ax>.115)||(y>.73&&y<f.seat+.22&&z>-.48&&z<.24)||(z>.24&&y>.56&&y<f.seat+.09&&ax>.12)){
   // Lower discrete inserts are kept distinct from paint, never random mottling.
   if(y<.51&&z<-.28&&ax<.15)return 'charcoal';
   if(!side&&front)return 'charcoal';
   if(id==='repsol93'&&((y>.66&&y<.80&&z<-.15)||(z<-.65&&y>.78)))return 'accent';
   if(id==='repsol93'&&y<.56&&z<-.04)return 'redAccent';
   return 'paint';
  }
 } else if(f.type==='trail'){
  if(y>.72&&z<-.54&&ax<.13&&lum>.30)return 'lamp';
  if((y>.62&&y<1.15&&z<.15&&z>-.83&&side)||(y>.64&&z>.17&&ax>.12&&y<f.seat+.04)||(y>.58&&y<.82&&z<-.58&&ax<.16))return 'paint';
 } else {
  // Tank and side / tail covers; avoid recolouring the engine, exhaust and grips.
  if((y>.70&&y<f.seat+.24&&z>-.47&&z<.19&&side)||(y>.63&&y<f.seat+.035&&z>.18&&ax>.12))return 'paint';
 }
 // Coherent mechanical colours without the baked photo's black/white speckling.
 if(y<.25)return 'black';
 if(y<.64&&z>-.35&&z<.40&&ax>.10)return f.type==='classic'&&y>.35?'metal':'darkMetal';
 if(z<-.39&&y>.28&&y<.74)return f.type==='classic'||f.type==='naked'?'metal':'darkMetal';
 if(y<.63&&z>.35&&ax>.12)return 'charcoal';
 return 'charcoal';
}
// The old wheel mesh and deployed side stand are fused into the imported model.
// Remove only those local volumes, not the chassis or bodywork.
export function discardArtifact(id,x,y,z,axles){
 if(!revisedFinish[id])return false;
 if(['bonneville','tenere250','lander'].includes(id)&&z>-.33&&z<.41){
  if(y<.18)return true;
  if(y<.28&&(id==='bonneville'?x>.20:x<-.14))return true;
 }
 if(id==='mt25'||id==='repsol93'){
  return axles.some(([cy,cz,w,cx=0])=>Math.abs(x-cx)<w+(id==='mt25'?.16:.085)&&Math.hypot(y-cy,z-cz)<cy*(id==='mt25'?1.27:1.10)&&y<cy+(id==='mt25'?.28:.22));
 }
 return false;
}
