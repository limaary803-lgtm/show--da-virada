export const actionDuration={wheelie:2700,boost:2400,throttle:2400,rev:3250,burnout:3400};
export function stuntPose(kind,elapsedMs,{moving=false,revPulse}={}){
 const duration=actionDuration[kind]||0;
 const empty={pitch:0,advance:0,rev:0,wave:0,burn:0,burnTravel:0};
 if(!duration||elapsedMs<0||elapsedMs>=duration||kind==='burnout'&&moving)return empty;
 const t=elapsedMs/duration,curve=Math.sin(Math.PI*t);
 if(kind==='burnout')return {...empty,burn:Math.min(1,t*8,(1-t)*7),burnTravel:elapsedMs*.018};
 return {...empty,pitch:kind==='wheelie'&&moving?1.02*curve:0,advance:kind==='boost'&&moving?1.15*curve:0,rev:kind==='rev'?(revPulse??(Math.sin(t*76)>.1?.95:0)):0};
}
export function actionBeforeStart(kind){return kind==='wheelie'?null:kind==='boost'?'throttle':kind}
