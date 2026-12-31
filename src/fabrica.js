import {isNpr,nprInfo,nprPalette,paletteTexture,originalAssembly,originalPilot,nprExtras} from './npr-original.js';
import {uploadedModels} from './new-models.js';
import {teamShirt,jerseyColor} from './team-shirts.js';
// Port of the supplied Fabrica-Role-3D-Projeto render.py (rider, variants, palette).
import * as T from 'three';
import {force2Color} from './force2-paint.js';
import {revisedFinish} from './finish-tuned.js';
import {realSources,isImported,importedGeometry,importedAxles,importedBody,nativeAssemblyGeometry} from './mesh-catalog.js?v=malhas3';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const variants = {
 atv:["cfd4d5","eac49d","397e56","3c536f","252a30",true],repsol93:["ed591b","eac49d","30343b","333b45","ed4537",true],
 titan:['296dd4','eac49d','39b4cb','4e86d8','faf3e5',true],bros:['f5eee1','e7b888','ecae36','448bce','eda92c',true],
 ybr:['2370ba','c98e65','e64033','396fa9','285daa',true],crosser:['f0a32f','d99a65','2d80c9','3d7fca','f5a52e',true],
 cb300:['e8e8e2','d5a16e','d84246','386eac','f5f0e7',true],pop:['edebe7','eab780','28aea6','448ace','f4f0e5',true],
 lander:['2378c7','c99666','2867b1','3b81c4','1e5fa8',true],biz:['d93f37','d9a875','efad32','427bc0','f7bc34',true],
 cbr650:['2777d4','e5b98e','397e56','4777bb','252e38',true], s1000:['2d83d9','cd9063','cf6138','343948','2b3b50',true],
 cf400:['169caa','dfab78','414b52','3b5672','323c46',true],tenere:['3489e6','eac29a','262d35','4f85d2','397ee0',true],
 africa:['ed9d37','e8ba87','367b58','4269a7','4197dd',true],xre:['b6a16b','ba825b','535b45','455770','373a37',true],
 cb500x:['4b746a','e3b07d','596a78','354660','484b4c',true],
 moped:['33373d','eac49d','e6a92d','4e86d8','faf3e5',true],touring3d:['999da4','e3b07d','397e56','354660','484b4c',true],sport3d:['2777d4','e5b98e','e64033','4777bb','252e38',true],cross3d:['e99d20','d99a65','2d80c9','3d7fca','f5a52e',true],scooter3d:['e8af42','eab780','28aea6','448ace','f4f0e5',true],cg125:['b83e31','eac49d','3d7fca','448ace','f4f0e5',true],hayabusa:['a2abb4','e5b98e','414b52','4777bb','252e38',true],delivery:['d43c32','d5a16e','d84246','386eac','f5f0e7',true]
};
for(const [id,m] of Object.entries(uploadedModels))variants[id]=[m.finish.paint,"eac49d","397eaa","3b5672","286cdf",true];
for(const [id,m] of Object.entries(nprInfo)){const color=new T.Color(...nprPalette[m.paint][1].slice(0,3));variants[id]=[color.getHexString(),'eac49d','397eaa','3b5672','286cdf',true];}
const defaultV=variants.titan, cache=new Map();
const spokeModels=new Set(['moped','titan150','ml125','z50','cross3d','titanclassic','titan','ybr','pop','bros','crosser','lander','tenere','africa','xre','cg125','delivery','crossnew','tenere250','bonneville','yamaharetro']);
const sport=new Set(['panigale','s1000','cbr650','hayabusa']),trail=new Set(['bros','crosser','lander','xre','tenere','africa','cb500x']);
// Heights sampled directly from the Seat meshes of all fifteen original GLB models.
// [pilot seat upper surface, pillion upper surface, modest riding lean].
const seats={atv:[.94,.97,.01],repsol93:[.85,.91,.23],crossnew:[0.94, 0.975, 0.025],diavel:[0.8, 0.8350000000000001, 0.025],mt25:[0.81, 0.8450000000000001, 0.025],yamaharetro:[0.87, 0.905, 0.025],bonneville:[0.81, 0.8450000000000001, 0.025],z1000:[0.86, 0.895, 0.1],tenere250:[0.94, 0.975, 0.025],zh2:[0.86, 0.895, 0.1],yamahanaked:[0.84, 0.875, 0.025],africa:[.964,.945,.035],biz:[.829,.798,0],bros:[.899,.875,.015],cb300:[.880,.872,.045],cb500x:[.894,.872,.035],cbr650:[.880,.916,.12],cf400:[.870,.862,.075],crosser:[.929,.906,.015],lander:[.949,.927,.015],pop:[.819,.789,0],s1000:[.900,.936,.15],tenere:[.994,.974,.02],titan:[.818,.859,.025],xre:[.914,.947,.025],ybr:[.829,.800,0],moped:[1.08,1.18,.02],touring3d:[.95,.98,.03],sport3d:[.94,1.10,.13],cross3d:[.98,1.07,.02],scooter3d:[.99,1.10,.00],cg125:[.829,.80,.01],hayabusa:[.90,.936,.16],delivery:[.864,.838,.01]};
for(const [id,m] of Object.entries(uploadedModels))seats[id]=m.seat;for(const [id,m] of Object.entries(nprInfo))seats[id]=m.seat;
export function seatedPose(id,pillion=false){const [pilot,back,lean]=seats[id]||seats.titan;const surface=pillion?back:pilot;return {surface,hipY:surface+.095,hipZ:(nprInfo[id]||uploadedModels[id])?.seatZ?.[pillion?1:0]??(pillion?({moped:.81,scooter3d:.66,sport3d:.75,touring3d:.70,cross3d:.77}[id]??.72):.25),lean:pillion?-.10:lean}}
export function nameplateHeight(id,opts={}){const a=seatedPose(id);return Math.max(2.24,a.hipY+1.28)}


