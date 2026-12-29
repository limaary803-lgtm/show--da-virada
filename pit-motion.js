// Distances are along the road; lateral offsets in meters, not world teleports.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=t=>t*t*(3-2*t);
export function createPitMotion(d,side,station){
 let phase='approach',distance=d,lateral=side,entrySide=side,travel=0,speed=0;
 return {get phase(){return phase},get distance(){return distance},get lateral(){return lateral},get travel(){return travel},
  leave(){if(phase==='parked'){phase='exit';speed=0}},
  tick(dt,head,slotDistance,roadSpeed){
   const before=distance,base=Math.max(3,roadSpeed);
   if(phase==='approach'){
    const remaining=station-distance;speed=Math.min(base,Math.max(2,remaining*.65));distance=Math.min(station,distance+speed*dt);
    const a=smooth(clamp(1-(station-distance)/65,0,1));lateral=entrySide+(-14-entrySide)*a;
    if(distance>=station-.001){distance=station;lateral=-14;phase='parked';speed=0}
   }else if(phase==='exit'){
    speed=Math.min(8,speed+dt*3);distance+=speed*dt;const t=clamp((distance-station)/25,0,1);lateral=-14+8.28*smooth(t);if(t===1)phase='catchup'
   }else if(phase==='catchup'){
    speed=Math.min(Math.max(base*2.3,24),speed+dt*7);const gap=slotDistance-distance;
    if(gap<=0){distance=slotDistance;phase='merge'}else {distance=Math.min(slotDistance,distance+speed*dt);if(distance>=slotDistance)phase='merge'}
   }else if(phase==='merge'){
    distance=slotDistance;lateral+= (entrySide-lateral)*Math.min(1,dt*1.7);
    if(Math.abs(lateral-entrySide)<.045){lateral=entrySide;phase='done'}
   }
   travel+=Math.max(0,distance-before);return phase;
  }
 }
}
