// Shared server-clock trajectories, in convoy-relative metres.
export const LEADER_GAP=21, FRONT_SPOTS=[
 [.5,-3.6],[2.65,2.8],[4.8,-.3],[6.95,3.7],[9.1,-3.1],[11.25,1.1],[13.4,-2.4],[15.55,3.0]
];
export const LEFT_PASS=-7.25, RIGHT_RETURN=7.0;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ms=x=>Date.parse(x);
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const easeTravel=t=>{t=clamp(t);const r=.12,v=1/(1-r);return t<r?v*t*t/(2*r):t>1-r?1-v*(1-t)*(1-t)/(2*r):v*(t-r/2)};
export function activeMoveRow(r,now,revision){return !!r&&Number(r.revision)===Number(revision)&&now<ms(r.ends_at)&&now<ms(r.heartbeat_until)&&now>=ms(r.started_at)}
function frontPosition(r,t,base){
 const s=FRONT_SPOTS[r.berth],dep=ms(r.departure_at),arr=ms(r.phase_at),hold=ms(r.hold_until),end=ms(r.ends_at);
 if(!s)return null;
 if(!Number.isFinite(dep))return t<ms(r.started_at)+2000?{...base,phase:'queued'}:{behind:s[0],side:s[1],phase:t<hold?'front':'return'};
 if(t<dep)return {...base,phase:'queued'};
 // Let the original row open a little, then steer out to the left.
 if(t<dep+5000){
  const u=(t-dep)/1000;
  return {behind:base.behind+1.15*smooth(u/1.4),side:mix(base.side,LEFT_PASS,smooth((u-1.4)/3.2)),phase:'merge'};
 }
 if(t<arr-3000)return {behind:mix(base.behind+1.15,s[0],easeTravel((t-dep-5000)/(arr-dep-8000))),side:LEFT_PASS,phase:'overtake'};
 if(t<arr)return {behind:s[0],side:mix(LEFT_PASS,s[1],smooth((t-arr+3000)/3000)),phase:'arriving'};
 if(t<hold)return {behind:s[0],side:s[1],phase:'front'};
 if(t<hold+3000)return {behind:s[0],side:mix(s[1],RIGHT_RETURN,smooth((t-hold)/3000)),phase:'return'};
 if(t<end-5000)return {behind:mix(s[0],base.behind+1.15,easeTravel((t-hold-3000)/(end-hold-8000))),side:RIGHT_RETURN,phase:'return'};
 const u=(t-end+5000)/1000;
 return {behind:base.behind+1.15*(1-smooth((u-3.5)/1.5)),side:mix(RIGHT_RETURN,base.side,smooth(u/3.5)),phase:'return'};
}
export function movementPose(r,now,base,revision){
 if(!activeMoveRow(r,now,revision))return null;
 const phase=ms(r.phase_at),hold=ms(r.hold_until),end=ms(r.ends_at);
 if(r.kind==='front'){
  const p=frontPosition(r,now,base);if(!p)return null;
  const a=frontPosition(r,now-50,base),b=frontPosition(r,now+50,base);
  return {...p,relativeSpeed:(a.behind-b.behind)*10,steer:clamp(-(b.side-a.side)*.7,-.36,.36),remaining:p.phase==='front'?Math.max(0,Math.ceil((hold-now)/1000)):0};
 }
 if(r.kind==='leader'){
  const dep=ms(r.departure_at),u=Math.max(0,(now-dep)/1000),settle=5,side=-5.8;
  if(now<hold)return {behind:base.behind+Math.min(3400,3*smooth(u/2)+Math.max(0,u-settle)*4.5),side:mix(base.side,side,smooth((u-2)/3)),phase:'leader_slow',relativeSpeed:u>settle?-4.5:0};
  const from=Number(r.offset_from)||0,v=Math.max(0,(now-hold)/1000),travel=Math.max(.1,(end-hold)/1000-5);
  return {behind:base.behind+3+(from-3)*(1-easeTravel(v/travel))-3*smooth((v-travel-3)/2),side:mix(side,base.side,smooth((v-travel)/3)),phase:'leader_resume',relativeSpeed:v<travel?(from-3)/travel:0};
 }
 if(r.kind!=='free'||now<ms(r.started_at)+2000)return null;
 const from=Number(r.offset_from)||0,to=Number(r.offset_to)||0,offset=from+Math.sign(to-from)*Math.min(Math.abs(to-from),Math.max(0,now-phase)/1000*4);
 const lo=LEADER_GAP+(r.berth*48+2)*2.65,hi=LEADER_GAP+(r.berth*48+45)*2.65;return {behind:clamp(base.behind-offset,lo,hi),side:-5.92,phase:now<hold?'free':'return',remaining:0};
}
export function movementPhase(r,now,revision){
 if(!activeMoveRow(r,now,revision))return '';
 if(r.kind==='leader')return now<ms(r.hold_until)?'leader_slow':'leader_resume';
 if(r.kind==='front'&&r.departure_at)return now<ms(r.departure_at)?'queued':now<ms(r.departure_at)+5000?'merge':now<ms(r.phase_at)-3000?'overtake':now<ms(r.phase_at)?'arriving':now<ms(r.hold_until)?'front':'return';
 if(now<ms(r.started_at)+2000)return 'transfer';if(now>=ms(r.hold_until))return 'return';return r.kind;
}
// Nearby convoy rows open temporarily for the rider's departure or re-entry.
export function mergeGap(r,now,base,revision){
 if(r.kind!=='front'||!r.departure_at||!activeMoveRow(r,now,revision))return null;
 const dep=ms(r.departure_at),end=ms(r.ends_at),u=(now-dep)/1000,v=(now-end+6500)/1000;
 let amount=0;
 if(u>=0&&u<5.5)amount=smooth(u/1.1)*(1-smooth((u-4.6)/.9));
 if(v>=0&&v<6.5)amount=Math.max(amount,smooth(v/1.5)*(1-smooth((v-5)/1.5)));
 return amount>0?{slot:r.slot,behind:base.behind,amount:amount*3.6}:null;
}
export function gapShift(i,base,gaps){
 if(i<4)return 0;let shift=0;
 for(const g of gaps){if(g.slot===i)continue;const d=base.behind-g.behind;const weight=1-smooth((Math.abs(d)-3)/90);shift+=(d===0?(i>g.slot?1:-1):Math.sign(d))*g.amount*weight;}
 return shift;
}
export function makeHelmet(slot){
 const hash=(x)=>{x=Math.imul(x^(x>>>16),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return (x^(x>>>16))>>>0};
 const k=hash(slot+113),k2=hash(slot+4761);
 const helmets=['sanmarino','sl2','norisk','tcross','competicao','force2','integral3d','mxhelmet','uvex'],colors=['252a30','f4f0e5','286cdf','ed4537','e9ad31','2b967b','ad536b','777d88','e46733','623c9b','36546b','ad232c'];
 return {helmet:helmets[k%helmets.length],color:colors[k2%colors.length],appearance:{helmet_design:['stripe','solid','bolt'][hash(slot+21353)%3]}};
}
