import * as THREE from 'three';
import {createCinema} from './cinema.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ROUTE as RAW_ROUTE,MARKS,REAL_KM,LANDMARKS} from './route-data.js';
import {createMotion} from './motion.js';
import {initPanel} from './panel.js';
import {installLandmarks} from './landmarks.js';
import {STOPS,installStops,stopPoints,standing,spectatorGeometry,spectatorFacing} from './stops.js';
const ROUTE=RAW_ROUTE.filter((p,i,a)=>!i||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>.01);
import {rider,nameplateHeight,bikeTrim,material as fabricaMat,bikeLOD,sourceMaterial,variants,flatten,detailBike,outlineMaterial,visorMaterial,edgeMaterial} from './fabrica.js';
const $=id=>document.getElementById(id),N=10200,LANES=4,SPACING=3.65,SPAN=(N/LANES-1)*SPACING,PERIOD=2400,VALID=/^@[a-z0-9_.]{1,30}$/;
const MODELS={pop:'Honda Pop 110i',titan:'Honda Titan 160',biz:'Honda Biz',bros:'Honda Bros',crosser:'Yamaha Crosser',lander:'Yamaha Lander',ybr:'Yamaha YBR',cb300:'Honda CB 300',cbr650:'Honda CBR 650',cf400:'CFMoto 400',tenere:'Yamaha Ténéré 600',africa:'Honda Africa Twin',s1000:'BMW S1000RR',xre:'Honda XRE 300',cb500x:'Honda CB 500X'};
const keys=Object.keys(MODELS), ambientKeys=keys;for(const [id,name] of Object.entries(MODELS)){ $('guest-bike').add(new Option(name,id))}$('guest-bike').value='titan';
const obs=new URLSearchParams(location.search).get('obs')==='1';if(obs)document.body.classList.add('obs');$('obs').href='?obs=1';
let cinema=null,cinemaShaderError=false,own=null,scene,camera,renderer,frame=0,shot=0,auto=false,ready=false,fallbackMode=false;let guestSlot=8;const leaders={0:{name:"Ary",model:"tenere"},1:{name:"Júnior",model:"cbr650"}};const roster=new Map();let guestLook={gender:'male',helmet:'sl2',color:'286cdf',passenger:'none',passenger_helmet:'sl2'},arenaActive=false,sceneStarting=false;let focusSlot=obs?0:guestSlot,guestModel='titan',activeMove=null,lastActionAt=0,photoURL=null,contextLost=false;
const models=new Map(),loader=new GLTFLoader(),palette=[0xe95a37,0x2f6fce,0xc9bd20,0x26a785,0xcf2f61,0x555d70],riders=new Map();
const h=x=>{let n=2166136261;for(const c of String(x))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0};
const motion=createMotion(ROUTE,SPAN,PERIOD),LEN=motion.len;
const highwayStart=MARKS.find(m=>m.kind==='via').distance,highwayEnd=MARKS.find(m=>m.kind==='centrobc').distance-600;
motion.addCarriageway(highwayStart,highwayEnd,13.3);
function smooth(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
function heightAt(d){let a=LANDMARKS.bridgeStart,b=LANDMARKS.bridgeEnd;if(d<a-135||d>b+135)return 0;if(d<a)return 9*smooth((d-a+135)/135);if(d>b)return 9*smooth((b+135-d)/135);return 9}
function sample(d,lane=1.5,out={}){motion.sample(d,lane,out);out.y=heightAt(d);return out}
let localPreview=obs?null:{distance:Math.floor(guestSlot/LANES)*SPACING,offset:Math.floor(guestSlot/LANES)*SPACING,start:performance.now()},stopState=null;
function progress(){if(localPreview){const offset=localPreview.offset||0;let t=Math.min(PERIOD,motion.toTime(Math.max(0,localPreview.distance-offset))+(performance.now()-localPreview.start)/1000);let head=Math.min(LEN+SPAN,motion.toDistance(t)+offset);return {t:motion.toTime(head),head}}let t=(Date.now()/1000)%PERIOD;return {t,head:motion.toDistance(t)}}
function slotPos(i,head,out={}){
 const lane=i%LANES,row=Math.floor(i/LANES),phase=head*.045+i*.83,spread=(h('gap'+i)%1000)/1000-.5;
 const pack=((h('pack'+row)%1000)/1000-.5),stagger=[1.08,-.92,.43,-.35][lane]+.22*Math.sin(row*.19+lane*1.7);
 const offset=stagger+spread*.58+pack*.32+.13*Math.sin(head*.016+i*.91)+.06*Math.sin(phase);
 const drift=((h('lane'+i)%1000)/1000-.5)*.60+pack*.55+.12*Math.sin(head*.021+i*.57);
 const d=head-row*SPACING+offset,o=sample(d,1.5,out),a=sample(d-2.5),b=sample(d+2.5),dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1,wideA=sample(d-19),wideB=sample(d+19),uX=o.x-wideA.x,uZ=o.z-wideA.z,vX=wideB.x-o.x,vZ=wideB.z-o.z,curveCos=(uX*vX+uZ*vZ)/(Math.hypot(uX,uZ)*Math.hypot(vX,vZ)||1),laneFactor=Math.max(.59,Math.min(1,(curveCos+.05)**2)),side=(lane+drift-1.5)*1.85*laneFactor;o.dx=dx/len;o.dz=dz/len;o.x-=o.dz*side;o.z+=o.dx*side;o.angle=Math.atan2(-o.dx,-o.dz)+.012*Math.sin(phase);o.bank=motion.bank(d);return o
}
function zone(d){let name=MARKS[0].name;for(let m of MARKS)if(d>=m.distance)name=m.name;return name}
function updateUI(){ $('count').textContent='10.200 motos · '+(own?'evento':'teste aberto');$('status').textContent=own?'● Evento':'● Teste aberto';}
// Teste de visitação: não consulta, mostra ou altera inscrições.
function selectedSlot(){return focusSlot}
function setFocus(i){if(stopState)return;focusSlot=Math.max(0,Math.min(N-1,Math.round(i)));lastLOD=0;orbitYaw=0;orbitPitch=0;zoom=1;syncTour()}
function participant(i){return leaders[i]||(own&&i===guestSlot?own:null)||roster.get(i);}
function syncTour(){ $('tour-range').value=focusSlot;const p=participant(focusSlot);$('tour-position').textContent='Moto '+(focusSlot+1).toLocaleString('pt-BR')+' de 10.200 · seguindo '+(p?.handle||p?.name||MODELS[bikeType(focusSlot)]); }
$('tour-front').onclick=()=>setFocus(0);$('tour-middle').onclick=()=>setFocus(Math.floor(N/2));$('tour-end').onclick=()=>setFocus(N-1);$('tour-own').onclick=()=>setFocus(guestSlot);$('tour-range').oninput=e=>{$('tour-position').textContent='Moto '+(Number(e.target.value)+1).toLocaleString('pt-BR')+' de 10.200'};$('tour-range').onchange=e=>setFocus(Number(e.target.value));for(let m of MARKS)$('landmark-select').add(new Option(m.name,m.kind));if(!obs){$('landmark-select').value='beira';$('preview-note').textContent='Ensaio local: saída da Beira-Mar Norte.'}$('landmark-select').onchange=e=>{if(stopState)return;let mark=MARKS.find(x=>x.kind===e.target.value);localPreview=mark?{distance:Math.max(0,mark.distance-25+Math.floor(focusSlot/LANES)*SPACING),offset:Math.floor(focusSlot/LANES)*SPACING,start:performance.now()}:null;setFocus(focusSlot);$('preview-note').textContent=mark?'Prévia local do trecho · o passeio compartilhado continua independente.':'Percurso sincronizado pelo relógio do ensaio.';lastCaption=-1;};$('tour-prev').onclick=()=>setFocus(focusSlot-4);$('tour-next').onclick=()=>setFocus(focusSlot+4);
const mat=c=>new THREE.MeshToonMaterial({color:c});
const mats=new Map(); const M=c=>mats.get(c)|| (mats.set(c,mat(c)),mats.get(c));
function mesh(g,c,p,parent=scene){let m=new THREE.Mesh(g,M(c));m.position.set(...p);parent.add(m);return m}
function box(w,y,d,c,p,parent=scene){return mesh(new THREE.BoxGeometry(w,y,d),c,p,parent)}
function ball(x,y,z,c,p,parent){let a=mesh(new THREE.SphereGeometry(1,14,10),c,p,parent);a.scale.set(x,y,z);return a}
function beam(a,b,r,c,parent){let aa=new THREE.Vector3(...a),bb=new THREE.Vector3(...b),d=bb.clone().sub(aa);let o=mesh(new THREE.CylinderGeometry(r,r,d.length(),10),c,aa.clone().add(bb).multiplyScalar(.5).toArray(),parent);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o}

function loadModel(id){if(!models.has(id))models.set(id,loader.loadAsync('./assets/'+id+'.glb').then(g=>{const root=g.scene; const box3=new THREE.Box3().setFromObject(root); root.position.y-=box3.min.y;root.updateMatrixWorld(true);return root}).catch(e=>{console.error('Modelo',id,e);models.delete(id);throw e}));return models.get(id)}
const lods=new Map(),lodLoading=new Map();
function lodKey(id,opts={}){const trim=bikeTrim(opts);return trim?id+':'+trim:id}
function loadLOD(id,opts={}){const key=lodKey(id,opts);if(lods.has(key))return Promise.resolve(lods.get(key));if(lodLoading.has(key))return lodLoading.get(key);const promise=loadModel(id).then(root=>{const g=bikeLOD(root,id,opts),m=new THREE.InstancedMesh(g,fabricaMat,256);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.userData.lastUsed=performance.now();m.userData.cinemaRole='convoy';scene.add(m);cinema?.prepare(m);lods.set(key,m);return m}).catch(e=>{console.warn('Modelo distante',id,e);return null}).finally(()=>lodLoading.delete(key));lodLoading.set(key,promise);return promise}

function bikeType(i){return leaders[i]?.model||(i===guestSlot?guestModel:roster.get(i)?.model||ambientKeys[h(i)%ambientKeys.length])}
function bio(i){return i===guestSlot?guestLook:roster.get(i)||{};}
function bioKey(i){let o=bio(i);return [o.gender,o.helmet,o.color,o.passenger,o.passenger_helmet,bikeTrim(o)].join(':')}
function label(s){let cv=document.createElement('canvas');cv.width=1024;cv.height=160;let ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.strokeStyle='#17191e';ctx.lineWidth=12;ctx.font='bold 66px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeText(s,512,80,980);ctx.fillText(s,512,80,980);let a=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),depthTest:true}));a.scale.set(Math.min(4.0,Math.max(1.55,.115*s.length)),.36,1);a.position.y=2.35;return a}
function riderBody(g,id,opts={}){let {body,head,visor}=rider(id,false,opts),b=new THREE.Mesh(body,fabricaMat),q=new THREE.Mesh(head,fabricaMat);b.userData.cinemaRole='cloth';q.userData.cinemaRole='helmet';g.add(new THREE.Mesh(body,outlineMaterial),new THREE.Mesh(head,outlineMaterial),b,q);if(visor)g.add(new THREE.Mesh(visor,visorMaterial));if(opts.passenger&&opts.passenger!=='none'&&opts.passenger!==true){riderBody(g,id,{gender:opts.passenger,helmet:opts.passenger_helmet||'sl2',color:'252a30',passenger:true})}return q}
const mobile=matchMedia('(max-width: 760px)').matches, lowPower=mobile||((navigator.hardwareConcurrency||4)<=4);const matrix=new THREE.Matrix4(),quat=new THREE.Quaternion(),pos=new THREE.Vector3(),scale=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0),temp={};
const nameplates=new Map();
function updateNameplates(lo,hi,head,now){const wanted=new Set();for(let i=lo;i<hi;i++){if(stopState&&i===guestSlot)continue;const p=participant(i),name=p?.handle||p?.name;if(!name||(!riders.get(i)?.loaded&&!lods.has(bikeType(i))))continue;wanted.add(i);let v=nameplates.get(i);if(v&&v.name!==name){scene.remove(v.sprite);v.sprite.material.map.dispose();v.sprite.material.dispose();nameplates.delete(i);v=null}if(!v){const sprite=label(name);scene.add(sprite);v={name,sprite};nameplates.set(i,v)}const k=slotPos(i,head),a=moveState(i,now);v.sprite.position.set(k.x+k.dx*a.advance,(k.y||0)+nameplateHeight(bikeType(i))+.68*Math.sin(a.pitch),k.z+k.dz*a.advance)}for(const [i,v] of nameplates)if(!wanted.has(i)){scene.remove(v.sprite);v.sprite.material.map.dispose();v.sprite.material.dispose();nameplates.delete(i)}}
let low=[],surface=[],decor=[],kit=new Map(),look=new THREE.Vector3(),camGoal=new THREE.Vector3(),currentTarget=0,lastLOD=0;
function roadRibbon(start,end,width,color,y,offset=0,follow=true){
 const verts=[],inds=[];const n=Math.ceil((end-start)/5);for(let i=0;i<=n;i++){let d=start+(end-start)*i/n,p=sample(d),a=sample(d-2.5),b=sample(d+2.5),dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1,nx=-dz/len,nz=dx/len;for(let sign of [-1,1]){const side=offset+sign*width/2;verts.push(p.x+nx*side,y+(follow?p.y:0),p.z+nz*side)}if(i){let k=i*2;inds.push(k-2,k,k-1,k-1,k,k+1)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(inds);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));m.frustumCulled=false;if(color===0x62646a||color===0x64686b)m.userData.cinemaRole='road';if(color===0x489ab8||color===0x3e99bb)m.userData.cinemaRole='water';scene.add(m)
}
function inst(g,color,n){let a=new THREE.InstancedMesh(g,new THREE.MeshToonMaterial({color}),n);a.frustumCulled=false;a.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(a);return a}
const bankAxis=new THREE.Vector3(0,0,1),bankQuat=new THREE.Quaternion();
function place(m,i,p,y,sx,sy,sz,offset=0,bank=0){quat.setFromAxisAngle(Y,p.angle);if(bank)quat.multiply(bankQuat.setFromAxisAngle(bankAxis,bank));pos.set(p.x+p.dx*offset,y+(p.y||0),p.z+p.dz*offset);scale.set(sx,sy,sz);matrix.compose(pos,quat,scale);m.setMatrixAt(i,matrix)}
let hills,rockHills,streetPoles,streetWires;const crowd=[];
function scenery(){
 installLandmarks(scene,sample,LANDMARKS,MARKS,roadRibbon,motion.clear);installStops(scene,sample);for(let i=0;i<5;i++){let m=new THREE.InstancedMesh(spectatorGeometry(i),fabricaMat,80);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);crowd.push(m)}
 for(let kind of ['casa_sobrado','casa_terraco','loja_esquina','predio_apartamentos','casa_simples_b','ipe_amarelo','araucaria']){
  loader.loadAsync('./assets/fabrica/'+kind+'.glb').then(g=>{let geo=flatten(g.scene),m=new THREE.InstancedMesh(geo,fabricaMat,100);geo.computeBoundingBox();let b=geo.boundingBox;m.userData.footprint=Math.hypot(Math.max(Math.abs(b.min.x),Math.abs(b.max.x)),Math.max(Math.abs(b.min.z),Math.abs(b.max.z)));m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);kit.set(kind,m)}).catch(e=>console.warn('Cenário fábrica',kind,e))
 }
 streetPoles=inst(new THREE.BoxGeometry(.13,4.9,.13),0x8d8170,90);streetPoles.count=0;streetWires=inst(new THREE.BoxGeometry(.035,.035,14),0x282a2b,180);streetWires.count=0;hills=inst(new THREE.SphereGeometry(1,12,7),0x538359,180);hills.count=0;rockHills=inst(new THREE.SphereGeometry(1,9,6),0x74866b,64);rockHills.count=0;
 for(let mark of MARKS){let p=sample(mark.distance),g=new THREE.Group();g.position.set(p.x-p.dz*12,(p.y||0),p.z+p.dx*12);scene.add(g);let sign=label(mark.name);sign.scale.multiplyScalar(2.5);sign.position.y=5;g.add(sign)}
}
function profile(d){let p=MARKS[0];for(let m of MARKS)if(d>=m.distance)p=m;return p.kind}
function updateKit(d){
 let c=new Map();for(let [k,m] of kit)c.set(k,0);
 const base=Math.floor(d/14)*14,lim=lowPower?12:16;
 const urban=new Set(['beira','estreito','via','saojose','biguacu','tijucas','itapema','centrobc','bc','wheel']);
 const special=[LANDMARKS.prf,LANDMARKS.gov,LANDMARKS.tijucas,LANDMARKS.pedagio,LANDMARKS.bc];
 let hi=0,ri=0,pi=0,wi=0,cc=[0,0,0,0,0];
 for(let n=-lim;n<=lim;n++){
  let along=base+n*14,kind=profile(along),a=sample(along);if(along>LANDMARKS.bridgeStart-110&&along<LANDMARKS.bridgeEnd+110)continue;
  let close=special.some(x=>Math.abs(x-along)<38)||STOPS.some(x=>Math.abs(x.d-along)<35);
  for(let side of [-1,1]){
   if(((kind==='beira'||kind==='bc'||kind==='wheel')&&side===1)&&Math.round(along/14)%2!==0)continue;
   let seed=h(along+':'+side),isCity=urban.has(kind)&&Math.abs(along)>20&&(['beira','bc','wheel','estreito','centrobc','via'].includes(kind)||MARKS.some(m=>m.kind===kind&&Math.abs(m.distance-along)<320));
   if(isCity&&!close&&(a.y||0)<.35&&kind!=='beira'&&kind!=='bc'&&kind!=='wheel'&&side===-1){let dist=10.5,p={...a,x:a.x-a.dz*side*dist,z:a.z+a.dx*side*dist};if(streetPoles&&pi<90)place(streetPoles,pi++,p,2.45,1,1,1);if(streetWires&&wi<180){let q={...p,x:p.x+p.dx*7,z:p.z+p.dz*7};place(streetWires,wi++,q,4.55,1,1,1);place(streetWires,wi++,q,4.22,1,1,1)}}
   if(isCity&&!close&&(a.y||0)<.35){let choice=seed%5,m=crowd[choice];if(m&&cc[choice]<80){let dist=side===1?8.8:8.65,p={...a,x:a.x-a.dz*side*dist,z:a.z+a.dx*side*dist,angle:0};p.angle=spectatorFacing(p,a);if(motion.clear(p.x,p.z,6.9))place(m,cc[choice]++,p,.02,1,1,1);if(cc[choice]<80){let q={...p,x:p.x+p.dx*3.5-p.dz*side*.33,z:p.z+p.dz*3.5+p.dx*side*.33};q.angle=spectatorFacing(q,sample(along+3.5));if(motion.clear(q.x,q.z,6.9))place(m,cc[choice]++,q,.02,.88+(seed%4)*.06,.88+(seed%4)*.06,.88+(seed%4)*.06)}}}
   if(kind==='beira'||kind==='bc'||kind==='wheel')continue; // hand-modeled skyline instead
   if(isCity&&!close&&seed%4!==0){
    let kinds=(kind==='via'||kind==='saojose')?['loja_esquina','predio_apartamentos','casa_terraco']:['casa_sobrado','casa_terraco','loja_esquina','predio_apartamentos','casa_simples_b'];
    let name=kinds[seed%kinds.length],m=kit.get(name),offset=side===1?28:12;
    if(m){let i=c.get(name),sc=2.25+(seed%9)*.075,radius=(m.userData.footprint||2.5)*sc+1.0,dist=Math.max(offset+seed%5,10+radius)+(side===1&&along>=highwayStart&&along<=highwayEnd?8:0);
    for(let away=0;away<=32;away+=4){const k=dist+away,p={...a,x:a.x-a.dz*side*k,z:a.z+a.dx*side*k,angle:a.angle+side*Math.PI/2,y:0};if((a.y||0)<.35&&motion.clear(p.x,p.z,radius+9.6)){place(m,i,p,.02,sc,sc,sc);c.set(name,i+1);break}}
    }
   }
   if(!close&&(seed%3===0||!isCity&&seed%2===0)){
    let name=seed%3===0?'ipe_amarelo':'araucaria',m=kit.get(name);if(m){let i=c.get(name),dist=side===1?26:11,p={...a,x:a.x-a.dz*side*dist,z:a.z+a.dx*side*dist};if((a.y||0)<.4&&motion.clear(p.x,p.z,12)){place(m,i,p,.02,2.5,2.5,2.5);c.set(name,i+1)}}
   }
   // Consistent banks and forested Atlantic hills (stylized, not measured elevation).
   if(Math.round(along/14)%3===0&&!close&&(!isCity||kind==='itapema'||kind==='biguacu')){
    let dist=kind==='morro'?36:55,size=kind==='morro'?27:20,ht=kind==='morro'?20+(seed%15):8+(seed%13);
    let p={...a,x:a.x-a.dz*side*dist,z:a.z+a.dx*side*dist,y:0};if(hills&&hi<180)place(hills,hi++,p,-1,size,ht,size*1.5);
    if(kind==='morro'&&rockHills&&ri<64){let q={...a,x:a.x-a.dz*side*24,z:a.z+a.dx*side*24,y:0};place(rockHills,ri++,q,-1,8,9+(seed%8),16)}
   }
  }
 }
 for(let [k,m] of kit){m.count=c.get(k);m.instanceMatrix.needsUpdate=true}for(let i=0;i<crowd.length;i++){crowd[i].count=cc[i];crowd[i].instanceMatrix.needsUpdate=true}
 if(streetPoles){streetPoles.count=pi;streetPoles.instanceMatrix.needsUpdate=true}if(streetWires){streetWires.count=wi;streetWires.instanceMatrix.needsUpdate=true}if(hills){hills.count=hi;hills.instanceMatrix.needsUpdate=true}if(rockHills){rockHills.count=ri;rockHills.instanceMatrix.needsUpdate=true}
}
let dashes,posts,shadows;
function basicInst(g,color,n,opacity=1){let m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1}),n);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);return m}
function initRoadDetails(){
 dashes=basicInst(new THREE.BoxGeometry(.115,.018,2.3),0xe9e6da,300);
 posts=basicInst(new THREE.BoxGeometry(.16,.65,.15),0xf4f0e1,100);
 const g=new THREE.CircleGeometry(1,12);g.rotateX(-Math.PI/2);shadows=basicInst(g,0x10141a,256,.27);
}
function updateRoadDetails(d){let start=Math.floor(d/8)*8,count=0;for(let i=-20;i<=20;i++){let at=start+i*8;let p=sample(at);for(let side of [-2.6,2.6]){let q={...p,x:p.x-p.dz*side,z:p.z+p.dx*side};place(dashes,count++,q,.025,1,1,1)}}
 dashes.count=count;dashes.instanceMatrix.needsUpdate=true;count=0;const base=Math.floor(d/20)*20;for(let i=-8;i<=8;i++){let p=sample(base+i*20);for(let side of [-1,1]){let q={...p,x:p.x-p.dz*side*8.1,z:p.z+p.dx*side*8.1};place(posts,count++,q,.3,1,1,1)}}posts.count=count;posts.instanceMatrix.needsUpdate=true}
