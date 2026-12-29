// Maneuvers keep the original slot; nearby traffic opens a temporary zipper gap.
export function createPace(span,spacing,lanes){
 let offset=0,mode=0,lastHead=null,side=0,clearance=0,phase='normal',request=0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),toward=(v,t,step)=>v<t?Math.min(t,v+step):Math.max(t,v-step);
 return {
  reset(){offset=0;mode=0;lastHead=null;side=0;clearance=0;phase='normal';request=0},
  toggle(direction){request=direction;mode=direction;if(direction<0){if(phase==='normal'||phase==='reentry')phase='opening';else if(phase==='return')phase='slow'}else{if(phase==='normal'){mode=0;request=0}else if(phase==='slow'||phase==='out')phase='return';}return mode},
  get mode(){return mode},get offset(){return offset},get side(){return side},get clearance(){return clearance},get phase(){return phase},
  row(slot){return clamp(Math.round((Math.floor(slot/lanes)*spacing-offset)/spacing)*lanes,0,Math.round(span/spacing)*lanes+lanes-1)},
  tick(head,dt,slot,paused=false){
   const base=Math.floor(slot/lanes)*spacing,delta=lastHead===null?0:head-lastHead;lastHead=head;if(paused||delta<0||delta>100)return;
   if(phase==='opening'){clearance=toward(clearance,1,dt*.65);if(clearance===1)phase='out'}
   if(phase==='out'){side=toward(side,1,dt*.48);if(side===1)phase=request>0?'return':'slow'}
   if(phase==='slow'){clearance=toward(clearance,0,dt*.7);offset=clamp(offset-delta*.67,base-span,0);if(request>0)phase='return'}
   if(phase==='return'){clearance=toward(clearance,1,dt*.7);offset=toward(offset,0,delta*.95);if(offset===0&&clearance===1)phase='reentry'}
   if(phase==='reentry'){side=toward(side,0,dt*.48);if(side===0){clearance=toward(clearance,0,dt*.6);if(clearance===0){mode=0;request=0;phase='normal'}}}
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
