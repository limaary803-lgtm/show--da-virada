import * as T from 'three';
let glow;
function glowTexture(){if(glow)return glow;const n=32,data=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let r=Math.hypot((x+0.5-n/2)/(n/2),(y+0.5-n/2)/(n/2)),i=(y*n+x)*4;data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(255*Math.max(0,1-r)**1.65)}glow=new T.DataTexture(data,n,n);glow.needsUpdate=true;return glow}
export function createRideEffects(scene){
 const count=48,geo=new T.BufferGeometry(),positions=new Float32Array(count*3),colors=new Float32Array(count*3);geo.setAttribute('position',new T.BufferAttribute(positions,3));geo.setAttribute('color',new T.BufferAttribute(colors,3));const pts=new T.Points(geo,new T.PointsMaterial({map:glowTexture(),size:.15,vertexColors:true,transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false}));pts.frustumCulled=false;scene.add(pts);pts.visible=false;
 const smokeCount=42,smokeGeo=new T.BufferGeometry(),smokePos=new Float32Array(smokeCount*3);
 smokeGeo.setAttribute('position',new T.BufferAttribute(smokePos,3));
 const smoke=new T.Points(smokeGeo,new T.PointsMaterial({map:glowTexture(),color:0xd8d9d4,size:1.05,transparent:true,opacity:.34,depthWrite:false}));smoke.frustumCulled=false;smoke.visible=false;scene.add(smoke);
 const mark=new T.Mesh(new T.PlaneGeometry(.19,.74),new T.MeshBasicMaterial({color:0x24272c,transparent:true,opacity:.64,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));mark.rotation.x=-Math.PI/2;mark.visible=false;scene.add(mark);
 const origin=new T.Vector3(),v=new T.Vector3(),up=new T.Vector3(0,1,0),smokeOrigin=new T.Vector3();let lastSmoke=-Infinity,lastMark=-Infinity,smokeAngle=0,smokePower=0,burnStarted=0,wasBurn=false;
 return {update(r,a,now,trim){
 const burning=!!r?.visible&&a.burn>.01;
 if(burning){if(!wasBurn)burnStarted=now;r.updateMatrixWorld(true);smokeOrigin.set(0,.12,.68);r.localToWorld(smokeOrigin);smokeAngle=r.rotation.y;lastSmoke=now;smokePower=Math.max(a.burn,smokePower*.94);
  mark.position.set(smokeOrigin.x,smokeOrigin.y-.08,smokeOrigin.z);mark.rotation.set(-Math.PI/2,0,-smokeAngle);mark.visible=true;lastMark=now;
 }
 wasBurn=burning;
 const tail=Math.max(0,1-(now-lastSmoke)/1800);smoke.visible=tail>0;
 if(smoke.visible){const grow=Math.min(1,Math.max(.08,(now-burnStarted)/850));smoke.material.opacity=.32*tail*grow*smokePower;smoke.material.size=.85+grow*.62;for(let i=0;i<smokeCount;i++){const k=((now*.00062+i*.071)%1),spread=(.15+k*.75)*grow,t=k*grow;v.set(Math.sin(i*11.71)*spread,.10+t*1.65+Math.cos(i*2.7)*.13,t*1.8+Math.sin(i*3.17)*.18).applyAxisAngle(up,smokeAngle);smokePos.set([smokeOrigin.x+v.x,smokeOrigin.y+v.y,smokeOrigin.z+v.z],i*3)}smokeGeo.attributes.position.needsUpdate=true}
 mark.visible=now-lastMark<14000;mark.material.opacity=.50*Math.max(0,1-(now-lastMark)/14000);
 pts.visible=!!r?.visible&&(a.pitch>.73||a.rev>.48);if(!pts.visible)return;const sparks=a.pitch>.73;r.updateMatrixWorld(true);origin.set(sparks?0:trim&1?.20:.23,sparks?.07:trim&1?.30:.38,sparks?1.02:.79);r.localToWorld(origin);if(sparks)origin.y=Math.max(.035,origin.y);pts.material.size=sparks?.075:.16;let power=sparks?1:Math.min(1,a.rev);for(let i=0;i<count;i++){let t=((now*.005+i*.161)%1),d=sparks?t*1.7:t*(.28+power*.5);v.set(Math.sin(i*7.13)*t*(sparks?.55:.10),sparks?Math.sin(t*Math.PI)*.23:Math.sin(i*4.1)*t*.10,d).applyAxisAngle(up,r.rotation.y);positions.set([origin.x+v.x,origin.y+v.y,origin.z+v.z],i*3);const hot=!sparks&&t<.20;colors.set([hot?.30:1,hot?.55:.15+.7*(1-t),hot?1:sparks?.04:.08],i*3)}geo.attributes.position.needsUpdate=true;geo.attributes.color.needsUpdate=true}}
}
