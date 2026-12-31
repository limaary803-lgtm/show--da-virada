// A repeatable local recording choreography; does not modify player input,
// formation state, network state or the original rider meshes.
export function reactionKind(slot,pass){const kinds=['look','hang','wheelie','rev'];return kinds[((Math.imul(slot+pass,2654435761)>>>0)%4)]}
export function reactionEnvelope(ms,duration=2600){if(ms<0||ms>=duration)return 0;return Math.min(1,ms/360,(duration-ms)/480)}
export function createReactionController(){
 const recent=new Map();let lastNew=-Infinity,serial=0;
 return {sample(candidates,now,moving){
   const result=[];
   for(const c of candidates){let r=recent.get(c.slot);if(r&&now-r.at<2600){result.push({...c,...r,strength:reactionEnvelope(now-r.at)});continue;}
    if(c.distance>15||c.distance<2.2||!c.facing||now-(r?.at??-Infinity)<10000||now-lastNew<420||result.length>=4||c.busy)continue;
    let kind=reactionKind(c.slot,serial++);if(kind==='wheelie'&&(!moving||c.online))kind='hang';
    r={at:now,kind,fresh:true};recent.set(c.slot,r);lastNew=now;result.push({...c,...r,strength:0});}
   if(recent.size>160){for(const [slot,r] of recent)if(now-r.at>12000)recent.delete(slot)}
   return result.slice(0,4).map(r=>({...r,fresh:now-r.at<1}));
 },clear(){recent.clear();lastNew=-Infinity}};
}