async function sceneInit(){scene=new THREE.Scene();scene.background=new THREE.Color(0xa1c4e6);scene.fog=new THREE.Fog(0xa1c4e6,75,lowPower?135:185);camera=new THREE.PerspectiveCamera(49,1,.35,lowPower?145:200);renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false,stencil:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,lowPower?1.55:1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.debug.onShaderError=(gl,program,vertex,fragment)=>{console.warn('Falha de shader',gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment));if(cinema?.mode!=='original')cinemaShaderError=true};$('view').prepend(renderer.domElement);renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;$('loading').textContent='Restaurando gráficos…';$('loading').hidden=false});renderer.domElement.addEventListener('webglcontextrestored',()=>{contextLost=false;$('loading').hidden=true});const hemisphere=new THREE.HemisphereLight(0xfff7e7,0x667c86,1.3);scene.add(hemisphere);let sun=new THREE.DirectionalLight(0xffefd0,1.7);sun.position.set(-40,60,30);scene.add(sun);const ground=new THREE.Mesh(new THREE.PlaneGeometry(140000,140000),new THREE.MeshBasicMaterial({color:0x83a778,side:THREE.DoubleSide}));ground.rotation.x=-Math.PI/2;ground.position.set(-8000,-.16,-10000);ground.frustumCulled=false;scene.add(ground);
roadRibbon(-SPAN-300,LEN+SPAN+300,18,0xd2cab5,-.035);roadRibbon(-SPAN-300,LEN+SPAN+300,13.3,0x62646a,.005);
roadRibbon(-SPAN-300,LEN+SPAN+300,.12,0xf2d66b,.018);
const hwy=MARKS.find(x=>x.kind==='via').distance;roadRibbon(hwy,MARKS.find(m=>m.kind==='centrobc').distance-600,8.2,0x64686b,.003,13.3);roadRibbon(hwy,MARKS.find(m=>m.kind==='centrobc').distance-600,.15,0xe7e4d9,.015,9.3);roadRibbon(hwy,MARKS.find(m=>m.kind==='centrobc').distance-600,.15,0xe7e4d9,.015,17.3);roadRibbon(hwy,MARKS.find(m=>m.kind==='centrobc').distance-600,.12,0xe8e8e2,.015,13.3);roadRibbon(-SPAN-300,LEN+SPAN+300,.12,0xe7e4d9,.018,-6.35);roadRibbon(-SPAN-300,LEN+SPAN+300,.12,0xe7e4d9,.018,6.35);
for(let m of MARKS.filter(m=>['estreito','via','saojose','biguacu','tijucas','itapema','centrobc'].includes(m.kind))){let a=Math.max(0,m.distance-280),b=m.distance+320;roadRibbon(a,b,2.2,0xd6d0c0,.018,-8.2);roadRibbon(a,b,2.2,0xd6d0c0,.018,8.2)}
initRoadDetails();scenery();cinema=createCinema(renderer,scene,sun,hemisphere,fabricaMat,outlineMaterial,{lowPower});$('graphics-select').disabled=false;
const resize=()=>{let v=$('view'),w=v.clientWidth,h=v.clientHeight;if(w<1||h<1)return;const old=renderer.getSize(new THREE.Vector2());if(old.x===w&&old.y===h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};resize();new ResizeObserver(resize).observe($('view'));
const first=await Promise.all([loadLOD('tenere'),loadLOD('cbr650'),loadLOD('titan')]);if(!first[0])throw Error('Não foi possível carregar as motos');for(let id of ambientKeys)if(!['tenere','cbr650','titan'].includes(id))loadLOD(id);detailWindow(focusSlot);syncTour();ready=true;updateStopUI('Parada virtual disponível durante o passeio.');if(localPreview&&localPreview.distance===(localPreview.offset||0))localPreview.start=performance.now();$('loading').hidden=true;animate(performance.now())}
async function detail(i){let p=participant(i),model=bikeType(i);let r={model,look:bioKey(i),g:new THREE.Group(),loaded:false,handle:p?.name||p?.handle};r.g.visible=false;r.g.rotation.order='YXZ';riders.set(i,r);scene.add(r.g);try{let original=await loadModel(model);if(riders.get(i)!==r)return;let m=detailBike(original,model,bio(i));r.g.add(m.g);r.wheels=m.wheels;r.head=riderBody(r.g,model,bio(i));cinema?.prepare(r.g);r.loaded=true}catch(e){console.warn('GLB',model,e)}}
function detailWindow(center){const range=lowPower?20:36;let start=Math.max(0,Math.min(N-range,Math.floor(center/LANES)*LANES-Math.floor(range/2))),end=Math.min(N,start+range),wanted=new Set();for(let i=start;i<end;i++){wanted.add(i);let r=riders.get(i),p=participant(i);if(r&&(r.handle!==(p?.name||p?.handle)||r.model!==bikeType(i)||r.look!==bioKey(i))){scene.remove(r.g);r.g.traverse(o=>{if(o.isSprite){o.material.map.dispose();o.material.dispose()}});riders.delete(i);r=null}if(!r)detail(i)}for(let [i,r] of riders)if(!wanted.has(i)){scene.remove(r.g);riders.delete(i);r.g.traverse(o=>{if(o.isSprite){o.material.map.dispose();o.material.dispose()}else if(o.isMesh&&o.material!==fabricaMat&&o.material!==outlineMaterial&&o.material!==visorMaterial&&o.material!==edgeMaterial&&!o.material.userData?.cinematicShared){o.material.dispose()}})}}
let orbitYaw=0,orbitPitch=0,zoom=1;function updateStopUI(text){
 let st=stopState;$('visit-stop').disabled=!!st||!ready;$('stop-controls').hidden=!st;
 $('stop-exit').disabled=!st||st.stage!=='parked'||!!st.walk;
 $('stop-fuel').disabled=!st||st.stage!=='walking'||!!st.walk;
 $('stop-snack').disabled=!st||st.stage!=='walking'||!!st.walk;
 $('stop-mount').disabled=!st||st.stage!=='walking'||!!st.walk;
 $('stop-return').disabled=!st||st.stage!=='parked'||!!st.walk;
 $('guest-bike').disabled=!!st||!!own;$('landmark-select').disabled=!!st;for(let id of ['tour-front','tour-middle','tour-end','tour-own','tour-range','tour-prev','tour-next','wheelie','boost','rev'])$(id).disabled=!!st;
 if(text)$('stop-status').textContent=text
}
async function visitStop(){
 if(!ready||fallbackMode||stopState)return;
 let d=progress().head-Math.floor(guestSlot/LANES)*SPACING,stop=STOPS.find(s=>s.d>d+5)||STOPS.at(-1);
 $('visit-stop').disabled=true;$('stop-status').textContent='Preparando a parada no posto…';
 try{let root=await loadModel(guestModel),p=stopPoints(stop,sample),bike=detailBike(root,guestModel,guestLook).g,seated=new THREE.Group();riderBody(seated,guestModel,{...guestLook,passenger:'none'});if(guestLook.passenger&&guestLook.passenger!=='none'){let back=new THREE.Group();riderBody(back,guestModel,{gender:guestLook.passenger,helmet:guestLook.passenger_helmet||'sl2',color:'252a30',passenger:true});bike.add(back)}
 bike.add(seated);cinema?.prepare(bike);bike.position.copy(p.park);bike.rotation.y=p.p.angle;scene.add(bike);
 let actor=standing(guestModel,guestLook);actor.g.position.copy(p.beside);actor.g.visible=false;scene.add(actor.g);
 localPreview={distance:stop.d+Math.floor(guestSlot/LANES)*SPACING,offset:Math.floor(guestSlot/LANES)*SPACING,start:performance.now()};setFocus(guestSlot);stopState={stop,p,bike,seated,actor,stage:'parked',walk:null,fuel:false,snack:false};activeMove=null;updateStopUI(stop.name+' · moto estacionada. Desça para explorar.');
 }catch(e){$('stop-status').textContent='Não foi possível preparar a parada. Tente novamente.';$('visit-stop').disabled=false;console.warn(e)}
}
$('visit-stop').onclick=visitStop;
$('stop-exit').onclick=()=>{if(!stopState||stopState.stage!=='parked')return;let s=stopState;s.stage='walking';s.seated.visible=false;s.actor.g.visible=true;s.actor.g.position.copy(s.p.beside);updateStopUI('Você desceu da moto. Escolha o que fazer no posto.')};
function walkTo(target,action){let s=stopState;if(!s||s.stage!=='walking'||s.walk)return;let from=s.actor.g.position.clone(),to=target.clone();s.walk={from,to,started:performance.now(),duration:Math.max(550,from.distanceTo(to)*500),action};updateStopUI(action==='fuel'?'Caminhando para a bomba…':action==='snack'?'Caminhando até a conveniência…':'Voltando à moto…')}
$('stop-fuel').onclick=()=>{if(stopState)walkTo(stopState.p.pump,'fuel')};$('stop-snack').onclick=()=>{if(stopState)walkTo(stopState.p.shop,'snack')};$('stop-mount').onclick=()=>{if(stopState)walkTo(stopState.p.beside,'mount')};
$('stop-return').onclick=()=>{if(!stopState||stopState.stage!=='parked')return;let s=stopState;scene.remove(s.bike,s.actor.g);stopState=null;setFocus(guestSlot);updateStopUI('Você retornou à sua moto no comboio.');$('landmark-select').value=MARKS.filter(m=>m.distance<=s.stop.d).at(-1)?.kind||'beira';$('preview-note').textContent='Ensaio local: retomada após a parada.';lastCaption=-1};
function tickStop(now){let s=stopState;if(!s)return;let w=s.walk;if(w){let t=Math.min(1,(now-w.started)/w.duration);s.actor.g.position.lerpVectors(w.from,w.to,t);let d=w.to.clone().sub(w.from);if(d.lengthSq()>.0001)s.actor.g.rotation.y=Math.atan2(-d.x,-d.z);for(let [i,l] of s.actor.legs.entries())l.rotation.x=.48*Math.sin(now*.016+i*Math.PI);if(t>=1){s.walk=null;for(let l of s.actor.legs)l.rotation.x=0;
 if(w.action==='fuel'){s.fuel=true;updateStopUI('Abastecimento concluído · tanque cheio (virtual).')}
 if(w.action==='snack'){s.snack=true;updateStopUI('Lanche virtual recebido na conveniência!')}
 if(w.action==='mount'){s.stage='parked';s.actor.g.visible=false;s.seated.visible=true;updateStopUI('Você subiu na moto. Pode retornar ao comboio.')}
 }}}
