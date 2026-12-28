// Local personal pace, independent of the shared event clock and registration slot.
export function createPace(span,spacing,lanes){
 let offset=0,pace=0,velocity=0,lastHead=null,side=0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 return {
  reset(){offset=0;pace=0;velocity=0;lastHead=null;side=0},
  toggle(direction){pace=pace===direction?0:direction;return pace},
  get mode(){return pace},get offset(){return offset},get side(){return side},
  row(slot){return clamp(Math.round((Math.floor(slot/lanes)*spacing-offset)/spacing)*lanes,0,Math.round(span/spacing)*lanes+lanes-1)},
  tick(head,dt,slot,paused=false){
   const base=Math.floor(slot/lanes)*spacing,delta=lastHead===null?0:head-lastHead;lastHead=head;
   if(paused||delta<0||delta>100)return;
   // Base speed minus 82%, or plus 140%; no reversing down the road and no teleport.
   const target=pace<0?-.82:pace>0?1.40:0,blend=1-Math.exp(-dt*2.4);velocity+=(target-velocity)*blend;
   offset=clamp(offset+delta*velocity,base-span,base);
   // Remain in the unoccupied road-edge corridor when away from the original slot.
   const corridor=Math.abs(offset)>.20||pace!==0?1:0;side+=(corridor-side)*(1-Math.exp(-dt*1.9));
   if((pace<0&&offset<=base-span+.001)||(pace>0&&offset>=base-.001)){pace=0;velocity=0}
  }
 }
}
export function showoff(slot,time,seed,guest){
 if(slot<2||slot===guest||(seed(slot+'show')>>>16)%8!==0)return {pitch:0,advance:0,rev:0,wave:0};
 const cycle=15+seed(slot+'cycle')%15,phase=(time+seed(slot+'phase')%1000/37)%cycle;
 if(phase>2.5)return {pitch:0,advance:0,rev:0,wave:0};
 const curve=Math.sin(Math.PI*phase/2.5),kind=(seed(slot+'kind')>>>8)%4;
 return {pitch:kind===0?.57*curve:0,advance:kind===1?.12*curve:0,rev:kind===2&&Math.sin(phase*26)>.1?.9:0,wave:kind===3?curve:0};
}