// Coordinates of the original GLB steering nodes, in source-model units.
const steeringPos={atv:[1.1,-.37],repsol93:[1.01,-.64],crossnew:[1.12, -0.57],diavel:[0.99, -0.57],mt25:[1.0, -0.57],yamaharetro:[1.02, -0.57],bonneville:[1.0, -0.57],z1000:[1.04, -0.57],tenere250:[1.12, -0.57],zh2:[1.02, -0.57],yamahanaked:[1.02, -0.57],africa:[1.09,-.71],biz:[.955,-.52],bros:[1.025,-.60],cb300:[1,-.59],cb500x:[1.02,-.63],cbr650:[1,-.62],cf400:[.99,-.59],crosser:[1.055,-.61],lander:[1.075,-.64],pop:[.945,-.53],s1000:[1.02,-.65],tenere:[1.12,-.68],titan:[1.085,-.55],xre:[1.17,-.55],ybr:[.955,-.54],moped:[1.27,-.55],touring3d:[1.20,-.57],sport3d:[.98,-.53],cross3d:[1.18,-.48],scooter3d:[1.22,-.62],cg125:[.955,-.54],hayabusa:[1.02,-.65],delivery:[.99,-.57]};
// Grip centres measured in the actual imported mesh's coordinates.
const measuredGrips={s1000:[.295,.895,-.425],repsol93:[.31,.86,-.49],africa:[.385,1.10,-.255],moped:[.435,1.525,-.40],bonneville:[.325,.98,-.27],yamahanaked:[.305,1.085,-.36],mt25:[.30,1.012,-.39],tenere250:[.33,1.205,-.245],lander:[.39,1.28,-.25]};
for(const [id,m] of Object.entries(uploadedModels))measuredGrips[id]=m.grip;for(const [id,m] of Object.entries(nprInfo)){measuredGrips[id]=m.grip;steeringPos[id]=[m.grip[1]-.07,m.grip[2]-.14];}
export function gripTarget(id,side){const m=measuredGrips[id];if(m)return [side*m[0],m[1]+.025,m[2]];const [y,z]=steeringPos[id]||steeringPos.titan;return [side*(id==="atv"?.40:.319),y+.07,z+.14]}
// Contact positions in world-space, shared by pose and procedural footrest geometry.
export function footContact(id,side,pillion=false){
 const measured=(nprInfo[id]||uploadedModels[id])?.foot?.[pillion?1:0];if(measured)return [side*measured[0],measured[1],measured[2]];
 const sports=sport.has(id)||id==='sport3d'||id==='repsol93',scooter=['scooter3d','biz'].includes(id);
 if(id==='atv')return [side*.36,.36,.10];
 if(id==='moped')return pillion?[side*.26,.43,.65]:[side*.23,.38,.02];
 if(scooter)return pillion?[side*(id==='scooter3d'?.36:.26),.44,.54]:[side*.23,.37,-.20];
 if(isImported(id))return pillion?[side*(sports?.25:.28),sports?.59:.48,.55]:[side*(sports?.24:.25),sports?.48:.42,sports?.30:.08];
 return pillion?[side*.26,.48,.53]:[side*.24,.412,.04];
}
function rgb(h){return new T.Color('#'+h)}
function colored(g,c){let a=g.index?g.toNonIndexed():g;let col=new Float32Array(a.attributes.position.count*3);for(let i=0;i<col.length;i+=3){col[i]=c.r;col[i+1]=c.g;col[i+2]=c.b}const b=new T.BufferGeometry();b.setAttribute('position',a.attributes.position.clone());b.setAttribute('normal',a.attributes.normal.clone());b.setAttribute('color',new T.BufferAttribute(col,3));if(a!==g)a.dispose();return b}
function geometry(parts){return mergeGeometries(parts,false)}
function jerseyGeometry(g,jersey){
 const a=g.index?g.toNonIndexed():g,at=a.attributes.position,c=new Float32Array(at.count*3),palette=new Map();
 for(let i=0;i<at.count;i+=3){const x=(at.getX(i)+at.getX(i+1)+at.getX(i+2))/3,y=(at.getY(i)+at.getY(i+1)+at.getY(i+2))/3,hex=jerseyColor(jersey,x,y);if(!palette.has(hex))palette.set(hex,rgb(hex));const col=palette.get(hex);for(let j=0;j<3;j++){const k=(i+j)*3;c[k]=col.r;c[k+1]=col.g;c[k+2]=col.b;}}
 const b=new T.BufferGeometry();b.setAttribute('position',at.clone());b.setAttribute('normal',a.attributes.normal.clone());b.setAttribute('color',new T.BufferAttribute(c,3));if(a!==g)a.dispose();return b;
}
export function rider(id, low=false, opts={}){
 const srcLook=opts.appearance||{};
 if(isNpr(id)&&opts.passenger!==true&&(!opts.passenger||opts.passenger==='none')&&(!opts.gender||opts.gender==='male')&&(!opts.helmet||opts.helmet==='sl2'||opts.helmet==='auto')&&!opts.wave&&!opts.selfie&&!opts.standing&&(!srcLook.top||srcLook.top==='jacket')&&(!srcLook.top_color||srcLook.top_color==='default')&&(!srcLook.bottom||srcLook.bottom==='jeans')&&(!srcLook.accessory||srcLook.accessory==='none')){
  const actual=originalPilot(id,opts);if(actual)return actual;
 }

 const kind=opts.helmet||'auto',gender=opts.gender||'male',passenger=opts.passenger===true,color=opts.color||'',look=opts.appearance||{},prefix=passenger?'passenger_':'',pick=k=>look[prefix+k],key=[id,low,kind,gender,passenger,color,!!opts.wave,opts.selfie,!!opts.standing,JSON.stringify(look)].join(':');if(cache.has(key))return cache.get(key);
 const [,skin,baseShirt,basePants,hair,helmet]=variants[id]||defaultV;const safe=(x,d)=>/^[0-9a-f]{6}$/.test(x||'')?x:d,shirt=safe(pick('top_color'),passenger?(gender==='female'?'ad536b':'d17635'):baseShirt),bottom=pick('bottom')||(passenger&&gender==='female'?'legging':'jeans'),pants=bottom==='legging'?'20242c':bottom==='short'?'303842':basePants,top=pick('top')||'jacket',shoe=pick('shoes')==='boots'?'17191d':'303743',design=pick('helmet_design')||['stripe','solid','bolt'][Object.keys(variants).indexOf(id)%3];
 const jersey=teamShirt(top),bare=top==='shirtless',sportTop=bare&&gender==='female',shortSleeves=top==='tee'||!!jersey||bare,jerseyBase=jersey?.colors[0]||shirt,upperColor=bare?(sportTop?shirt:skin):jerseyBase;
 const body=[],head=[];let a=body,visorGeometry=null;
 const fitted=seatedPose(id,passenger),pilot=seatedPose(id),closePillion=passenger&&gender==='female';
 // Keep the hips on the pillion saddle and tip the upper body modestly back.
 // Compact saddles need extra separation: the helmet never sits inside the pilot.
 const compact=passenger&&fitted.hipZ-pilot.hipZ<.42;
 if(passenger&&!opts.standing)fitted.hipZ+=compact?.095:.055;
 const seatY=fitted.hipY-.84,seatZ=fitted.hipZ-.25,leanAngle=passenger&&!opts.standing?(compact?-.40:-.30):fitted.lean,neckZ=passenger?(compact?.19:.165):.13,headZ=neckZ-.045;
 // Fit palms and boots to the actual grip and footrest after the riding-pose transform.
 const local=(v)=>{let q=new T.Vector3(...v);q.sub(new T.Vector3(0,.84+seatY,.25+seatZ));q.applyAxisAngle(new T.Vector3(1,0,0),leanAngle);q.add(new T.Vector3(0,.84,.25));return q.toArray()};
 function ball(x,y,z,rx,ry,rz,c,hemi=false){const g=new T.SphereGeometry(1,low?10:16,low?6:10,0,Math.PI*2,0,hemi?Math.PI/2:Math.PI);g.scale(rx,ry,rz);g.translate(x,y,z);a.push(colored(g,rgb(c)));g.dispose()}
 function jerseyTorso(){
 const rings=[[.84,.135,.115,.24],[.90,.164,.124,.21],[1.02,.183,.135,.175],[1.12,.202,.144,.15],[1.20,.214,.127,passenger?.16:.13],[1.25,.177,.106,passenger?.165:.12],[1.285,.092,.083,neckZ]],verts=[],idx=[],n=low?24:44;
 // One tailored mesh, with evenly subdivided bands for clean jersey patterns.
 const samples=[];for(let i=0;i<rings.length-1;i++){const A=rings[i],B=rings[i+1],steps=Math.max(1,Math.ceil((B[0]-A[0])/(low?.025:.012)));for(let j=0;j<steps;j++)samples.push(A.map((v,k)=>v+(B[k]-v)*j/steps))}samples.push(rings.at(-1));
 for(let j=0;j<samples.length;j++){const [y,rx,rz,z]=samples[j];for(let i=0;i<=n;i++){const t=i/n*Math.PI*2;verts.push(Math.sin(t)*rx*(gender==='female'?.91:1),y,z-Math.cos(t)*rz);if(j>0&&i>0){let k=j*(n+1)+i;idx.push(k-n-2,k-1,k,k-n-2,k,k-n-1)}}}
 const mesh=new T.BufferGeometry();mesh.setAttribute('position',new T.Float32BufferAttribute(verts,3));mesh.setIndex(idx);mesh.computeVertexNormals();a.push(jerseyGeometry(mesh,jersey));mesh.dispose();
 const collar=new T.TorusGeometry(.087,.018,6,low?12:24);collar.rotateX(Math.PI/2);collar.translate(0,1.27,neckZ);a.push(colored(collar,rgb(jersey.trim)));collar.dispose();
 if(!low){const badge=new T.SphereGeometry(1,10,6).scale(.037,.047,.008);badge.translate(-.105,1.19,-.002);a.push(colored(badge,rgb(jersey.trim)));badge.dispose();box(-.105,1.19,-.012,.039,.009,.008,jersey.colors[0]);}
 }
 function box(x,y,z,sx,sy,sz,c){let g=new T.BoxGeometry(sx,sy,sz);g.translate(x,y,z);a.push(colored(g,rgb(c)));g.dispose()}
 function limb(x,y,r,c,rEnd=r){let aa=new T.Vector3(...x),bb=new T.Vector3(...y),v=bb.clone().sub(aa),g=new T.CylinderGeometry(rEnd,r,v.length(),low?7:10);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));g.translate(...aa.add(bb).multiplyScalar(.5).toArray());a.push(colored(g,rgb(c)));g.dispose()}
 ball(0,.84,.25,closePillion?.145:.166,.103,closePillion?.13:.145,pants);
 if(jersey){jerseyTorso()}
 else {ball(0,1.063,closePillion?.18:.17,gender==='female'?.177:.201,.228,.132,bare?skin:shirt);ball(0,1.165,closePillion?.16:.145,gender==='female'?.195:.219,.135,.135,upperColor);}

 limb([0,1.235,neckZ],[0,1.39,neckZ-.03],.077,skin,.074);
 // Solid colored upper body with contrasting cuffs, matching the approved videos.
 for(let s of [-1,1]){
 let sh=[s*.205,1.20,closePillion?.12:.13],el=closePillion?[s*.31,1.025,-.105]:[s*.285,1.025,-.105],ha=local(passenger?[s*.225,seatedPose(id).hipY+.245,seatedPose(id).hipZ+.045]:gripTarget(id,s));
 // Adapt elbow to genuine bar height; the motorized bicycle has tall ape-hangers
 // and the sport-bike clip-ons sit much lower than a trail-bike handlebar.
 if(!passenger){el=[s*Math.max(.24,Math.min(.36,(Math.abs(sh[0])+Math.abs(ha[0]))*.5+.03)),(sh[1]+ha[1])*.5-.085,(sh[2]+ha[2])*.5+.035];}
 if((opts.wave||opts.selfie)&&!passenger&&s===-1){el=[-.39,1.32,.075];ha=[-.48,1.57,.02]}
 ball(...sh,.095,.103,.097,bare?skin:jerseyBase);
 if(jersey){let mid=sh.map((v,i)=>v+(el[i]-v)*.69),band=sh.map((v,i)=>v+(el[i]-v)*.58);limb(sh,band,.080,jerseyBase,.075);limb(band,mid,.077,jersey.trim,.074);limb(mid,el,.067,skin,.066);ball(...el,.070,.073,.070,skin);}else{limb(sh,el,.080,bare?skin:shirt,.067);ball(...el,.070,.073,.070,bare?skin:shirt);}
 limb(el,ha,.067,shortSleeves?skin:shirt,.048);
 ball(...ha,.053,.048,.049,skin);
 if(!low){const wrist=el.map((v,i)=>ha[i]+(v-ha[i])*.14);limb(wrist,ha,.046,shortSleeves?skin:'30363c',.044);
 if(!opts.selfie&&!opts.wave){
  ball(ha[0]-s*.032,ha[1]-.012,ha[2]-.018,.021,.029,.023,skin);
  for(let k=0;k<4;k++){const x=ha[0]+s*(k-1.5)*.020;ball(x,ha[1]-.024,ha[2]-.023,.012,.022,.023,skin);}
 }}
 if(opts.selfie&&!passenger&&s===-1){const [x,y,z]=ha;limb([x-.045,y+.018,z],[x-.145,y+.055,z],.023,skin);limb([x+.03,y+.045,z],[x+.105,y+.13,z],.021,skin);if(opts.selfie==='peace')limb([x-.012,y+.05,z],[x-.014,y+.16,z],.022,skin);}if(!shortSleeves)limb(el,el.map((v,i)=>v+(ha[i]-v)*.24),.078,shirt);
 const contact=footContact(id,s,passenger);
 let hip=[s*.115,.85,.25],knee=local([s*(passenger?.255:['biz','scooter3d'].includes(id)?.25:.23),fitted.hipY-.23,passenger?fitted.hipZ-.19:['biz','scooter3d'].includes(id)?-.29:-.11]),ank=local([contact[0],contact[1]+.091,contact[2]+.055]);
 if(bottom==='short'){let mid=hip.map((v,i)=>v+(knee[i]-v)*.38);limb(hip,mid,.094,pants);limb(mid,knee,.079,skin);ball(...knee,.083,.080,.077,skin);limb(knee,ank,.065,skin)}else{limb(hip,knee,bottom==='legging'?.080:.094,pants);ball(...knee,.086,.086,.08,pants);limb(knee,ank,.073,pants,.052)}
 // Shoe constructed from the same world-space contact point; sole stays level even when leaning.
 const footStart=body.length;ball(contact[0],contact[1]+.048,contact[2]-.025,.071,.052,.122,shoe);
 ball(contact[0],contact[1]+.014,contact[2]-.025,.073,.014,.124,pick('shoes')==='boots'?'22252b':'c7c8c3');
 if(!low&&pick('shoes')!=='boots')for(let j=0;j<2;j++)box(contact[0],contact[1]+.091,contact[2]-.031+j*.024,.073,.009,.010,'d1d4d5');
 for(let j=footStart;j<body.length;j++){body[j].translate(0,-fitted.hipY,-fitted.hipZ);body[j].rotateX(leanAngle);body[j].translate(0,.84,.25)}
 
 }
 if(top==='hoodie')ball(0,1.23,.275,.135,.125,.092,shirt);
 if(top==='jacket'){box(0,1.08,.037,.014,.26,.015,'33373b');ball(0,1.24,.12,.11,.045,.10,shirt);
 if(!low)for(const side of [-1,1]){box(side*.092,1.045,.044,.068,.012,.012,'33373b');box(side*.076,1.177,.036,.040,.012,.011,'9ea8a9');}}
 
 a=head;
 // Curved, true 3D motorcycle helmets. No flat face-frame or TV-like box:
 // spherical shell opens around the actual face; wraparound visor follows the curvature.
 const headY=1.56,hz=.015,helmetColor=/^[0-9a-f]{6}$/.test(color)?color:hair;
 const jet=kind==='sanmarino'||(kind==='auto'&&['biz','ybr'].includes(id));
 const cross=['tcross','competicao'].includes(kind)||(kind==='auto'&&['bros','crosser','lander','xre','tenere'].includes(id));
 const force2=kind==='force2';
 const tinted=kind==='norisk'||(kind==='auto'&&['s1000','cf400','cb500x'].includes(id));
 function eye(side,x,y,z){ball(side*x,y,z,.036,.028,.013,'f4e8d8');ball(side*x,y,z-.012,.016,.021,.009,'68472c');ball(side*x,y,z-.019,.010,.015,.006,'20242b');ball(side*x-.006,y+.009,z-.024,.005,.006,.004,'fff9e8');}
 const RX=.326,RY=.334,RZ=.337,span=1.29;
 const aperture=p=>{let q=Math.min(1,Math.abs(p)/span);return Math.pow(Math.max(0,1-q**8),.52)};
 const upper=p=>1.43-.32*aperture(p);
 const lower=p=>1.43+(jet?1.62:cross?.40:.39)*aperture(p);
 function point(p,t,r=1){
  let si=Math.sin(t),co=Math.cos(p),front=Math.max(0,co),rear=Math.max(0,-co);
  // helmet crown tapers to a narrower neck; cheek guards are broad, chin bar projects in a separate shape.
  let jaw=Math.exp(-(((t-2.10)/.46)**2)),crown=1-.10*Math.max(0,Math.cos(t))+.045*jaw;
  let chin=!jet?jaw*front**3*(cross?(kind==='competicao'?.175:.14):.115):0;
  let rearShell=.035*rear*Math.exp(-(((t-1.28)/.62)**2));
  let x=RX*r*si*Math.sign(Math.sin(p))*Math.abs(Math.sin(p))**.88*crown;
  let y=headY+RY*r*Math.cos(t)+.035*rear*jaw;
  return [x,y,hz-RZ*r*si*co-chin+rearShell]
 }
 function surface(p0,p1,top,bottom,r,c,nu=low?20:32,nv=low?7:12){
  const verts=[],idx=[],paint=[];const custom=c==='force2paint';if(custom){nu=low?20:72;nv=low?8:32}for(let i=0;i<=nu;i++){let p=p0+(p1-p0)*i/nu;for(let j=0;j<=nv;j++){const t=top(p)+(bottom(p)-top(p))*j/nv;verts.push(...point(p,t,r));if(custom){const gray=force2Color(p,t);paint.push(gray,gray,gray)}}if(i)for(let j=0;j<nv;j++){let a=(i-1)*(nv+1)+j,b=i*(nv+1)+j;idx.push(a,b,a+1,a+1,b,b+1)}}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();if(c==='clear'){visorGeometry=g;return}if(custom){g.setAttribute('color',new T.Float32BufferAttribute(paint,3));head.push(g.toNonIndexed())}else head.push(colored(g,rgb(c)));g.dispose()
 }
 if(kind==='mxhelmet'){ball(0,headY-.02,-.015,.235,.25,.235,skin);for(const side of [-1,1]){eye(side,.085,headY+.023,-.238)}const shell=importedGeometry('mxhelmet',helmetColor,low?2:0);
 // Lower the imported MX peak rather than tilting the rider's face.
 shell.translate(0,-headY,0);shell.rotateX(-.25);shell.translate(0,headY,0);head.push(shell)}else if(kind==='uvex'){const g=importedGeometry('uvex',helmetColor,low?2:0);g.computeBoundingBox();const bb=g.boundingBox,dim=bb.getSize(new T.Vector3()),center=bb.getCenter(new T.Vector3()),sc=.61/Math.max(dim.x,dim.y,dim.z);g.translate(-center.x,-center.y,-center.z);g.scale(sc,sc,sc);g.translate(0,headY,.015);head.push(g)}else if(kind==='integral3d'){head.push(importedGeometry('integral3d',helmetColor,low?2:0))}else if(kind==='none'){
  ball(0,headY-.02,-.025,.262,.276,.258,skin);
  const hairShade=gender==='female'?safe(pick('hair_color'),'51372c'):'3c3028',curly=gender==='female'&&pick('hair_style')==='curly';
  ball(0,headY+.106,.006,.270,.195,.256,hairShade,true);
  if(gender==='female'){
   if(curly){for(let row=0;row<3;row++){for(let j=0;j<8;j++){let angle=-Math.PI*.65+j*Math.PI*1.30/7;ball(Math.sin(angle)*(.19+row*.015),headY+.19-row*.16,.175+Math.cos(angle)*.1,.094,.105,.092,hairShade)}}}
   else{ball(0,headY-.065,.17,.239,.285,.15,hairShade);for(let side of [-1,1])ball(side*.20,headY-.14,.12,.080,.235,.12,hairShade)}
  }
  for(let side of [-1,1]){ball(side*.256,headY-.015,-.02,.043,.071,.043,skin);eye(side,.098,headY+.026,-.265);ball(side*.097,headY+.092,-.248,.044,.012,.012,'48362c')}
  ball(0,headY-.038,-.282,.032,.035,.027,skin);ball(0,headY-.102,-.263,.038,.011,.006,'673c32')
  const accessory=pick('accessory')||'none';
  if(accessory==='cap'||accessory==='cap_juliette'){
   // Crown and curved projecting visor, solid fabric with a contrasting seam.
   ball(0,headY+.125,-.015,.285,.195,.275,'252a30',true);
   ball(0,headY+.134,-.233,.267,.026,.170,'252a30');
   ball(0,headY+.315,-.012,.026,.013,.025,'343b40');
   ball(0,headY+.21,-.192,.049,.035,.009,'e5e3da');
  }
  if(accessory==='juliette'||accessory==='cap_juliette'){
   // Mandrake wraparound sport glasses, separate lenses, bridge and temple arms.
   for(const side of [-1,1]){
    ball(side*.112,headY+.033,-.278,.112,.059,.031,'252a30');
    ball(side*.112,headY+.033,-.301,.095,.045,.016,'466773');
    ball(side*.086,headY+.049,-.315,.052,.009,.004,'b9d5e3');
    limb([side*.204,headY+.04,-.275],[side*.263,headY+.035,-.026],.018,'252a30');
   }
   limb([-.033,headY+.044,-.305],[.033,headY+.044,-.305],.014,'b6c1c8');
  }
 }else{
 // round head inside a single, continuous round shell
 if(!tinted){
  ball(0,headY-.018,-.046,.254,.261,.255,skin);
  for(let side of [-1,1]){
   eye(side,.096,headY+.026,-.284);
   ball(side*.096,headY+.091,-.278,.044,.013,.010,'48362c');
  }
  ball(0,headY-.043,-.302,.022,.026,.020,skin);ball(0,headY-.094,-.281,.033,.009,.008,'51362c');if(jet){ball(0,headY-.105,-.258,.039,.012,.012,'633b30');ball(0,headY-.174,-.05,.088,.10,.078,skin)}
 }else{ball(0,headY,-.015,.235,.255,.235,skin)}
 surface(-Math.PI,Math.PI,()=>0,upper,1,force2?'force2paint':helmetColor);
 surface(-Math.PI,Math.PI,lower,()=>Math.PI,1,force2?'force2paint':helmetColor);
 // thin integrated dark cheek padding and brow lip follows the shell, not a separate box.
 surface(-span,span,p=>upper(p)-.065*aperture(p),p=>upper(p)+.095*aperture(p),1.009,'272b31',low?9:22,low?2:3);
 if(!jet)surface(-span,span,p=>lower(p)-.055*aperture(p),p=>lower(p)+.085*aperture(p),1.009,'252a2f',low?9:22,low?2:3);
 for(let side of [-1,1]){let a=side>0?1.18:-1.29,b=side>0?1.29:-1.18;surface(a,b,upper,lower,1.018,'25292e',low?3:7,low?3:8)}
 if(tinted){
  // One convex full-width smoked visor, with a thin curved reflected sky highlight.
  surface(-span,span,upper,lower,1.022,'273e53',low?9:28,low?4:10);
  surface(-.85,.65,p=>upper(p)+.10*aperture(p),p=>upper(p)+.17*aperture(p),1.030,'69839a',low?5:15,2)
 }else if(!cross){
  // Clear visor represented by a raised tinted edge, leaving the face visible.
  surface(-span,span,p=>upper(p)-.17*aperture(p),p=>upper(p)+.018*aperture(p),1.024,'526878',low?9:22,low?2:4);if(!low)surface(-1.18,1.18,upper,p=>jet?upper(p)+.5*aperture(p):lower(p),1.032,'clear',28,10);
 }else{
  // Pointed enduro peak. Curves into the helmet, sweeping forward above the eyes.
  let vertices=[],idx=[],n=low?7:16;
  for(let i=0;i<=n;i++){let v=-1+2*i/n,x=v*.25;for(let j=0;j<=3;j++){let t=j/3;vertices.push(x*(1-.11*t),headY+.206-.04*t-.025*v*v,-.18-(kind==='competicao'?.27:kind==='tcross'?.19:.21)*t*(1-.28*v*v))}if(i)for(let j=0;j<3;j++){let a=(i-1)*4+j,b=i*4+j;idx.push(a,b,a+1,a+1,b,b+1)}}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(idx);g.computeVertexNormals();head.push(colored(g,rgb(helmetColor)));g.dispose()
 }
 // Integrated side pivots and chin vent, small curved details.
 for(let side of [-1,1]){
  ball(side*.319,headY+.015,-.027,.020,.041,.041,'20252b');ball(side*.334,headY+.015,-.027,.009,.023,.023,'e54c39');
  if(!jet)ball(side*.26,headY-.067,-.074,.013,.017,.039,force2?'34383e':helmetColor);
 }
 if(!jet){
  let z=cross?-(kind==='competicao'?.433:.405):-.37;
  ball(0,headY-.145,z,.082,.024,.014,'292e33');
  for(let i of [-1,0,1])ball(i*.037,headY-.145,z-.011,.012,.013,.006,'171c22')
 }
 // Painted swept side graphics conform to the shell: dark, red and white stripes.
 if(!force2&&design!=='solid')for(let side of [-1,1]){
  let A=side>0?1.18:-2.63,B=side>0?2.63:-1.18;
  function stripe(p){const t=(Math.abs(p)-1.18)/1.45;return design==='bolt'?.84+.54*t+.09*Math.sin(t*13):.95+.38*t-.12*t*t}
  function spread(p){let t=(Math.abs(p)-1.18)/1.45;return Math.max(0,Math.sin(Math.PI*t))**.62}
  surface(A,B,p=>stripe(p)+.15*spread(p),p=>stripe(p)+.27*spread(p),1.012,'20262e',low?8:18,2);
  surface(A,B,p=>stripe(p)+.04*spread(p),p=>stripe(p)+.17*spread(p),1.014,'f5f3e9',low?8:18,2);
  surface(A,B,p=>stripe(p)-.05*spread(p),p=>stripe(p)+.07*spread(p),1.016,id==='tenere'?'e8eefb':'ef5237',low?8:18,2);
 }
 // Molded lower-shell rim and rear contour as on a real helmet.
 surface(-Math.PI,-span,()=>2.34,()=>2.48,1.009,'343b41',low?5:12,2);surface(span,Math.PI,()=>2.34,()=>2.48,1.009,'343b41',low?5:12,2);if(!jet)surface(-span,span,p=>Math.max(lower(p),2.32),()=>2.45,1.009,'343b41',low?8:18,2);
 // A slim stripe follows the domed top rather than floating above it.
 if(!force2&&design==='stripe')surface(-.095,.095,()=>.08,p=>upper(p)-.09,1.003,id==='s1000'?'2a66b7':'cf3738',4,low?4:10);
 }
 const result={body:geometry(body),head:geometry(head),visor:visorGeometry};const [y,z,lean]=[seatY,seatZ,leanAngle];for(let g of [result.body,result.head,visorGeometry].filter(Boolean)){if(g!==result.body){
 // Uniformly scale shell, face and visor together: no displaced visors or oversized helmets.
 const k=kind==='none'?.94:.86;g.translate(0,-headY,-hz);g.scale(k,k,k);g.translate(0,opts.standing?1.66:headY-.018,opts.standing?0:hz+headZ);
 if(opts.standing)continue;
 // The passenger's torso still leans back for clearance. Counter-rotate the
 // entire head/helmet/visor around their common centre, so the face stays
 // level, rather than inheriting the upward tilt of the torso.
 if(passenger){const cy=headY-.018,cz=hz+headZ;g.translate(0,-cy,-cz);g.rotateX(lean);g.translate(0,cy,cz);}
 }g.translate(0,-.84,-.25);g.rotateX(-lean);g.translate(0,.84+y,.25+z)}
 if(nprExtras[id]&&!passenger&&(!opts.passenger||opts.passenger==='none')&&kind==='sl2'&&!opts.standing&&!opts.wave&&!opts.selfie&&gender==='male'){
  const original=originalPilot(nprExtras[id].pilot);
  if(original){
   // Keep the ZIP's exact helmet silhouette, re-seat it on the fitted avatar.
   result.head.computeBoundingBox();original.head.computeBoundingBox();
   const dst=result.head.boundingBox.getCenter(new T.Vector3()),src=original.head.boundingBox.getCenter(new T.Vector3());
   original.head.translate(dst.x-src.x,result.head.boundingBox.min.y-original.head.boundingBox.min.y,dst.z-src.z);
   result.head.dispose();result.visor?.dispose();original.body.dispose();result.head=original.head;result.visor=null;
  }
 }
 for(let g of [...body,...head])g.dispose();cache.set(key,result);if(cache.size>90)cache.delete(cache.keys().next().value);return result
}
export const material=new T.ShaderMaterial({
 side:T.DoubleSide,vertexColors:true,uniforms:{cinemaStyle:{value:0},wheelTravel:{value:0},nprPalette:{value:paletteTexture()}},
 vertexShader:`
 varying vec3 p,n,c;
 #ifdef USE_INSTANCING
 attribute vec3 wheelSpin;
 #ifdef USE_INSTANCING
 attribute float burnoutTravel;
 #endif
 uniform float wheelTravel;
 #endif
 void main(){vec4 w=vec4(position,1.);vec3 N=normal;
 #ifdef USE_INSTANCING
 if(abs(wheelSpin.z)>0.001){float travel=wheelTravel;
 #ifdef USE_INSTANCING
 if(wheelSpin.z<0.0)travel+=burnoutTravel;
 #endif
 float a=-travel/abs(wheelSpin.z);float co=cos(a),si=sin(a);vec2 v=w.yz-wheelSpin.xy;w.yz=vec2(co*v.x-si*v.y,si*v.x+co*v.y)+wheelSpin.xy;N.yz=vec2(co*N.y-si*N.z,si*N.y+co*N.z);}
 w=instanceMatrix*w;N=mat3(instanceMatrix)*N;
 #endif
 w=modelMatrix*w;p=w.xyz;n=normalize(mat3(modelMatrix)*N);c=color;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`
 varying vec3 p,n,c;uniform float cinemaStyle;uniform sampler2D nprPalette;
 vec3 srgb(vec3 v){v=max(v,0.);return mix(v*12.92,1.055*pow(v,vec3(1./2.4))-.055,step(vec3(.0031308),v));}
 void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;
 // Original V2 NPR light directions converted from Z-up to Three Y-up.
 float l=max(0.,dot(N,normalize(vec3(6.,10.,-4.))))*.99+max(0.,dot(N,normalize(vec3(-2.,6.,5.))))*.075+.13;
 float band=l<.43?0.:(l<.8?1.:2.);vec3 lit;
 if(c.r<-.5){float m=clamp(-1.-c.r,0.,.9999);vec4 a=texture2D(nprPalette,vec2(m,1./6.));vec4 b=texture2D(nprPalette,vec2(m,.5));vec4 q=texture2D(nprPalette,vec2(m,5./6.));lit=a.w<.5?(band<.5?a.rgb:band<1.5?b.rgb:q.rgb):b.rgb;}
 else {lit=band<.5?c*.42:band<1.5?c:min(vec3(1.),c*1.33+vec3(.025));}
 vec3 rgb=clamp(srgb(lit),0.,1.);float dist=length(cameraPosition-p);float fog=smoothstep(75.,185.,dist);gl_FragColor=vec4(mix(rgb,vec3(.6745,.7765,.8588),min(.85,fog)),1.);}`
});
material.defaultAttributeValues.wheelSpin=[0,0,0];material.defaultAttributeValues.burnoutTravel=[0];
// Flatten the actual source GLB, retaining the individual meshes' material colors.
export function flatten(root,paint=null,filter=()=>true,ground=true,model=null){
 root.updateMatrixWorld(true);const parts=[];
 root.traverse(o=>{if(!o.isMesh||!filter(o))return;let g=o.geometry;let mat=Array.isArray(o.material)?o.material[0]:o.material;let c=(paint&&mat?.name==='Paint')?rgb(paint):(mat?.color||rgb('777777'));let a=colored(g,c);a.applyMatrix4(o.matrixWorld);if(model)surfaceFinish(a,mat?.name,model,o.parent?.name);parts.push(a)});
 const g=geometry(parts);for(let p of parts)p.dispose();g.computeBoundingBox();if(ground)g.translate(0,-g.boundingBox.min.y,0);return g
}
// Distance LOD by vertex clustering, retaining the original silhouette/material colors.
export function simplify(g,cell=.065){
 // Cluster micro-details to their real average instead of snapping to a voxel grid.
 // Preserve material boundaries, original normals and silhouettes.
 const p=g.attributes.position.array,n=g.attributes.normal.array,c=g.attributes.color.array;
 const pos=[],norm=[],colors=[],clusters=new Map(),refs=[];
 for(let i=0;i<p.length;i+=3){const key=[Math.round(p[i]/cell),Math.round(p[i+1]/cell),Math.round(p[i+2]/cell),Math.round(c[i]*(c[i]<0?1000:31)),Math.round(c[i+1]*31),Math.round(c[i+2]*31)].join(',');
 let a=clusters.get(key);if(!a){a={x:0,y:0,z:0,k:0};clusters.set(key,a)}a.x+=p[i];a.y+=p[i+1];a.z+=p[i+2];a.k++;refs.push(a)}
 for(const a of clusters.values()){a.x/=a.k;a.y/=a.k;a.z/=a.k}
 for(let i=0;i<p.length;i+=9){const j=i/3,a=refs[j],b=refs[j+1],d=refs[j+2];if(a===b||b===d||a===d)continue;
 const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,vx=d.x-a.x,vy=d.y-a.y,vz=d.z-a.z;
 if(Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)<1e-7)continue;
 pos.push(a.x,a.y,a.z,b.x,b.y,b.z,d.x,d.y,d.z);for(let k=0;k<9;k++){norm.push(n[i+k]);colors.push(c[i+k])}}
 const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('normal',new T.Float32BufferAttribute(norm,3));o.setAttribute('color',new T.Float32BufferAttribute(colors,3));return o
}
// Alternating paints are applied to the existing surfaces, never as floating polygons.
function surfaceFinish(g,name,id,parent){
 if(name!=='Paint'&&name!=='Accent'&&name!=='Glass'&&name!=='Steel'&&name!=='Alloy')return;
 const p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color;
 const white=rgb('f4efe1'),blue=rgb(id==='africa'?'256ccd':'205baa'),red=rgb('d83b35'),dark=rgb('303c45'),silver=rgb('b6c1c8'),glass=rgb('90b2c3');
 for(let i=0;i<p.count;i+=3){
  let x=0,y=0,z=0,nx=0;for(let j=i;j<i+3;j++){x+=p.getX(j)/3;y+=p.getY(j)/3;z+=p.getZ(j)/3;nx+=n.getX(j)/3}
  const side=Math.abs(nx)>.47;let tone=null;
  if(name==='Glass'&&parent==='Motorcycle')tone=glass;
  if(name==='Accent'&&side&&trail.has(id)&&z<.72)tone=white;
  if(name==='Paint'&&parent==='Motorcycle'&&side){
   if(['africa','tenere','cb500x','xre'].includes(id)&&Math.abs(x)>.12&&y>.69&&y<1.11&&z>-.66&&z<.49){
    const k=y+.28*z; if(k<.96&&k>.76)tone=k>.85?white:blue;
   }else if(sport.has(id)&&Math.abs(x)>.18&&z<.03&&z>-.84&&y<.90&&y>.40){
    const k=y-.26*z;if(k>.65&&k<.79)tone=id==='s1000'?white:dark;else if(id==='s1000'&&k>.79&&k<.86)tone=red;
   }else if(['bros','lander','crosser'].includes(id)&&z>.12&&z<.59&&y>.70&&y<.88)tone=white;
  }
  if(name==='Steel'&&Math.abs(x)>.18&&y<.70)tone=silver;
  if(name==='Paint'&&parent==='Motorcycle'&&side&&y>.72&&z>-.47&&z<.32){const k=y+.22*z;if(['titan','cg125','delivery','ybr','cb300','cf400'].includes(id)&&k>.78&&k<.82)tone=dark;else if(['pop','biz','bros','crosser','lander','xre'].includes(id)&&k>.75&&k<.79)tone=white}
  if(name==='Paint'&&parent==='Motorcycle'&&side&&id==='hayabusa'&&y>.47&&y<.82&&z>-.64&&z<.08){const k=y-.39*z;if(k>.72&&k<.80)tone=dark;else if(k>.80&&k<.825)tone=red}
  if(tone)for(let j=i;j<i+3;j++)c.setXYZ(j,tone.r,tone.g,tone.b);
 }
}
// Redesigned bodywork. Each family gets a coherent continuous shell, with the
// original frame, forks, suspension, engine and wheel axes retained underneath.
const profiles={
 pop:[.285,.29,.65,.755,.12,.088,'step'],titan:[.31,.32,.69,.80,.23,.12,'commuter'],
 ybr:[.305,.315,.66,.765,.165,.105,'classic'],biz:[.265,.31,.64,.765,.19,.105,'cub'],
 crosser:[.325,.35,.73,.865,.16,.105,'enduro'],bros:[.32,.35,.72,.835,.19,.115,'enduro'],
 lander:[.34,.36,.76,.885,.20,.125,'enduro'],cb300:[.31,.32,.71,.81,.25,.15,'naked'],
 cbr650:[.32,.32,.74,.81,.27,.18,'sport'],cf400:[.31,.32,.71,.80,.24,.16,'naked'],
 tenere:[.34,.37,.80,.93,.22,.14,'rally'],africa:[.34,.37,.83,.90,.31,.16,'travel'],
 s1000:[.32,.32,.77,.83,.28,.20,'super'],xre:[.33,.36,.76,.87,.21,.13,'rally'],
 cb500x:[.32,.34,.75,.83,.255,.15,'travel'],cg125:[.305,.315,.66,.765,.18,.105,'classic'],hayabusa:[.32,.32,.77,.83,.31,.20,'super'],delivery:[.31,.32,.69,.80,.23,.12,'commuter']
};
function touring(id){return ['tenere','africa','xre','cb500x'].includes(id)}
export function bikeTrim(opts={}){return Number.isInteger(opts.bike_trim)?opts.bike_trim&7:0}
function modelShell(root,id,trim=0,customPaint){
 const [rr,fr,wb,h,tw,rw,kind]=profiles[id]||profiles.titan,paint=customPaint||variants[id]?.[0]||'296dd4';
 const bare=!!(trim&2),noLamp=!!(trim&4),parts=[],lift=root.position.y||0,white='edece2',dark='252d36',red='db3d32',metal='a5b1b9',isSport=sport.has(id),isTour=touring(id);
 function emit(g,c,graphics=false){g.translate(0,lift,0);let a=colored(g,rgb(c));if(graphics)surfaceFinish(a,'Paint',id,'Motorcycle');parts.push(a);g.dispose()}
 // Smooth lofts, tapered ends and controlled section width, not glued spheres.
 function loft(rings,c,n=24,facets=.85,graphics=false){
  const smoothRings=[];for(let k=0;k<rings.length-1;k++){let a=rings[k],b=rings[k+1],before=rings[Math.max(0,k-1)],after=rings[Math.min(rings.length-1,k+2)];smoothRings.push(a);for(let t of [1/3,2/3])smoothRings.push(a.map((q,j)=>j===0?q+(b[j]-q)*t:Math.max(.012,.5*((2*q)+(-before[j]+b[j])*t+(2*before[j]-5*q+4*b[j]-after[j])*t*t+(-before[j]+3*q-3*b[j]+after[j])*t*t*t))))}smoothRings.push(rings.at(-1));rings=smoothRings;let v=[],ind=[];for(let [z,w,y,r] of rings)for(let i=0;i<n;i++){let th=i*Math.PI*2/n,C=Math.cos(th),S=Math.sin(th);v.push(w*Math.sign(C)*Math.abs(C)**facets,y+r*Math.sign(S)*Math.abs(S)**facets,z)}
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){let a=j*n+i,b=j*n+(i+1)%n;ind.push(a,b,b+n,a,b+n,a+n)}
  for(let i=1;i<n-1;i++)ind.push(0,i+1,i,(rings.length-1)*n,(rings.length-1)*n+i,(rings.length-1)*n+i+1);
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ind);g.computeVertexNormals();emit(g,c,graphics)
 }
 function round(x,y,z,rx,ry,rz,c){let g=new T.SphereGeometry(1,16,9);g.scale(rx,ry,rz);g.translate(x,y,z);emit(g,c)}
 function strip(rings,c){let v=[],ix=[],n=18;for(let [z,y,w,bend] of rings)for(let j=0;j<=n;j++){let u=(j/n)*2-1;v.push(w*u,y-.025*u*u,z+bend*u*u)}for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){let a=(i-1)*(n+1)+j,b=i*(n+1)+j;ix.push(a,b,a+1,a+1,b,b+1)}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();emit(g,c)}
 function lens(x,y,z,w,he,c){round(x,y,z,w*.53,he*.58,.025,'262b31');round(x,y,z-.018,w*.46,he*.46,.014,c)}
 // The rear tail and battery side covers connect to the saddle and rear subframe.
 if(!bare)loft([[.18,.10,h-.11,.048],[.36,tw*.72,h-.09,.089],[.57,tw*.63,h-.085,.073],[wb+.12,.083,h-.072,.039]],paint,20,.83,true);
 else loft([[.19,.095,h-.14,.045],[.55,.08,h-.13,.035],[wb+.14,.060,h-.09,.025]],dark,14,.9);
 if(bare){
  if(!['step','cub'].includes(kind))loft([[-.51,tw*.25,h+.035,.045],[-.39,tw*.78,h+.07,.11],[-.20,tw*.93,h+.06,.14],[.02,tw*.77,h-.015,.095],[.18,tw*.30,h-.065,.04]],paint,24,.82,true);
  else loft([[-.30,.065,.60,.05],[.02,.07,.53,.045],[.30,.09,h-.12,.075]],dark,16,.9);
 }else if(kind==='step'){
  loft([[-.47,.075,.69,.055],[-.32,.09,.61,.075],[-.13,.07,.51,.065],[.10,.09,.51,.065],[.30,.13,h-.12,.105]],paint,16,.9,true);
 }else if(kind==='cub'){
  loft([[-.51,.13,.76,.13],[-.40,.245,.66,.215],[-.23,.19,.55,.145],[.02,.14,.48,.075],[.26,.17,.64,.13]],paint,20,.9,true);
 }else if(isTour){
  // Adventure/rally: separate sculpted tank and a full connected front fairing.
  loft([[-.50,tw*.72,h+.06,.105],[-.36,tw,h+.045,.155],[-.15,tw*1.02,h+.015,.145],[.09,tw*.77,h-.055,.095],[.23,.095,h-.095,.045]],paint,20,.75,true);
  let nose=-wb-(id==='xre'?.145:.085),frontY=h+(id==='xre'?.085:id==='tenere'?.23:.18),wide=tw*(id==='xre'?.70:.98);
  loft([[nose,.115,frontY,.095],[nose+.075,wide*.88,frontY-.015,.14],[nose+.24,wide,frontY-.055,.19],[-.37,wide*.93,h-.025,.21],[-.13,tw*.75,h-.12,.13]],paint,20,.72,true);
  // A windscreen starts at the fairing's upper lip, with a curved swept profile.
  const high=id==='tenere'?.38:id==='africa'?.28:id==='xre'?.095:.23;
  strip([[nose+.085,frontY+.075,wide*.52,.018],[nose+.13,frontY+.16,wide*.61,.035],[nose+.24,frontY+high,wide*.56,.045]],'8daebb');
  // Integrated lights follow the nose, no floating screen or exposed lamp boxes.
  if(!noLamp){if(id==='tenere'){for(let off of [-.044,.046])lens(0,frontY+off,nose-.011,.16,.065,'f8efd4')}else if(id==='xre')lens(0,frontY+.015,nose-.012,.17,.105,'f9efcf');else for(let side of [-1,1])lens(side*.066,frontY+.014,nose-.013,.12,.065,'f4ecd2')}
  // Short front beak is attached to the lower fairing.
  loft([[nose-.12,.065,h-.025,.025],[nose+.02,.11,h+.005,.04],[nose+.20,.125,h-.015,.045]],id==='africa'?red:paint,14,.82);
 }else if(isSport){
  // Broad low wind-cheating side fairing, sculpted fuel tank and tapered tail.
  let nose=-wb-(id==='hayabusa'?.23:id==='s1000'?.17:.12),wide=id==='hayabusa'?.345:id==='s1000'?.31:.265;
  loft([[nose,.14,h+.05,.09],[nose+.16,wide,h-.035,.17],[nose+.37,wide,.67,.245],[-.10,wide*.90,.62,.21],[.20,.14,h-.15,.10]],paint,24,.72,true);
  loft([[-.46,.13,h+.055,.065],[-.31,tw,h+.09,.16],[-.11,tw*.97,h+.055,.16],[.15,.11,h-.045,.07]],paint,20,.79,true);
  strip([[nose+.10,h+.13,.12,.018],[nose+.18,h+.24,.165,.022],[nose+.33,h+.32,.13,.04]],'465c73');
  if(!noLamp){if(id==='hayabusa'){lens(0,h+.09,nose-.012,.17,.15,'eee9ce');lens(0,h-.025,nose-.016,.095,.057,'f8f3e2')}else for(let s of [-1,1])lens(s*.071,h+.06,nose-.012,id==='s1000'?.125:.105,id==='s1000'?.038:.062,'f9f0d4')}
 }else{
  // Commuter and enduro models retain recognizably different tank volume and proportions.
  let w=tw*(kind==='naked'?1.08:1),tall=kind==='enduro'?.12:kind==='classic'?.13:.16;
  loft([[-.50,w*.30,h+.045,.045],[-.39,w*.77,h+.075,tall*.85],[-.24,w,h+.075,tall],[-.06,w*.89,h+.015,tall*.89],[.18,w*.35,h-.070,.045]],paint,22,kind==='classic'?1:.80,true);
  if(kind==='naked'||kind==='commuter')loft([[-.28,w*.58,h-.095,.075],[-.09,w*.67,h-.16,.095],[.20,w*.50,h-.16,.09],[.38,.075,h-.11,.05]],dark,16,.86);
  if(kind==='enduro')loft([[-wb-.19,.065,h-.06,.025],[-wb-.04,.105,h-.023,.037],[-.42,.11,h-.01,.042]],paint,14,.88);
 }
 // Rounded headlamps for exposed-front street and trail motorcycles; no free-floating light tiles.
 const [sy,sz]=steeringPos[id]||steeringPos.titan;
 if(!noLamp&&(bare||!isTour&&!isSport)){
  const z=sz-.215,y=sy-(kind==='cub'||kind==='step'?-.01:.025);
  if(id==='ybr'||id==='cg125')lens(0,y,z,.19,.18,'f7ebcd');
  else if(kind==='enduro'||kind==='naked')lens(0,y,z,id==='cf400'?.20:.17,id==='cf400'?.105:.15,'f5efd6');
  else lens(0,y,z,kind==='cub'?.265:kind==='step'?.20:.225,kind==='cub'?.105:.13,'f8ecd0');
 }
 // Curved mirror housings anchored to the original stalk locations.
 for(let sign of [-1,1]){
  round(sign*.365,sy+.239,sz+.100,.085,.039,.025,'242b31');
  round(sign*.365,sy+.239,sz+.120,.074,.031,.009,'9fb9c5');
 }
 // True wheel-arch mudguard: computed around the original front wheel axle.
 const axle=root.getObjectByName('FrontWheel')?.getWorldPosition(new T.Vector3())||new T.Vector3(0,fr,-wb);
 let verts=[],faces=[],steps=32,cols=10;
 let w=(kind==='step'||kind==='cub'?.070:.086)+(isSport?.022:0),r=fr+.033;
 for(let i=0;i<=steps;i++){let a=-1.08+2.10*i/steps;for(let j=0;j<=cols;j++){let t=j/cols*2-1,arch=.020*(1-t*t);verts.push(axle.x+w*t,axle.y-lift+(r+arch)*Math.cos(a),axle.z+(r+arch)*Math.sin(a))}if(i)for(let j=0;j<cols;j++){let a=(i-1)*(cols+1)+j,b=i*(cols+1)+j;faces.push(a,b,a+1,a+1,b,b+1)}}
 let f=new T.BufferGeometry();f.setAttribute('position',new T.Float32BufferAttribute(verts,3));f.setIndex(faces);f.computeVertexNormals();if(!bare)emit(f,id==='africa'?red:paint);else f.dispose();
 round(0,h-.075,wb+.12,.085,.035,.026,'b3262d');round(0,h-.115,wb+.15,.075,.018,.014,'f0b2a4');if(!bare){loft([[wb+.04,.065,h-.13,.025],[wb+.16,.07,h-.18,.025],[wb+.20,.065,h-.23,.018]],dark,12,.9);round(0,h-.22,wb+.20,.065,.04,.012,white)}
 if(id==='delivery'){const box=(x,y,z,w,h,d,c)=>{const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);emit(g,c)};box(0,h+.08,.70,.45,.07,.42,'3a4046');box(0,h+.35,.73,.53,.45,.48,'d63d32');box(0,h+.59,.73,.55,.05,.50,'222a30');box(0,h+.35,.982,.39,.095,.015,'f4efe4');for(let side of [-1,1])box(side*.268,h+.35,.73,.012,.11,.37,'f4efe4')}
 if(id==='hayabusa'){loft([[.28,.19,h+.015,.08],[.48,.22,h+.06,.15],[.69,.18,h+.065,.14],[.90,.065,h+.02,.055]],paint,24,.85,true)}
 const g=geometry(parts);for(let p of parts)p.dispose();return g
}
// Rebuilt mechanical assembly: a proper frame around a seated engine, with family-specific
// cylinders, exhaust route, rear suspension, swingarm and a closed final-drive loop.
function mechanics(root,id,trim=0){
 const [rr,fr,wb,h,tw,rw,kind]=profiles[id]||profiles.titan,parts=[],lift=root.position.y||0;
 const silver='b6c0c8',alloy='d4d9dd',steel='63717b',black='252c33',dark='1c2228',rubber='24292e',gold='bd903d';
 const touringBike=touring(id),sports=sport.has(id),enduro=trail.has(id),small=kind==='step'||kind==='cub';
 function emit(g,c){g.translate(0,lift,0);parts.push(colored(g,rgb(c)));g.dispose()}
 function tube(a,b,r,c,r2=r,n=10){let A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);if(d.length()<.0001)return;let g=new T.CylinderGeometry(r2,r,d.length(),n);g.quaternion;g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));g.translate(...A.add(B).multiplyScalar(.5).toArray());emit(g,c)}
 function pipe(points,r,c){let curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));emit(new T.TubeGeometry(curve,18,r,9,false),c)}
 function box(x,y,z,w,he,d,c){let g=new T.BoxGeometry(w,he,d);g.translate(x,y,z);emit(g,c)}
 function caseCover(x,y,z,r,th,c){tube([x-th/2,y,z],[x+th/2,y,z],r,c,r,18)}
 function sphere(x,y,z,a,b,d,c){let g=new T.SphereGeometry(1,14,8);g.scale(a,b,d);g.translate(x,y,z);emit(g,c)}
 // Steel frame loops hug the engine and terminate at the steering head and rear subframe.
 for(let s of [-1,1]){
  const x=s*(small?.085:touringBike?.155:.115);
  pipe([[x,h-.025,-.44],[x,h-.14,-.34],[x,.40,-.17],[x,.29,.12],[x,.40,.29],[x,h-.13,.42]],small?.023:.028,kind==='enduro'||touringBike?silver:steel);
  tube([x,h-.10,.13],[x,h-.09,.57],.025,black);
  tube([s*.13,.40,.16],[s*.12,rr,wb],.038,black,.030,8);
  tube([s*.13,.42,.17],[s*.14,rr+.025,wb-.025],.018,silver);
  // foot rests and peg brackets, below the rider's boot.
  const [px,py,pz]=footContact(id,s,false);
  tube([s*.11,.42,.10],[px*.82,py-.022,pz],.022,silver);
  tube([px*.82,py-.022,pz],[px*1.18,py-.022,pz],.022,rubber);
 if(id!=='delivery'){const [x,y,z]=footContact(id,s,true);
 tube([s*.10,h-.13,z-.17],[x*.78,y-.02,z],.021,silver);
 tube([x*.78,y-.02,z],[x*1.16,y-.02,z],.020,rubber);}
 
 }
 // Rounded crankcase rather than a single bulky block; silver fins on separate cylinders.
 let e=small?.115:sports?.205:touringBike?.19:.146,baseY=small?.435:.445;
 sphere(0,baseY,.065,e,.121,.19,steel);
 for(let s of [-1,1]){
  caseCover(s*(e*.83),baseY-.013,.065,.102,.052,alloy);
  caseCover(s*(e*.83+.035),baseY-.013,.065,.076,.014,silver);
  caseCover(s*(e*.83+.045),baseY-.013,.065,.022,.014,dark);
  for(let k=0;k<5;k++){let a=k*Math.PI*2/5;caseCover(s*(e*.83+.043),baseY-.013+.081*Math.cos(a),.065+.081*Math.sin(a),.008,.014,dark)}
 }
 // Cylinder count and orientation distinguish underbones, small commuters, twins and fours.
 const cylinders=sports?4:touringBike&&id!=='xre'||id==='cf400'?2:1;
 for(let j=0;j<cylinders;j++){
  let x=(j-(cylinders-1)/2)*(cylinders===4?.087:.14),height=small?.115:.185;
  let top=[x,baseY+height+(.02),small?-.20:-.083],bot=[x,baseY+.025,-.025],v=new T.Vector3(...top).sub(new T.Vector3(...bot));
  const cylinderWidth=cylinders===4?.055:cylinders===2?.076:.111;
  tube(bot,top,cylinderWidth*.71,black);
  // Fin planes follow the tilted cylinder, and never stick out beyond the engine envelope.
  for(let k=0;k<(small?7:9);k++){
   let t=.15+k*.083,p=bot.map((b,i)=>b+(top[i]-b)*t);
   let g=new T.BoxGeometry(cylinderWidth*1.9,.012,small?.135:.17);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()));g.translate(...p);emit(g,k%2?alloy:silver)
  }
  sphere(...top,cylinderWidth,.044,.073,alloy);
  const exit=[x,top[1]-.035,top[2]-.06],xOut=cylinders===4?x*.75+.09:x*.65+.135;
  if(!(trim&1))pipe([exit,[xOut,.45,-.25],[xOut,.30,-.13],[.17,.27,.12],[.20,.30,.30]],.022+(cylinders===1?.003:0),silver);else sphere(...exit,.023,.022,.021,dark);
 }
 if(sports||touringBike||id==='cf400'){
  // Radiator tucked behind the fork: black core and narrow horizontal alloy louvers.
  box(0,.62,-.285,e*1.72,.216,.051,black);
  for(let j=0;j<9;j++)box(0,.528+j*.020,-.313,e*1.61,.006,.010,steel);
  for(let s of [-1,1])tube([s*e*.88,.52,-.29],[s*e*.88,.73,-.29],.016,silver)
 }
 // Swingarm, twin shocks for commuters, monoshock on sports/trail platforms.
 const shockSides=small||kind==='classic'||kind==='commuter'?[-1,1]:[0];
 for(let side of shockSides){
  const x=side*.135,a=new T.Vector3(x,rr+.038,wb-.065),b=new T.Vector3(x,h-.095,.31),axis=b.clone().sub(a),v=axis.clone().normalize(),u=new T.Vector3(1,0,0),w=new T.Vector3().crossVectors(v,u).normalize();
  tube(a.toArray(),b.toArray(),.017,silver);
  const pts=[];for(let j=0;j<=58;j++){let t=j/58,center=a.clone().addScaledVector(axis,.12+.76*t),angle=t*2*Math.PI*7;center.addScaledVector(u,.043*Math.cos(angle)).addScaledVector(w,.043*Math.sin(angle));pts.push(center.toArray())}
  pipe(pts,.009,side===0?(id==='africa'||id==='tenere'?gold:'d24238'):alloy);
 }
 // Chain and sprockets on the left, directly centred on the wheel axle.
 const chainX=-Math.min(.135,rw*.5+.045),sprocketR=rr*.245,frontZ=.16,frontY=.41;
 caseCover(chainX,rr,wb,sprocketR,.023,steel);caseCover(chainX-.018,rr,wb,sprocketR*.59,.014,dark);
 caseCover(chainX,frontY,frontZ,.049,.026,steel);
 for(let k=0;k<16;k++){let a=k*Math.PI*2/16;caseCover(chainX-.017,rr+sprocketR*.84*Math.cos(a),wb+sprocketR*.84*Math.sin(a),.008,.01,dark)}
 pipe([[chainX,frontY+.047,frontZ],[chainX,rr+sprocketR,wb],[chainX,rr,wb+sprocketR],[chainX,rr-sprocketR,wb],[chainX,frontY-.047,frontZ],[chainX,frontY+.047,frontZ]],.012,black);
 // Tapered muffler with an actual connected header, brushed body and dark end cap.
 if(!(trim&1)){let mx=small?.179:.23,ey=enduro&&!sports?h-.18:sports?.38:.34,ez=wb+.045;
 pipe([[.20,.30,.30],[mx,.34,.40],[mx,ey-.045,ez-.25]],.025,silver);
 tube([mx,ey-.045,ez-.28],[mx,ey,ez-.022],sports?.060:small?.041:.058,silver,sports?.042:.052,14);
 tube([mx,ey,ez-.022],[mx,ey+.003,ez+.009],sports?.042:.049,dark,.048,14);
 tube([mx,ey+.003,ez+.009],[mx,ey+.003,ez+.016],.027,black,.026,12);}
 if(touringBike||kind==='enduro'){pipe([[-.17,.45,-.15],[-.17,.29,-.09],[-.17,.26,.13],[.17,.26,.13],[.17,.29,-.09],[.17,.45,-.15]],.024,silver)}
 let g=geometry(parts);for(let p of parts)p.dispose();return g
}

// Independent wheels, constructed from each imported model's measured axles.
// The tires, rims, spokes and brake rotors all rotate as one rigid assembly.
function cleanWheel(radius,half,id,quality=0){
 const parts=[],segments=quality===2?10:quality===1?20:48,spokes=quality===2?4:quality===1?9:18;
 const cast=!spokeModels.has(id),rimColor=id==='repsol93'?'ed5b18':cast?'555e68':'c9d1d6';
 const add=(g,c)=>{parts.push(colored(g,rgb(c)));g.dispose()};
 const ring=(r,t,x,c)=>{let g=new T.TorusGeometry(r,t,quality===2?4:8,segments);g.rotateY(Math.PI/2);g.translate(x,0,0);add(g,c)};
 const axle=(r,w,c)=>{let g=new T.CylinderGeometry(r,r,w,segments);g.rotateZ(Math.PI/2);add(g,c)};
 // Rounded tread crown, proper sidewalls and a bead seated on the rim.
 const offroad=trail.has(id)||['crossnew','cross3d','tenere250','atv'].includes(id);
 const section=quality===2?[[-.78,.70],[-1,.84],[-.63,.98],[0,1],[.63,.98],[1,.84],[.78,.70]]:[[-.72,.70],[-.92,.76],[-1,.84],[-.96,.91],[-.74,.965],[-.44,.99],[0,1],[.44,.99],[.74,.965],[.96,.91],[1,.84],[.92,.76],[.72,.70]];
 const pv=[],nv=[],cv=[],idx=[];
 const rubber=rgb('16191d'),sidewall=rubber,groove=rgb('121518');
 for(let a=0;a<=segments;a++){const th=a*2*Math.PI/segments,co=Math.cos(th),si=Math.sin(th);
 for(let j=0;j<section.length;j++){const [x,r]=section[j],previous=section[Math.max(0,j-1)],next=section[Math.min(section.length-1,j+1)];let dx=(next[0]-previous[0])*half,dr=(next[1]-previous[1])*radius,length=Math.hypot(dx,dr)||1;let cut=quality===0&&offroad&&Math.abs(x)<.8&&(a%4===0)?radius*.018:0;pv.push(half*x,(radius*r-cut)*co,(radius*r-cut)*si);nv.push(-dr/length,dx/length*co,dx/length*si);let c=Math.abs(x)>.90?sidewall:rubber;cv.push(c.r,c.g,c.b);
 if(a<segments&&j<section.length-1){let i=a*section.length+j,b=i+section.length;idx.push(i,b,i+1,i+1,b,b+1)}}}
 let tyre=new T.BufferGeometry();tyre.setAttribute('position',new T.Float32BufferAttribute(pv,3));tyre.setAttribute('normal',new T.Float32BufferAttribute(nv,3));tyre.setAttribute('color',new T.Float32BufferAttribute(cv,3));tyre.setIndex(idx);let tire=tyre.toNonIndexed();tyre.dispose();
 if(quality===0){const p=tire.attributes.position,c=tire.attributes.color;for(let i=0;i<p.count;i+=3){const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/(3*half);const angle=Math.atan2(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2),p.getY(i)+p.getY(i+1)+p.getY(i+2));let k=Math.floor((angle+Math.PI)*segments/(2*Math.PI)+.002);if(Math.abs(x)<.87&&(k+(x>0?2:0))%(offroad?4:8)===0){for(let j=i;j<i+3;j++)c.setXYZ(j,groove.r,groove.g,groove.b)}}}
 parts.push(tire);axle(radius*.20,half*1.70,'555f69');
 if(id==='atv'&&quality!==2){const steps=quality===0?24:12;for(let k=0;k<steps;k++){const a=k*Math.PI*2/steps;for(let side of [-1,1]){const block=new T.BoxGeometry(half*.85,.035,radius*.12);block.rotateX(a);block.translate(side*half*.43,(radius-.014)*Math.cos(a),(radius-.014)*Math.sin(a));add(block,'171a1e')}}}
 if(cast){
  for(const side of (quality===2?[0]:[-1,1]))ring(radius*.74,Math.min(.021,radius*.065),side*half*.66,rimColor);
  const blades=id==='s1000'?5:6,paired=id==='s1000'&&quality!==2;
  for(let k=0;k<blades;k++)for(const spread of (paired?[-.12,.12]:[0])){
   const a=k*Math.PI*2/blades,r=radius*.70,A=new T.Vector3(0,radius*.17*Math.cos(a),radius*.17*Math.sin(a)),B=new T.Vector3(0,r*Math.cos(a+spread+.08),r*Math.sin(a+spread+.08)),v=B.clone().sub(A);
   let g=new T.CylinderGeometry(radius*(paired?.052:.081),radius*(paired?.082:.105),v.length(),quality===2?4:6);
   g.scale(1.55,1,1);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));g.translate(...A.add(B).multiplyScalar(.5).toArray());add(g,rimColor);
  }
 }else for(let side of (quality===2?[0]:[-1,1])){ring(radius*.72,Math.min(.016,radius*.05),side*half*.73,'d0d7db');for(let k=0;k<spokes;k++){let a=k*Math.PI*2/spokes,r=radius*.70;let A=new T.Vector3(side*half*.3,0,0),B=new T.Vector3(side*half*.72,r*Math.cos(a),r*Math.sin(a)),v=B.clone().sub(A),g=new T.CylinderGeometry(radius*(id==='moped'?.015:.025),radius*.021,v.length(),quality===2?3:5);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));g.translate(...A.add(B).multiplyScalar(.5).toArray());add(g,'bfc8cc')}}
 if(id!=='moped'&&quality!==2){let g=new T.RingGeometry(radius*.22,radius*.44,segments);g.rotateY(Math.PI/2);g.translate(half*.92,0,0);add(g,'88949b');for(let j=0;j<8;j++){let a=j*Math.PI/4,g=new T.CircleGeometry(radius*.039,6);g.rotateY(Math.PI/2);g.translate(half*.94,radius*.35*Math.cos(a),radius*.35*Math.sin(a));add(g,'3b454c')}}
 const g=geometry(parts);g.userData.contactHalf=half;parts.forEach(x=>x.dispose());return g
}
function importedAssembly(id,paint,tier=0){
 if(uploadedModels[id]?.nativeWheels){
  const [body,...wheels]=nativeAssemblyGeometry(id,paint,tier);
  wheels.forEach(g=>g.dispose());
  return {body,parts:importedAxles[id].map(([y,z,w,x=0])=>({g:cleanWheel(y,w,id,tier),pivot:new T.Vector3(x,y,z),radius:y}))};
 }

 const base=importedBody(id,paint,tier),parts=[base],axles=importedAxles[id];const [rear,front]=axles;
 function tube(a,b,r,c){let A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),g=new T.CylinderGeometry(r,r,d.length(),tier===2?5:10);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));g.translate(...A.add(B).multiplyScalar(.5).toArray());parts.push(colored(g,rgb(c)));g.dispose()}
 if(!realSources.has(id))for(let side of [-1,1]){let x=side*(front[2]+.025);tube([x,front[0],front[1]],[x,Math.min(1.13,front[0]+.64),front[1]+.23],id==='moped'?.022:.037,id==='moped'?'30363d':'9aa6ae');tube([side*(rear[2]+.025),rear[0],rear[1]],[side*.115,rear[0]+.13,.10],id==='moped'?.018:.032,'424950')}
 if(id==='moped'){let seat=new T.BoxGeometry(.30,.13,1.02);seat.translate(0,1.065,.49);parts.push(colored(seat,rgb('242a30')));seat.dispose();let top=new T.SphereGeometry(1,16,8);top.scale(.16,.055,.52);top.translate(0,1.13,.49);parts.push(colored(top,rgb('353d46')));top.dispose();}
 if(id==='scooter3d'){let lamp=new T.SphereGeometry(1,14,8);lamp.scale(.115,.085,.032);lamp.translate(0,1.22,-.727);parts.push(colored(lamp,rgb('f8edc2')));lamp.dispose();let seat=new T.SphereGeometry(1,16,8);seat.scale(.19,.065,.28);seat.translate(0,1.025,.36);parts.push(colored(seat,rgb('303235')));seat.dispose()}
 const body=geometry(parts);parts.forEach(x=>x.dispose());
 return {body,parts:axles.map(([y,z,w,x=0])=>({g:cleanWheel(y,w,id,tier),pivot:new T.Vector3(x,y,z),radius:y}))}
}
function withSpin(g,pivot=null,radius=0){const count=g.attributes.position.count,arr=new Float32Array(count*3);if(pivot)for(let i=0;i<count;i++){arr[i*3]=pivot.y;arr[i*3+1]=pivot.z;arr[i*3+2]=pivot.z>0?-radius:radius}g.setAttribute('wheelSpin',new T.BufferAttribute(arr,3));return g}
function bikeBase(root,id,wheelsIncluded,trim=0,paint){
 if(isImported(id)){const a=importedAssembly(id,paint,0);if(!wheelsIncluded){a.parts.forEach(w=>w.g.dispose());return a.body}const p=[a.body,...a.parts.map(w=>w.g.translate(w.pivot.x,w.pivot.y,w.pivot.z))];const g=geometry(p);p.forEach(w=>w.dispose());return g}
 const wheelNodes=['RearWheel','FrontWheel'].map(n=>root.getObjectByName(n)).filter(Boolean);
 const under=(o,w)=>{for(let n=o;n;n=n.parent)if(n===w)return true;return false};
 const hasNewNose=touring(id)||sport.has(id),steering=root.getObjectByName('Steering');
 const source=flatten(root,variants[id]?.[0],o=>{
  if(wheelNodes.some(w=>under(o,w)))return false;
  const m=o.material?.name;if(m==='Paint')return false;
  if(!(steering&&under(o,steering))&&!wheelNodes.some(w=>under(o,w))&&['Black','Steel','Alloy','Rubber','Gold'].includes(m))return false;
  if(m==='Glass'||m==='HeadLamp')return false;
  if((trim&2)&&m==='Accent')return false;
  if((trim&4)&&steering&&under(o,steering)&&m==='Black')return false;
  return true
 },false,id);
 const shell=modelShell(root,id,trim,paint),engine=mechanics(root,id,trim),parts=[source,shell,engine];if(wheelsIncluded)for(let w of wheelNodes){const pivot=w.getWorldPosition(new T.Vector3());let g=wheelVisual(root,w,pivot,id);g.translate(pivot.x,pivot.y,pivot.z);parts.push(g)}const g=geometry(parts);for(let p of parts)p.dispose();return g
}

export function paintOf(opts={}){const c=opts.appearance?.bike_color;return /^[0-9a-f]{6}$/.test(c||'')?c:undefined}
function distantBike(id,opts){const p=profiles[id]||profiles.titan,parts=[],paint=rgb(paintOf(opts)||variants[id]?.[0]||'2e6ab8');function mesh(g,c,x,y,z){g.translate(x,y,z);parts.push(colored(g,c));g.dispose()}const steel=rgb('828c92'),seat=rgb('30343b');if(id==='atv'){mesh(new T.BoxGeometry(.74,.32,1.16),steel,0,.56,0);mesh(new T.BoxGeometry(.91,.16,1.63),paint,0,.79,-.05);mesh(new T.BoxGeometry(.37,.16,.55),seat,0,.91,.22);const g=geometry(parts);parts.forEach(x=>x.dispose());return g}mesh(new T.BoxGeometry(.26,.28,.64),steel,0,.46,.04);mesh(new T.SphereGeometry(1,8,5).scale(.23,.23,.42),paint,0,.77,-.13);mesh(new T.BoxGeometry(.33,.09,.61),seat,0,seatedPose(id).surface-.04,.29);mesh(new T.BoxGeometry(.13,.48,.13).rotateX(-.18),steel,0,.62,-.65);const g=geometry(parts);parts.forEach(x=>x.dispose());return g}
function wheelSupport(w){return {x:w.pivot.x,y:w.pivot.y,z:w.pivot.z,radius:w.radius,half:w.g.userData.contactHalf||.07}}
function getHeadAnchor(g){if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox;return [(b.min.x+b.max.x)/2,b.max.y+.27,(b.min.z+b.max.z)/2]}
function horizonGeometry(id,opts){
 const body=distantBike(id,opts),pieces=[withSpin(body)],p=profiles[id]||profiles.titan,axes=importedAxles[id]||[[p[0],p[2],p[5]*.55],[p[1],-p[2],p[5]*.48]],skin=variants[id]||defaultV,seat=seatedPose(id);
 const supports=[];
 for(const [y,z,w,x=0] of axes){const half=Math.max(.0325,Math.min(.075,w)),pivot=new T.Vector3(x,y,z);supports.push({x,y,z,radius:y,half,flat:true});
 const g=new T.CylinderGeometry(y,y,half*2,10);g.rotateZ(Math.PI/2);g.translate(x,y,z);pieces.push(withSpin(colored(g,rgb('292d32')),pivot,y));g.dispose();
 const rim=new T.CylinderGeometry(y*.68,y*.68,half*2.025,8);rim.rotateZ(Math.PI/2);rim.translate(x,y,z);pieces.push(withSpin(colored(rim,rgb('77828a')),pivot,y));rim.dispose();}
 function add(g,c,x,y,z){g.translate(x,y,z);pieces.push(withSpin(colored(g,rgb(c))));g.dispose()}
 add(new T.SphereGeometry(1,8,5).scale(.185,.28,.16).rotateX(.22),skin[2],0,seat.hipY+.28,seat.hipZ-.07);
 add(new T.SphereGeometry(1,8,5).scale(.235,.255,.24),skin[4],0,seat.hipY+.72,seat.hipZ-.1);
 add(new T.SphereGeometry(1,8,3).scale(.188,.095,.11), '293e4e',0,seat.hipY+.71,seat.hipZ-.29);
 for(const side of [-1,1]){add(new T.BoxGeometry(.12,.44,.13).rotateX(.35),skin[3],side*.16,seat.hipY-.13,seat.hipZ-.13);add(new T.BoxGeometry(.10,.28,.10).rotateX(.95),skin[2],side*.20,seat.hipY+.27,seat.hipZ-.31);}
 const out=geometry(pieces);out.userData.wheelSupports=supports;out.userData.headAnchor=[0,seat.hipY+1.245,seat.hipZ-.1];pieces.forEach(g=>g.dispose());return out;
}
export function bikeLOD(root,id,opts={}){
 if(opts.horizon&&!isNpr(id))return horizonGeometry(id,opts);
 const far=opts.far,horizon=opts.horizon,r=rider(id,true,opts);let body,wheels=[];
 if(horizon&&!isNpr(id)&&uploadedModels[id]?.nativeWheels){const a=importedAssembly(id,paintOf(opts),2);body=a.body;wheels=a.parts}
 else if(horizon&&!isNpr(id)){body=distantBike(id,opts);const p=profiles[id]||profiles.titan;const axes=importedAxles[id]||[[p[0],p[2],p[5]*.55],[p[1],-p[2],p[5]*.48]];wheels=axes.map(([y,z,w,x=0])=>({g:cleanWheel(y,w,id,2),pivot:new T.Vector3(x,y,z),radius:y}))}
 else if(isNpr(id)){const a=originalAssembly(id,paintOf(opts),bikeTrim(opts),!opts.passenger||opts.passenger==='none');body=simplify(a.body,horizon?.20:far?.11:.045);a.body.dispose();wheels=a.parts.map(w=>{const g=simplify(w.g,horizon?.17:far?.10:.038);w.g.dispose();return {...w,g}})}
 else if(isImported(id)){const a=importedAssembly(id,paintOf(opts),far?2:1);body=a.body;wheels=a.parts}
 else {const original=bikeBase(root,id,false,bikeTrim(opts),paintOf(opts));body=simplify(original,far?.14:.058);original.dispose();for(let name of ['RearWheel','FrontWheel']){let w=root.getObjectByName(name);if(!w)continue;let pivot=w.getWorldPosition(new T.Vector3()),t=tyre(root,w,pivot,id),radius=t.rad;t.g.dispose();wheels.push({g:cleanWheel(radius,t.half,id,far?2:1),pivot,radius})}}
 const supports=wheels.map(wheelSupport),anchor=getHeadAnchor(r.head);const pieces=[withSpin(body),withSpin(simplify(r.body,horizon?.21:far?.12:.057)),withSpin(simplify(r.head,horizon?.19:far?.10:.043))];
 for(const w of wheels){w.g.translate(w.pivot.x,w.pivot.y,w.pivot.z);pieces.push(withSpin(w.g,w.pivot,w.radius))}
 if(opts.passenger&&opts.passenger!=='none'){const back=rider(id,true,{...opts,gender:opts.passenger,helmet:opts.passenger_helmet,color:opts.appearance?.passenger_color,passenger:true});pieces.push(withSpin(simplify(back.body,.085)),withSpin(simplify(back.head,.068)))}
 const output=geometry(pieces);output.userData.wheelSupports=supports;output.userData.headAnchor=anchor;pieces.forEach(q=>q.dispose());return output
}
export function sourceMaterial(mesh,id){let old=mesh.material;let c=variants[id]?.[0];return new T.MeshLambertMaterial({color:c&&old?.name==='Paint'?rgb(c):old?.color||rgb('777777'),side:T.DoubleSide})}

const detailCache=new Map();
function tyre(root,w,pivot,id){
 const under=(o,w)=>{for(let n=o;n;n=n.parent)if(n===w)return true;return false};
 const src=flatten(root,null,o=>under(o,w)&&o.material?.name==='Rubber',false);src.translate(-pivot.x,-pivot.y,-pivot.z);src.computeBoundingBox();const b=src.boundingBox;
 const rad=Math.max(Math.abs(b.max.y),Math.abs(b.min.y),Math.abs(b.max.z),Math.abs(b.min.z)),half=Math.max(Math.abs(b.max.x),Math.abs(b.min.x));src.dispose();
 const offroad=trail.has(id),sections=[[-1,.785],[-1,.88],[-.87,.955],[-.58,.989],[-.27,.997],[0,1],[.27,.997],[.58,.989],[.87,.955],[1,.88],[1,.785]];
 const v=[],ix=[],n=48;for(let i=0;i<=n;i++){let a=i*2*Math.PI/n;for(let [x,r] of sections){const tread=Math.abs(x)<.87&&offroad?(i%3===0?.013:0):0,rr=rad*r-tread;v.push(half*x,rr*Math.cos(a),rr*Math.sin(a))}if(i)for(let j=0;j<sections.length-1;j++){let a=(i-1)*sections.length+j,b=i*sections.length+j;ix.push(a,b,a+1,a+1,b,b+1)}}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();let out=colored(g,rgb('292d32'));g.dispose();const p=out.attributes.position,c=out.attributes.color,groove=rgb('13191e'),side=rgb('33383e');for(let k=0;k<p.count;k+=3){let x=(p.getX(k)+p.getX(k+1)+p.getX(k+2))/(3*half),angle=Math.atan2(p.getZ(k),p.getY(k)),a=Math.floor((angle+Math.PI)*n/(2*Math.PI));let color=Math.abs(x)>.87?side:((a+(x>0?2:0))%(offroad?4:8)===0?groove:null);if(color)for(let j=k;j<k+3;j++)c.setXYZ(j,color.r,color.g,color.b)}return {g:out,rad,half}
}
function wheelVisual(root,w,pivot,id){if(spokeModels.has(id))return spokedWheel(root,w,pivot,id);const under=(o,w)=>{for(let n=o;n;n=n.parent)if(n===w)return true;return false};let rim=flatten(root,variants[id]?.[0],o=>under(o,w)&&o.material?.name!=='Rubber',false);rim.translate(-pivot.x,-pivot.y,-pivot.z);let t=tyre(root,w,pivot,id),g=geometry([rim,t.g]);rim.dispose();t.g.dispose();return g}
function spokedWheel(root,w,pivot,id){
 const under=(o,w)=>{for(let n=o;n;n=n.parent)if(n===w)return true;return false};
 const t=tyre(root,w,pivot,id),rubber=t.g,rad=t.rad,half=t.half,r=rad*.73,parts=[rubber];
 function part(g,c){parts.push(colored(g,rgb(c)))}
 function ring(radius,thick,x,c){let g=new T.TorusGeometry(radius,thick,5,28);g.rotateY(Math.PI/2);g.translate(x,0,0);part(g,c)}
 function tube(a,b,rr,c){let v=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(v),g=new T.CylinderGeometry(rr,rr,d.length(),4);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));g.translate(...v.add(q).multiplyScalar(.5).toArray());part(g,c)}
 let hub=new T.CylinderGeometry(rad*.24,rad*.24,half*1.95,12);hub.rotateZ(Math.PI/2);part(hub,'525960');
 for(let side of [-1,1]){const x=side*(half*.85);ring(r,.014,x,'c8d0d3');ring(r*.96,.007,x*1.08,'424950');for(let i=0;i<18;i++){let t=i*Math.PI*2/18,u=t+(i%2?.34:-.34);tube([x*.65,rad*.19*Math.cos(u),rad*.19*Math.sin(u)],[x,r*Math.cos(t),r*Math.sin(t)],.007,'b9c2c8')}}
 // Brake rotor, darker carrier and perforation-style recesses on the actual hub.
 const discX=half*1.03,discRad=rad*.47;
 let disk=new T.RingGeometry(rad*.22,discRad,24);disk.rotateY(Math.PI/2);disk.translate(discX,0,0);part(disk,'aeb7bb');
 let carrier=new T.CylinderGeometry(rad*.22,rad*.22,.019,12);carrier.rotateZ(Math.PI/2);carrier.translate(discX,0,0);part(carrier,'586068');
 for(let j=0;j<9;j++){let t=j*Math.PI*2/9,g=new T.CircleGeometry(rad*.037,6);g.rotateY(Math.PI/2);g.translate(discX+.002,discRad*.79*Math.cos(t),discRad*.79*Math.sin(t));part(g,'434a50')}
 const output=geometry(parts);for(let part of parts)part.dispose();return output
}
export function detailBike(root,id,opts={}){
 const trim=bikeTrim(opts),bags=!opts.passenger||opts.passenger==='none',cacheKey=id+':'+trim+':'+(paintOf(opts)||'original')+':'+bags;let data=detailCache.get(cacheKey);
 if(!data&&isNpr(id)){const a=originalAssembly(id,paintOf(opts),trim,bags);data={...a,edges:new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([],3))};detailCache.set(cacheKey,data)}
 if(!data&&isImported(id)){const a=importedAssembly(id,paintOf(opts),0);data={...a,edges:new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([],3))};detailCache.set(cacheKey,data)}
 if(!data){
  const wheels=['RearWheel','FrontWheel'].map(n=>root.getObjectByName(n)).filter(Boolean);const isUnder=(o,w)=>{for(let n=o;n;n=n.parent)if(n===w)return true;return false};
  const paint=variants[id]?.[0],body=bikeBase(root,id,false,trim,paintOf(opts)),parts=[];
  for(let w of wheels){const pivot=w.getWorldPosition(new T.Vector3());const t=tyre(root,w,pivot,id),radius=t.rad,half=t.half;t.g.dispose();let g=cleanWheel(radius,half,id,0);parts.push({g,pivot,radius})}
  data={body,parts,edges:isImported(id)?new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([],3)):new T.EdgesGeometry(body,54)};detailCache.set(cacheKey,data)
 }
 if(detailCache.size>48)detailCache.delete(detailCache.keys().next().value);
 let g=new T.Group();const main=new T.Mesh(data.body,material);main.userData.cinemaRole='bike';if(!isImported(id)||isNpr(id))g.add(new T.Mesh(data.body,outlineMaterial));g.add(main,new T.LineSegments(data.edges,edgeMaterial));let wheels=data.parts.map(({g:geo,pivot,radius})=>{const m=new T.Mesh(geo,material);m.userData.radius=radius;m.userData.cinemaRole='bike';m.position.copy(pivot);g.add(m);return m});return {g,wheels,wheelSupports:data.wheelSupports||(data.wheelSupports=data.parts.map(wheelSupport))}
}

export const edgeMaterial=new T.LineBasicMaterial({color:0x252a30,transparent:true,opacity:.48});
export const visorMaterial=new T.MeshPhongMaterial({color:0x9ecbdf,transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide,shininess:95,specular:0xffffff});
export const outlineMaterial=new T.ShaderMaterial({side:T.BackSide,uniforms:{cinemaStyle:{value:0}},vertexShader:`
varying vec3 p;
void main(){vec4 w=modelMatrix*vec4(position+normal*.0085,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`
varying vec3 p;uniform float cinemaStyle;
void main(){float d=length(cameraPosition-p);float fog=smoothstep(70.,135.,d);gl_FragColor=vec4(mix(mix(vec3(.026,.021,.031),vec3(.026,.021,.031),cinemaStyle),mix(vec3(.63,.77,.90),vec3(.91,.68,.52),cinemaStyle),min(.88,fog)),1.);}`});

export function cockpit(id){
 const g=new T.Group(), [y,z]=steeringPos[id]||steeringPos.titan;
 const mat=(color)=>new T.MeshStandardMaterial({color,roughness:.48,metalness:.12});
 const part=(geo,color,x,y,z)=>{const m=new T.Mesh(geo,mat(color));m.position.set(x,y,z);g.add(m);return m};
 const plate=part(new T.BoxGeometry(.31,.045,.18),0x20252b,0,y+.045,z-.12);plate.rotation.x=.10;
 const cv=document.createElement('canvas');cv.width=256;cv.height=128;const ctx=cv.getContext('2d');const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const display=new T.Mesh(new T.PlaneGeometry(.267,.143),new T.MeshBasicMaterial({map:tex}));display.rotation.x=-Math.PI/2+.10;display.position.set(0,y+.070,z-.12);g.add(display);
 for(const sign of [-1,1]){const bar=part(new T.CylinderGeometry(.015,.015,.40,8),0x4c5661,sign*.18,y+.045,z+.12);bar.rotation.z=Math.PI/2;part(new T.BoxGeometry(.13,.042,.08),0x20242b,sign*.32,y+.07,z+.14)}
 g.userData.update=(km)=>{ctx.fillStyle='#131c29';ctx.fillRect(0,0,256,128);ctx.strokeStyle='#63a8cd';ctx.strokeRect(4,4,248,120);ctx.fillStyle='#e8faff';ctx.font='bold 55px sans-serif';ctx.textAlign='center';ctx.fillText(String(Math.round(km)),128,70);ctx.font='24px sans-serif';ctx.fillText('km/h',128,103);tex.needsUpdate=true};g.userData.update(45);g.visible=false;return g
}
