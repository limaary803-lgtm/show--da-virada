import {segmentClear} from './safe-movement.js';
// Compact mode: neither direction control nor gap creation. Brake within the
// reservation of a single bike and return to its original position.
export function createPace(span,spacing,lanes){
 let mode=0,pose=null,origin=null,lastHead=null,velocity=0,lateral=0;
 function reset(){mode=0;pose=null;origin=null;lastHead=null;velocity=0;lateral=0}
 return {reset,
  toggle(direction){mode=direction<0?-1:pose||mode<0?1:0;return mode},
  get mode(){return mode},get pose(){return pose},
  get offset(){return pose&&origin?origin.behind-pose.behind:0},
  get side(){return Math.abs(lateral)>.001?.5+lateral/.7:0},get clearance(){return Math.abs(lateral)>.001?1:0},steer(dir){lateral=Math.max(-.31,Math.min(.31,lateral+dir*.12))},get lateral(){return lateral},get velocity(){return velocity},
  get phase(){return mode<0?'slow':mode>0?'return':'normal'},
  crowdBehind(b){return b},row(slot){return slot},
  tick(head,dt,slot,paused,base,collision,limit=0){
   const delta=lastHead===null?0:head-lastHead;lastHead=head;velocity=0;
   if(paused||!base||!collision||(!mode&&!pose&&!lateral))return;
   if(delta<0||delta>120){reset();return}
   origin=base;if(!pose)pose={behind:base.behind,side:base.side};
   const target=base.behind+(mode<0?limit:0),diff=target-pose.behind;
   const next={behind:pose.behind+Math.sign(diff)*Math.min(Math.abs(diff),dt*(mode<0?1.6:3.5)),side:pose.side+Math.sign(base.side+lateral-pose.side)*Math.min(Math.abs(base.side+lateral-pose.side),dt*1.1)};
   if(segmentClear(pose,next,collision(pose.behind))){velocity=(pose.behind-next.behind)/dt;pose=next}
   if(mode>0&&Math.abs(pose.behind-base.behind)<.00001)mode=0;if(!mode&&!lateral&&Math.abs(pose.side-base.side)<.00001)reset();
  }
 }
}
export function showoff(slot,time,seed,guest){
 if(slot<4||slot===guest||(seed(slot+'show')>>>16)%8!==0)return {pitch:0,advance:0,rev:0,wave:0};
 const cycle=15+seed(slot+'cycle')%15,phase=(time+seed(slot+'phase')%1000/37)%cycle;
 if(phase>2.5)return {pitch:0,advance:0,rev:0,wave:0};
 const curve=Math.sin(Math.PI*phase/2.5),kind=(seed(slot+'kind')>>>8)%4;
 return {pitch:kind===0?.57*curve:0,advance:kind===1?.12*curve:0,rev:kind===2&&Math.sin(phase*26)>.1?.9:0,wave:kind===3?curve:0};
}
