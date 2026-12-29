// A vertical swipe traverses the shared formation; horizontal swipe orbits.
export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function dragDrone({slot,yaw},dx,dy,zoom,n){
 return {slot:clamp(slot-dy*clamp(8*zoom,4,30),0,n-1),yaw:yaw-dx*.009};
}
export function pinchDrone(zoom,oldDistance,newDistance){return clamp(zoom*oldDistance/Math.max(10,newDistance),.16,4)}
export function isScenePointer(target){return !target.closest('button,input,select,textarea,a,summary,#director-controls,#director-activity,#live-chat,#ride-menu,#ride-actions')}
