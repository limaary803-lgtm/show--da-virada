// Deterministic road-space approach, parking and return. The cancel path works
// even before parking, without waiting for a distant station.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=t=>t*t*(3-2*t);
export function choosePit(distance,stations,valid,limit){
 const base=stations.find(s=>s.d>=distance+35&&s.d<=distance+165&&valid(s.d));
 if(base)return base;
 for(let d=Math.ceil((distance+90)/25)*25;d<=Math.min(limit-35,distance+500);d+=25){
  if(valid(d))return {id:'apoio-'+d,d,name:'Posto de apoio do Rolê',temporary:true};
 }
 return null;
}
export function createPitMotion(d,side,station){
 let phase='approach',distance=d,lateral=side,entrySide=side,travel=0,speed=0,exitStart=0,exitSide=0;
 const beginExit=()=>{exitStart=distance;exitSide=lateral;phase=lateral<-5.75?'exit':'catchup';speed=0};
 return {get phase(){return phase},get distance(){return distance},get lateral(){return lateral},get travel(){return travel},
  leave(){if(phase==='parked'||phase==='approach')beginExit();return phase},
  tick(dt,head,slotDistance,roadSpeed){
   dt=clamp(dt,0,.3);const before=distance,base=Math.max(3,roadSpeed);
   if(phase==='approach'){
    const remaining=station-distance;speed=Math.min(Math.max(8,base),Math.max(2.8,remaining*.75));distance=Math.min(station,distance+speed*dt);
    const a=smooth(clamp(1-(station-distance)/52,0,1));lateral=entrySide+(-14-entrySide)*a;
    if(distance>=station-.001){distance=station;lateral=-14;phase='parked';speed=0}
   }else if(phase==='exit'){
    speed=Math.min(10,speed+dt*4);distance+=speed*dt;const t=clamp((distance-exitStart)/20,0,1);lateral=exitSide+(-5.72-exitSide)*smooth(t);if(t===1)phase='catchup'
   }else if(phase==='catchup'){
    speed=Math.min(Math.max(base*2.5,28),speed+dt*9);
    lateral+=( -5.72-lateral)*Math.min(1,dt*2);
    const gap=slotDistance-distance;
    if(Math.abs(gap)<.5){distance=slotDistance;phase='merge'}
    else if(gap<0){distance+=Math.max(0,base*.25)*dt}
    else {distance=Math.min(slotDistance,distance+speed*dt);if(distance>=slotDistance)phase='merge'}
   }else if(phase==='merge'){
    distance=slotDistance;lateral+=(entrySide-lateral)*Math.min(1,dt*2.2);
    if(Math.abs(lateral-entrySide)<.045){lateral=entrySide;phase='done'}
   }
   travel+=Math.max(0,distance-before);return phase;
  }
 }
}
