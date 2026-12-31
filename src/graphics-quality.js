// Device-local quality, independent of participant/leader data and NPR styling.
export const QUALITY_OPTIONS=['maximum','low'];
export function normalizeQuality(value){return value==='low'?'low':'maximum'}
export function qualityProfile(value,deviceLimited,dpr=1){
 const low=normalizeQuality(value)==='low',ratio=Math.max(.5,Number(dpr)||1);
 return low
 ?{low:true,pixelRatio:Math.min(ratio,.78),pixelFloor:Math.min(ratio,.65),pixelCeiling:Math.min(ratio,.88),range:150,rangeMin:96,rangeMax:190,far:40,horizon:100,detail:4,droneDetail:5,travelDetail:3,labels:18,labelDistance:42,lodBudget:1,shadowRange:40}
 :{low:false,pixelRatio:Math.min(ratio,deviceLimited?1.35:1.75),pixelFloor:Math.min(ratio,deviceLimited?1.35:1.75),pixelCeiling:Math.min(ratio,deviceLimited?1.5:1.75),range:deviceLimited?300:850,rangeMin:160,rangeMax:420,far:72,horizon:deviceLimited?240:320,detail:deviceLimited?8:12,droneDetail:deviceLimited?12:16,travelDetail:deviceLimited?6:10,labels:deviceLimited?26:42,labelDistance:deviceLimited?52:80,lodBudget:deviceLimited?2:3,shadowRange:deviceLimited?72:200};
}
