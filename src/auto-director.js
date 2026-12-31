// Independent automatic camera. The scene remains centred on the player's view,
// so the film unit only selects riders and road positions inside the streamed area.
export const AUTO_SHOTS=[
 {name:'Frontal',side:0.8,forward:6.5,height:2.8,lookBack:2.5,fov:55,seconds:8},
 {name:'Lateral',side:-7.2,forward:1.8,height:3.4,lookBack:1,fov:55,seconds:8},
 {name:'Drone panorâmico',side:7.5,forward:13,height:16,lookBack:10,fov:63,seconds:10},
 {name:'Acompanhamento',side:1.8,forward:-8.5,height:3.1,lookBack:-1.5,fov:53,seconds:8},
 {name:'Comboio',side:-8,forward:5.5,height:6.5,lookBack:8,fov:63,seconds:9},
 {name:'Drone traseiro',side:5.5,forward:-12,height:12.5,lookBack:4,fov:63,seconds:9}
];
export function automaticShot(seconds,inTunnel=false){
 const duration=AUTO_SHOTS.reduce((sum,s)=>sum+s.seconds,0);
 const time=((Number.isFinite(seconds)?seconds:0)%duration+duration)%duration;
 let offset=time,shot=AUTO_SHOTS[0],index=0;
 for(const s of AUTO_SHOTS){shot=s;if(offset<s.seconds)break;offset-=s.seconds;index++}
 const drift=Math.sin(offset/shot.seconds*Math.PI);
 // Keep the camera within the tunnel instead of flying through its ceiling.
 if(inTunnel)return {name:'Túnel · acompanhamento',side:0.3,forward:-6,height:2.6,lookBack:-1.5,fov:56,index,drift:0};
 const prev=AUTO_SHOTS[(index+AUTO_SHOTS.length-1)%AUTO_SHOTS.length],u=Math.min(1,offset/2.2),blend=u*u*(3-2*u);
 const out={...shot,index,drift};for(const k of ['side','forward','height','lookBack','fov'])out[k]=prev[k]+(shot[k]-prev[k])*blend;
 if(u<1)out.height+=Math.sin(Math.PI*u)*2.4;
 out.side+=(index%2===0?1:-1)*drift*.65;out.height+=drift*.35;
 return out;
}
export function directorPose(p,shot){
 const dx=p.dx,dz=p.dz,nx=-dz,nz=dx,y=p.y||0;
 return {position:[p.x+nx*shot.side+dx*shot.forward,y+shot.height,p.z+nz*shot.side+dz*shot.forward],
 target:[p.x-dx*shot.lookBack,y+1.4,p.z-dz*shot.lookBack],fov:shot.fov};
}
