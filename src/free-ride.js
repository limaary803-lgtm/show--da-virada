// Manual riding through the fixed natural spaces in the pack.
// The controller never changes any other motorcycle's position.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const approach=(x,target,step)=>x<target?Math.min(target,x+step):Math.max(target,x-step);
export function createFreeRide({span,spacing,lanes}){
 let active=false,behind=0,side=0,velocity=0,turnVelocity=0,travel=0,lastHead=0,blocked=false,admin=false;
 const min=()=>admin?-150:-1.25;
 return {
  get active(){return active},get behind(){return behind},get side(){return side},get velocity(){return velocity},
  get turnVelocity(){return turnVelocity},get travel(){return travel},get blocked(){return blocked},
  reset(){active=false;blocked=false;velocity=0;turnVelocity=0},
  enter(head,normal,obstructed,isAdmin=false){
   admin=isAdmin;const origin=head-normal.distance;
   if(obstructed(origin,normal.side))return false;
   behind=origin;side=normal.side;velocity=0;turnVelocity=0;travel=head-origin;lastHead=head;active=true;blocked=false;return true;
  },
  row(){return clamp(Math.round(behind/spacing)*lanes,0,Math.floor(span/spacing)*lanes+lanes-1)},
  tick(head,seconds,baseSpeed,input,obstructed){
   if(!active)return;const dt=clamp(seconds,0,.12);
   if(Math.abs(head-lastHead)>120){velocity=0;turnVelocity=0;}lastHead=head;
   const accel=input.accel&&!input.brake,brake=input.brake,steer=(input.right?1:0)-(input.left?1:0);
   const target=brake?-Math.min(12,Math.max(0,baseSpeed)):accel?13:0;
   const steps=Math.max(1,Math.ceil(dt/.014)),h=dt/steps;blocked=false;
   const safe=(b,x)=>!obstructed(b,x)&&!obstructed((b+behind)*.5,(x+side)*.5);
   for(let j=0;j<steps;j++){
    velocity=approach(velocity,target,h*(brake?15:accel?8:8));
    turnVelocity=steer?approach(turnVelocity,steer*3.8,h*24):0;
    const front=Math.min(behind,min()),next=clamp(behind-velocity*h,front,span+12),x=clamp(side+turnVelocity*h,-5.72,5.72);
    if(safe(next,x)){const b=behind;behind=next;side=x;if(Math.abs(behind-b)<1e-8&&((velocity>0&&behind<=front)||(velocity<0&&behind>=span+12)))velocity=0;}
    else if(safe(behind,x)){side=x;velocity=0;blocked=true;}
    else if(safe(next,side)){behind=next;turnVelocity=0;blocked=true;}
    else {velocity=0;turnVelocity=0;blocked=true;}
    travel+=Math.max(0,baseSpeed+velocity)*h;
   }
  }
 };
}
