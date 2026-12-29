// Slow, screen-space drone motion (fractional positions, no rider-to-rider snapping).
export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function dragDrone({slot,yaw},dx,dy,zoom,n){
 return {slot:clamp(slot-dy*clamp(.42*zoom,.18,1.15),0,n-1),yaw:yaw-dx*.0045};
}
export function smoothDrone(current,target,dt){return current+(target-current)*(1-Math.exp(-Math.max(0,dt)*8))}
export function pinchDrone(zoom,oldDistance,newDistance){return clamp(zoom*oldDistance/Math.max(10,newDistance),.16,4)}
export function isScenePointer(target){return !target.closest('button,input,select,textarea,a,summary,#director-controls,#director-activity,#live-chat,#ride-menu,#pit-dock,#ride-actions,#recording-indicator')}

export function glideDrone(velocity,dt){return velocity*Math.exp(-Math.max(0,dt)*8)}