const camOffset=new THREE.Vector3(),trackCenter=new THREE.Vector3(),trackGoal=new THREE.Vector3();let renderSamples=0,renderSum=0,lastFrame=0,lastKitAt=-Infinity,lastCaption=-1,lastFocus=-1,lastHead=null,lastRoadAt=-Infinity;
function moveState(slot,now){if(!activeMove||activeMove.slot!==slot)return {pitch:0,advance:0,rev:0};const elapsed=(now-activeMove.start)/activeMove.duration;if(elapsed>=1){activeMove=null;return {pitch:0,advance:0,rev:0}}const curve=Math.sin(Math.PI*Math.max(0,elapsed));return {pitch:activeMove.kind==='wheelie'?.36*curve:0,advance:activeMove.kind==='boost'?1.15*curve:0,rev:activeMove.kind==='rev'?1:activeMove.kind==='boost'?curve:0}}
function animate(now=0){requestAnimationFrame(animate);if(!arenaActive||!ready||contextLost||now-lastFrame<(lowPower?40:30))return;const gap=now-lastFrame;const dt=Math.min(.10,Math.max(.016,gap/1000));lastFrame=now;let {t,head}=progress(),s=auto?(Math.floor(t/16)%4===3?2:0):shot,current=stopState?Math.max(0,Math.min(N-1,Math.round((head-stopState.stop.d)/SPACING)*LANES)):focusSlot,p=slotPos(current,head);if((!stopState&&current!==lastFocus)||now-lastLOD>(stopState?650:1000)){detailWindow(current);lastLOD=now}
for(let [i,r] of riders){let k=slotPos(i,head),action=moveState(i,now);r.g.visible=r.loaded&&!(stopState&&i===guestSlot);r.g.position.set(k.x+k.dx*action.advance,(k.y||0)+.016+.013*Math.sin(head*.54+i*1.7)+.68*Math.sin(action.pitch),k.z+k.dz*action.advance);r.g.rotation.y=k.angle;r.g.rotation.x=action.pitch;r.g.rotation.z=k.bank+.018*Math.sin(head*.018+i*1.13);for(let w of r.wheels||[])w.rotation.x=-(head+action.advance)/(w.userData.radius||.30)}
const count=new Map();for(let [id,m] of lods)count.set(id,0);const range=lowPower?52:96,lo=Math.max(0,current-range),hi=Math.min(N,current+range+1);for(let i=lo;i<hi;i++){if(riders.get(i)?.loaded||stopState&&i===guestSlot)continue;const id=bikeType(i),opts=bio(i),key=lodKey(id,opts);if(!lods.has(key))loadLOD(id,opts);let use=lods.has(key)?key:id,m=lods.get(use);if(!m)continue;m.userData.lastUsed=now;let j=count.get(use)||0;if(j>=256)continue;let k=slotPos(i,head,temp),a=moveState(i,now);k.x+=k.dx*a.advance;k.z+=k.dz*a.advance;place(m,j,k,.015,1,1,1,0,k.bank);count.set(use,j+1)}for(let [id,m] of lods){m.count=count.get(id)||0;m.instanceMatrix.needsUpdate=true;if(id.includes(':')&&m.count===0&&now-m.userData.lastUsed>45000){scene.remove(m);m.geometry.dispose();m.dispose();lods.delete(id)}}
updateNameplates(lo,hi,head,now);
const kitAt=Math.floor((head-Math.floor(current/LANES)*SPACING)/14);if(kitAt!==lastKitAt||frame%30===0){updateKit(head-Math.floor(current/LANES)*SPACING);lastKitAt=kitAt}
let nx=-p.dz,nz=p.dx,action=moveState(current,now);
if(s===0){camGoal.set(nx*10.9+p.dx*2.2,3.65,nz*10.9+p.dz*2.2)}
else if(s===1){camGoal.set(nx*5.4+p.dx*6.2,3.0,nz*5.4+p.dz*6.2)}
else if(s===2){camGoal.set(nx*8.2-p.dx*5.4,3.6,nz*8.2-p.dz*5.4)}
else{camGoal.set(nx*10,10,nz*10)}
camGoal.applyAxisAngle(Y,orbitYaw);camGoal.multiplyScalar(zoom);camGoal.y=Math.max(1.3,camGoal.y+orbitPitch);
trackGoal.set(p.x+p.dx*action.advance,(p.y||0)+.68*Math.sin(action.pitch),p.z+p.dz*action.advance);
if(frame++===0||current!==lastFocus||lastHead!==null&&Math.abs(head-lastHead)>400)camOffset.copy(camGoal);
else camOffset.lerp(camGoal,1-Math.exp(-dt*4.2));
trackCenter.copy(trackGoal);
lastHead=head;lastFocus=current;camera.position.set(trackCenter.x+camOffset.x,trackCenter.y+camOffset.y,trackCenter.z+camOffset.z);
look.set(trackCenter.x,trackCenter.y+1.22,trackCenter.z);camera.lookAt(look);
if(stopState){tickStop(now);let st=stopState,target=st.stage==='parked'?st.p.park:st.actor.g.position;let v=new THREE.Vector3(-4.2,2.8,5.8).applyAxisAngle(Y,st.p.p.angle+orbitYaw).multiplyScalar(zoom);camera.position.set(target.x+v.x,target.y+v.y,target.z+v.z);camera.lookAt(target.x,target.y+1.03,target.z)}
const roadAt=Math.floor((head-Math.floor(current/LANES)*SPACING)/8);if(roadAt!==lastRoadAt){updateRoadDetails(head-Math.floor(current/LANES)*SPACING);lastRoadAt=roadAt}
let si=0;for(let i=lo;i<hi&&si<256;i++){if(stopState&&i===guestSlot)continue;let k=slotPos(i,head,temp),a=moveState(i,now);k.x+=k.dx*a.advance;k.z+=k.dz*a.advance;place(shadows,si++,k,.028,.44,1,1.04)}shadows.count=si;shadows.instanceMatrix.needsUpdate=true;
if(Math.floor(t)!==lastCaption){lastCaption=Math.floor(t);$('shot').textContent=zone(Math.max(0,head-Math.floor(current/4)*SPACING))+' · '+Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+ (localPreview?' · prévia local':' / 40:00')}if(cinema){try{cinema.update(now,p,camera,riders,!stopState);cinema.render(camera);if(cinemaShaderError)throw Error('Shader incompatível')}catch(e){console.warn('Efeitos gráficos',e);cinemaShaderError=false;cinema.setMode('original');$('graphics-select').value='original';$('graphics-note').textContent='Efeitos incompatíveis com este aparelho. Original restaurado.';renderer.render(scene,camera)}}else renderer.render(scene,camera);
if(lowPower){renderSum+=Math.min(gap,150);renderSamples++;if(renderSamples>=60){const ratio=renderer.getPixelRatio(),avg=renderSum/renderSamples;if(cinema?.mode==='ultra'&&avg>100){$('graphics-select').value='cinema';cinema.setMode('cinema');$('graphics-note').textContent='Modo equilibrado para manter o movimento.';}const next=avg>65?Math.max(Math.min(devicePixelRatio||1,1.20),ratio-.10):avg<47?Math.min(devicePixelRatio||1,1.55,ratio+.05):ratio;if(Math.abs(next-ratio)>.03)renderer.setPixelRatio(next);renderSamples=0;renderSum=0}}}
function fallback(){fallbackMode=true;ready=false;$('graphics-select').disabled=true;$('graphics-note').textContent='Efeitos gráficos disponíveis apenas quando o 3D iniciar.';const v=$('view'),c=document.createElement('canvas');v.prepend(c);const ctx=c.getContext('2d');$('loading').hidden=true;for(let id of ['wheelie','boost','rev','selfie','visit-stop'])$(id).disabled=true;$('action-status').textContent='Modo mapa: neste aparelho, o WebGL não iniciou. A foto do mapa continua disponível.';let xs=ROUTE.map(p=>p[0]),zs=ROUTE.map(p=>p[1]),first=sample(-SPAN),last=sample(LEN+SPAN);xs.push(first.x,last.x);zs.push(first.z,last.z);let minx=Math.min(...xs),maxx=Math.max(...xs),minz=Math.min(...zs),maxz=Math.max(...zs);let prev=0;function draw(now=0){requestAnimationFrame(draw);if(now-prev<120)return;prev=now;let w=v.clientWidth,h=v.clientHeight;if(c.width!==w||c.height!==h){c.width=w;c.height=h}ctx.fillStyle='#263d41';ctx.fillRect(0,0,w,h);let sc=Math.min((w-55)/(maxx-minx),(h-120)/(maxz-minz)),X=x=>w/2+(x-(minx+maxx)/2)*sc,Z=z=>h/2+(z-(minz+maxz)/2)*sc;ctx.beginPath();ctx.moveTo(X(first.x),Z(first.z));for(let [x,z] of ROUTE)ctx.lineTo(X(x),Z(z));ctx.lineTo(X(last.x),Z(last.z));ctx.strokeStyle='#9cb8ae';ctx.lineWidth=5;ctx.stroke();const {t,head}=progress();ctx.fillStyle='#dcff70';for(let i=0;i<N;i++){let p=slotPos(i,head,temp);ctx.fillRect(X(p.x),Z(p.z),1.4,1.4)}ctx.font='bold 12px system-ui';ctx.fillStyle='#fff';for(let m of MARKS){let p=sample(m.distance);ctx.beginPath();ctx.arc(X(p.x),Z(p.z),3,0,Math.PI*2);ctx.fill();ctx.fillText(m.name.split(' · ')[0],X(p.x)+7,Z(p.z)-5)}for(let [i,p] of Object.entries(leaders)){let k=slotPos(Number(i),head);ctx.fillStyle='#ffb167';ctx.fillRect(X(k.x)-2,Z(k.z)-2,5,5);ctx.fillStyle='#fff';ctx.fillText(p.name,X(k.x)+6,Z(k.z)+6)}let focus=slotPos(focusSlot,head);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(X(focus.x),Z(focus.z),7,0,Math.PI*2);ctx.stroke();$('shot').textContent=zone(Math.min(LEN,head))+' · mapa 2D · '+Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+' / 40:00'}draw()}
$('graphics-select').onchange=e=>{if(!cinema||!ready){e.target.value='original';return}const requested=e.target.value;try{cinemaShaderError=false;let active=cinema.setMode(requested);e.target.value=active;$('graphics-note').textContent=active==='original'?(requested==='original'?'Visual NPR original.':'Este aparelho não conseguiu ativar o modo gráfico.') :active==='ultra'?'Experimental: reflexos planares na orla e efeitos mais fortes.':'PBR, sombras, iluminação ambiental e efeitos leves.'; }catch(err){console.warn('Gráficos',err);cinema.setMode('original');e.target.value='original';$('graphics-note').textContent='Modo original restaurado.';}};
const pointers=new Map();let lastPinch=0;const view=$('view');
view.addEventListener('pointerdown',e=>{if(obs)return;view.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});lastPinch=0});
view.addEventListener('pointermove',e=>{let prev=pointers.get(e.pointerId);if(!prev)return;let dx=e.clientX-prev.x,dy=e.clientY-prev.y;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){let [a,b]=pointers.values(),d=Math.hypot(a.x-b.x,a.y-b.y);if(lastPinch)zoom=Math.max(.48,Math.min(2.5,zoom*lastPinch/Math.max(10,d)));lastPinch=d;return}orbitYaw-=dx*.009;orbitPitch=Math.max(-4,Math.min(16,orbitPitch+dy*.045));if(auto){shot=Math.floor(progress().t/16)%4===3?2:0;auto=false}});
for(let evt of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(evt,e=>{pointers.delete(e.pointerId);lastPinch=0});
view.addEventListener('wheel',e=>{if(obs)return;e.preventDefault();zoom=Math.max(.48,Math.min(2.5,zoom*Math.exp(e.deltaY*.001)));},{passive:false});
$('camera').onclick=()=>{orbitYaw=orbitPitch=0;zoom=1;shot=(auto?Math.floor(progress().t/12)%4:shot)+1;shot%=4;auto=false};
$('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.querySelector('.visual').requestFullscreen?.()};
let audioCtx,osc,gain,filter,soundTimer;
async function enableMotor(){if(!audioCtx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audioCtx=new AC();osc=audioCtx.createOscillator();osc.type='sawtooth';filter=audioCtx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=180;gain=audioCtx.createGain();gain.gain.value=.035;osc.connect(filter);filter.connect(gain).connect(audioCtx.destination);osc.frequency.value=59;osc.start();soundTimer=setInterval(()=>{if(audioCtx.state!=='running')return;let a=moveState(guestSlot,performance.now()),rev=a.rev,cut=activeMove?.kind==='rev'?(Math.sin(Date.now()/45)>.05?1:0):1;osc.frequency.setTargetAtTime(55+8*Math.sin(Date.now()/670)+rev*125*cut,audioCtx.currentTime,.025);filter.frequency.setTargetAtTime(180+rev*620,audioCtx.currentTime,.035);gain.gain.setTargetAtTime(.032+rev*.033*cut,audioCtx.currentTime,.04)},70)}if(audioCtx.state!=='running')await audioCtx.resume();$('motor').textContent='Silenciar motores'}
async function sound(){try{if(audioCtx?.state==='running'){await audioCtx.suspend();$('motor').textContent='Ativar motores'}else await enableMotor()}catch(e){console.warn('Áudio',e)}}
function startMove(kind){if(stopState||!ready||fallbackMode||contextLost){$('action-status').textContent='Aguarde a arena 3D carregar.';return}const now=performance.now();if(now-lastActionAt<250)return;if(focusSlot!==guestSlot)setFocus(guestSlot);lastActionAt=now;activeMove={kind,slot:guestSlot,start:now,duration:kind==='wheelie'?1900:kind==='boost'?2000:1500};const names={wheelie:'Empinando!',boost:'Acelerando!',rev:'Cortando de giro!'};$('action-status').textContent=names[kind]+(own?'':' · teste local');if(kind!=='wheelie')enableMotor().catch(console.warn);setTimeout(()=>{if(lastActionAt===now)$('action-status').textContent=own?'Sua moto está no comboio.':'Você está no modo de teste.'},2100)}
for(let [id,kind] of [['wheelie','wheelie'],['boost','boost'],['rev','rev']])$(id).onclick=()=>startMove(kind);
function capture(selfie=false){const source=$('view').querySelector('canvas');if(!source||(!fallbackMode&&!ready)||contextLost){$('action-status').textContent='Aguarde a imagem carregar.';return}if(selfie&&fallbackMode){$('action-status').textContent='Selfie disponível apenas no 3D.';return}try{
 if(renderer&&!fallbackMode){if(selfie&&!stopState){let {head}=progress(),i=focusSlot,p=slotPos(i,head),cam=camera.clone();cam.position.set(p.x+p.dx*3.25-p.dz*1.75,(p.y||0)+2.15,p.z+p.dz*3.25+p.dx*1.75);cam.lookAt(p.x,(p.y||0)+1.34,p.z);cinema?cinema.render(cam):renderer.render(scene,cam)}else cinema?cinema.render(camera):renderer.render(scene,camera)}
 const cv=document.createElement('canvas');cv.width=source.width;cv.height=source.height;const ctx=cv.getContext('2d');ctx.drawImage(source,0,0);let font=Math.max(12,cv.width*.034);ctx.font='bold '+font+'px system-ui';ctx.textAlign='left';ctx.textBaseline='bottom';ctx.lineWidth=font*.14;ctx.strokeStyle='#101417';ctx.fillStyle='#fff';const title='ROLÊ DA VIRADA';ctx.strokeText(title,cv.width*.045,cv.height*.96,cv.width*.91);ctx.fillText(title,cv.width*.045,cv.height*.96,cv.width*.91);
 if(renderer&&!fallbackMode&&selfie){if(cinema)cinema.render(camera);else renderer.render(scene,camera)}
 if(photoURL)URL.revokeObjectURL(photoURL);cv.toBlob(blob=>{if(!blob)return;photoFile=new File([blob],'role-da-virada.png',{type:'image/png'});photoURL=URL.createObjectURL(blob);$('photo-preview').src=photoURL;$('photo-save').href=photoURL;$('photo-save').download='role-da-virada-'+Date.now()+'.png';$('photo-dialog').showModal?.();$('action-status').textContent='Foto pronta para salvar!'},'image/png')
 }catch(e){console.error(e);$('action-status').textContent='Não foi possível capturar a foto. Tente novamente.'}}
$('guest-bike').onchange=async()=>{if(own)return;const id=$('guest-bike').value;if(!Object.hasOwn(MODELS,id))return;if(!ready||fallbackMode){guestModel=id;setFocus(guestSlot);return}$('action-status').textContent='Preparando '+MODELS[id]+'…';const model=await loadLOD(id);if(!model){$('action-status').textContent='Não foi possível carregar essa moto.';return}if($('guest-bike').value!==id||own)return;guestModel=id;setFocus(guestSlot);$('action-status').textContent='Tudo pronto! Você está pilotando sem cadastro.'};
let photoFile;const shareCaption='Olha minha foto no Rolê da Virada! 🏍️ @a_rysousa #RoledaVirada';
$('photo-copy').onclick=async()=>{try{await navigator.clipboard.writeText(shareCaption);$('share-status').textContent='Legenda copiada! Cole na publicação e marque @a_rysousa.'}catch{$('share-status').textContent='Copie a legenda no campo acima.'}};
$('photo-share').onclick=async()=>{if(!photoFile)return;try{if(navigator.canShare?.({files:[photoFile]})&&navigator.share){await navigator.share({files:[photoFile],text:shareCaption});$('share-status').textContent='Se escolheu o Instagram, confirme a publicação e confira a marcação.'}else{$('share-status').textContent='Salve a foto, copie a legenda e abra o Instagram.'}}catch(e){if(e.name!=='AbortError')$('share-status').textContent='Compartilhamento indisponível. Salve a foto e copie a legenda.'}};
$('photo').onclick=()=>capture(false);$('selfie').onclick=()=>capture(true);$('photo-close').onclick=()=>$('photo-dialog').close();$('motor').onclick=sound;
window.addEventListener('keydown',e=>{if(!arenaActive||e.target.matches('input,select')||e.repeat)return;const k=e.key.toLowerCase();if(k==='m')sound();if(k==='c')$('camera').click();if(k==='f')$('fullscreen').click();if(k==='e')startMove('wheelie');if(k==='a')startMove('boost');if(k==='r')startMove('rev');if(k==='p')capture()});
initPanel({onEnter(o,asAdmin){
 arenaActive=true;if(asAdmin&&obs)document.body.classList.add('obs');guestLook={...o};guestModel=o.model||'titan';own=o.handle?o:null;if(Number.isInteger(o.slot)){guestSlot=o.slot;localPreview=null}else if(!sceneStarting)localPreview=obs?null:{distance:Math.floor(guestSlot/LANES)*SPACING,offset:Math.floor(guestSlot/LANES)*SPACING,start:performance.now()};
 $('guest-bike').value=guestModel;$('guest-bike').disabled=!!own;focusSlot=asAdmin&&obs?0:guestSlot;lastLOD=0;lastFocus=-1;syncTour();updateUI();
 if(!sceneStarting){sceneStarting=true;sceneInit().catch(e=>{console.error(e);renderer?.domElement.remove();fallback()})}else if(ready){detailWindow(focusSlot);setFocus(focusSlot)}
 },onClose(){arenaActive=false;if(audioCtx?.state==='running')audioCtx.suspend().catch(()=>{});if(document.fullscreenElement)document.exitFullscreen?.()},onRoster(rows){for(let o of rows)roster.set(o.slot,o);lastLOD=0;syncTour();}},MODELS,obs);
