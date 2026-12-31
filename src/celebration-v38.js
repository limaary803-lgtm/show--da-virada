import * as T from 'three';
export const CELEBRATION_SECONDS=32;
// Shared event clock, not browser-local start time.
export function stopDistance(t,period,motion,len){
 const brake=22,start=period-brake,startD=motion.toDistance(start)*len/(motion.len+motion.span);
 if(t>=period)return len;if(t<=start)return motion.toDistance(t)*len/(motion.len+motion.span);
 const u=(t-start)/brake;return startD+(len-startD)*(2*u-u*u);
}
export function createCelebration(scene,sample,landing,span,lowPower){
 const group=new T.Group();group.visible=false;scene.add(group);
 const base=sample(landing-110),back=sample(landing-span*.45),far=sample(landing-span*.90),dummy=new T.Object3D();
 const colors=[0xfddd68,0x4fbeed,0xf26372,0x75d67a,0xf8f7ef,0xa884f4].map(c=>new T.Color(c));
 const amount=lowPower?650:1500,confetti=new T.InstancedMesh(new T.BoxGeometry(.22,.045,.33),new T.MeshBasicMaterial({color:0xffffff}),amount);confetti.frustumCulled=false;group.add(confetti);
 for(let i=0;i<amount;i++)confetti.setColorAt(i,colors[i%colors.length]);
 const count=lowPower?850:1800,positions=new Float32Array(count*3),rgb=new Float32Array(count*3),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3));geo.setAttribute('color',new T.BufferAttribute(rgb,3));
 const sparks=new T.Points(geo,new T.PointsMaterial({size:1.1,vertexColors:true,transparent:true,depthWrite:false,opacity:.95,blending:T.AdditiveBlending}));sparks.frustumCulled=false;group.add(sparks);
 const hash=(i)=>{let n=Math.imul(i+913,2654435761)>>>0;return (n%10007)/10007};
 const burstPoints=Array.from({length:24},(_,i)=>sample(landing-35-hash(i+100)*Math.min(span,2200)));
 const confPoints=Array.from({length:amount},(_,i)=>sample(landing-12-hash(i+800)*Math.min(span,2200)));
 const goal=new T.Vector3(),eye=new T.Vector3();
 function update(t){group.visible=true;for(let i=0;i<amount;i++){const p=confPoints[i],f=(hash(i+22)+t*.13)%1;dummy.position.set(p.x-p.dz*(hash(i+300)*15-7.5)+Math.sin(t+i)*1.4,p.y+2+(1-f)*35,p.z+p.dx*(hash(i+300)*15-7.5));dummy.rotation.set(t+i,t*.7+i,i*.2+t);dummy.updateMatrix();confetti.setMatrixAt(i,dummy.matrix)}confetti.instanceMatrix.needsUpdate=true;
 for(let i=0;i<count;i++){const b=Math.floor(i/75),j=i%75,p=burstPoints[b%burstPoints.length],f=((t+b*.87)%3.6)/3.6,a=j*2.399963,el=Math.acos(1-2*(j+.5)/75),r=f*(18+hash(b)*15),k=i*3,c=colors[b%colors.length];positions[k]=p.x+Math.cos(a)*Math.sin(el)*r;positions[k+1]=p.y+35+hash(b+20)*24+Math.cos(el)*r-f*f*7;positions[k+2]=p.z+Math.sin(a)*Math.sin(el)*r;rgb[k]=c.r*(1-f);rgb[k+1]=c.g*(1-f);rgb[k+2]=c.b*(1-f)}geo.attributes.position.needsUpdate=true;geo.attributes.color.needsUpdate=true;}
 function camera(cam,t){const z=Math.min(1,Math.max(0,t/26)),s=z*z*(3-2*z),mid=sample(landing-span*.5*s);goal.set(mid.x,mid.y+1.3,mid.z);const height=21+span*.69*s;eye.set(mid.x-mid.dz*(24+span*.15*s)-mid.dx*12,mid.y+height,mid.z+mid.dx*(24+span*.15*s)-mid.dz*12);cam.position.copy(eye);cam.up.set(0,1,0);cam.lookAt(goal);cam.fov=66;cam.far=Math.max(450,span*2.4);cam.updateProjectionMatrix();}
 return {update,camera,hide(){group.visible=false}};
}
