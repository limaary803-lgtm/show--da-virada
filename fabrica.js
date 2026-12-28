// Port of the supplied Fabrica-Role-3D-Projeto render.py (rider, variants, palette).
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const variants = {
 titan:['dc352d','e6ab76','20b5ae','4286cf','eeeae1',true],bros:['1f62b6','e7aa77','f09a2e','448bce','ed9b29',true],
 ybr:['2370ba','c98e65','e64033','396fa9','285daa',true],crosser:['f0a32f','d99a65','2d80c9','3d7fca','f5a52e',true],
 cb300:['e8e8e2','d5a16e','d84246','386eac','f5f0e7',true],pop:['edebe7','eab780','28aea6','448ace','f4f0e5',true],
 lander:['2378c7','c99666','2867b1','3b81c4','1e5fa8',true],biz:['d93f37','d9a875','efad32','427bc0','f7bc34',true],
 cbr650:['cf2928','e6ab76','25272d','384962','d9e0e7',true], s1000:['e9edf0','cd9063','273347','343948','2766b3',true],
 cf400:['169caa','dfab78','414b52','3b5672','323c46',true],tenere:['1f397b','dea36e','d19a44','375f88','2453a0',true],
 africa:['e9ece7','d29a70','d43138','303e58','edece7',true],xre:['b6a16b','ba825b','535b45','455770','373a37',true],
 cb500x:['4b746a','e3b07d','596a78','354660','484b4c',true]
};
const defaultV=variants.titan, cache=new Map();
const spokeModels=new Set(['titan','ybr','pop','bros','crosser','lander','tenere','africa','xre']);
const sport=new Set(['s1000','cbr650']),trail=new Set(['bros','crosser','lander','xre','tenere','africa','cb500x']);
const posture={pop:[-.04,.04,0],biz:[-.025,.06,0],titan:[0,0,0],ybr:[-.025,.02,0],cb300:[.03,-.03,.05],cf400:[.025,-.04,.10],bros:[.05,-.02,0],crosser:[.07,-.02,0],lander:[.09,-.025,0],xre:[.07,-.025,0],tenere:[.13,-.025,0],africa:[.11,-.04,.02],cb500x:[.06,-.035,.02],s1000:[.02,-.13,.29],cbr650:[0,-.11,.24]};

function rgb(h){return new T.Color('#'+h)}
function colored(g,c){let a=g.index?g.toNonIndexed():g;let col=new Float32Array(a.attributes.position.count*3);for(let i=0;i<col.length;i+=3){col[i]=c.r;col[i+1]=c.g;col[i+2]=c.b}const b=new T.BufferGeometry();b.setAttribute('position',a.attributes.position.clone());b.setAttribute('normal',a.attributes.normal.clone());b.setAttribute('color',new T.BufferAttribute(col,3));return b}
function geometry(parts){return mergeGeometries(parts,false)}
export function rider(id, low=false){
 const key=id+':'+low;if(cache.has(key))return cache.get(key);
 const [,skin,shirt,pants,hair,helmet]=variants[id]||defaultV;
 const body=[],head=[];let a=body;
 function ball(x,y,z,rx,ry,rz,c,hemi=false){const g=new T.SphereGeometry(1,low?6:12,low?4:8,0,Math.PI*2,0,hemi?Math.PI/2:Math.PI);g.scale(rx,ry,rz);g.translate(x,y,z);a.push(colored(g,rgb(c)))}
 function box(x,y,z,sx,sy,sz,c){let g=new T.BoxGeometry(sx,sy,sz);g.translate(x,y,z);a.push(colored(g,rgb(c)))}
 function limb(x,y,r,c){let aa=new T.Vector3(...x),bb=new T.Vector3(...y),v=bb.clone().sub(aa),g=new T.CylinderGeometry(r,r,v.length(),low?5:8);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));g.translate(...aa.add(bb).multiplyScalar(.5).toArray());a.push(colored(g,rgb(c)))}
 ball(0,.84,.25,.175,.15,.16,pants);ball(0,1.10,.10,.225,.285,.15,shirt);ball(0,1.34,.035,.10,.09,.10,skin);
 box(0,1.11,-.050,.23,.069,.017,'f6f2e9');box(0,1.20,-.054,.23,.042,.013,'f6f2e9');
 for(let s of [-1,1]){
 let sh=[s*.205,1.24,.045],el=[s*.29,1.04,-.19],ha=[s*.31,.99,-.55];
 ball(...sh,.107,.112,.103,shirt);limb(sh,el,.081,shirt);ball(...el,.081,.079,.079,shirt);limb(el,ha,.072,shirt);ball(...ha,.071,.067,.066,skin);
 let hip=[s*.115,.85,.25],knee=[s*.22,.62,-.065],ank=[s*.20,.32,.19];
 limb(hip,knee,.094,pants);ball(...knee,.096,.091,.086,pants);limb(knee,ank,.071,pants);ball(s*.20,.29,.12,.093,.068,.15,'282e38');box(s*.20,.244,.115,.15,.03,.24,'f6f2e9')
 }
 a=head;
 // Larger, rounded cartoon helmets with open rectangular visor aperture like the reference.
 const skinColor=skin,helmetColor=hair,headY=1.65,full=['pop','titan','bros','crosser','cb300'].includes(id);
 function roundHead(x,y,z,rx,ry,rz,c,power=.82){const g=new T.SphereGeometry(1,low?7:16,low?5:10);const a=g.attributes.position;for(let i=0;i<a.count;i++){const f=q=>Math.sign(q)*Math.pow(Math.abs(q),power);a.setXYZ(i,f(a.getX(i))*rx+x,f(a.getY(i))*ry+y,f(a.getZ(i))*rz+z)}g.computeVertexNormals();a.needsUpdate=true; // nonindexed color conversion
 const cg=colored(g,rgb(c));head.push(cg);g.dispose()}
 roundHead(0,headY,-.061,.288,.277,.272,skinColor,.79);
 function shell(t0,t1,p0,p1,rx,ry,rz,c){const g=new T.SphereGeometry(1,low?9:18,low?5:12,p0,p1-p0,t0,t1-t0);const v=g.attributes.position;for(let i=0;i<v.count;i++){const f=q=>Math.sign(q)*Math.pow(Math.abs(q),.83);v.setXYZ(i,f(v.getX(i))*rx,f(v.getY(i))*ry,f(v.getZ(i))*rz)}g.computeVertexNormals();g.translate(0,headY+.02,.013);a.push(colored(g,rgb(c)));g.dispose()}
 shell(0,Math.PI*.44,0,Math.PI*2,.352,.355,.342,helmetColor);
 shell(Math.PI*.38,Math.PI*.93,0,Math.PI*1.12,.352,.355,.342,helmetColor);
 shell(Math.PI*.38,Math.PI*.93,Math.PI*1.88,Math.PI*2,.352,.355,.342,helmetColor);
 // Rounded extruded front frame surrounding the face, black gasket and color shell.
 function shape(w,h,r){const x=-w/2,y=-h/2;let s=new T.Shape();s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s}
 function visorRing(w,h,iw,ih,dy,z,c){let sh=shape(w,h,.106),inner=shape(iw,ih,.065);const hole=new T.Path(inner.getPoints(12).reverse());sh.holes.push(hole);let g=new T.ExtrudeGeometry(sh,{depth:.024,bevelEnabled:false,curveSegments:low?3:6});const v=g.attributes.position;for(let i=0;i<v.count;i++){const x=v.getX(i),y=v.getY(i);v.setZ(i,v.getZ(i)+.105*(x/(w*.5))**2+.027*(y/(h*.5))**2)}g.computeVertexNormals();g.translate(0,headY+dy,z);a.push(colored(g,rgb(c)));g.dispose()}
 if(full){visorRing(.62,.465,.49,.275,.005,-.346,helmetColor);visorRing(.515,.305,.45,.24,.025,-.382,'25262b');for(let side of [-1,1]){ball(side*.276,headY-.06,-.147,.078,.18,.125,helmetColor);ball(side*.257,headY-.043,-.213,.036,.12,.039,'25262a')}ball(0,headY-.218,-.215,.29,.095,.13,helmetColor);for(let x of [-.065,.065])box(x,headY-.201,-.337,.060,.031,.014,'24262a');}
 else{ball(0,headY+.16,-.228,.29,.044,.132,'282a2c');for(let side of [-1,1]){ball(side*.285,headY-.052,-.155,.064,.17,.088,helmetColor);ball(side*.247,headY-.065,-.218,.027,.135,.031,'25262a')}}
 // Face features pushed into the opening, readable at selfie distance.
 for(let side of [-1,1]){
 ball(side*.100,headY+.034,-.322,.043,.052,.022,'20242a');ball(side*.091,headY+.051,-.341,.013,.014,.008,'fffaf0');box(side*.101,headY+.093,-.312,.082,.017,.02,'493128');
 ball(side*.328,headY+.008,-.005,.026,.048,.04,'25282d');box(side*.294,headY+.17,-.16,.047,.023,.08,'272b31');
 }
 ball(0,headY-.025,-.337,.034,.035,.032,skinColor);if(!full)ball(0,headY-.115,-.297,.048,.019,.014,'61392c');
 if(['pop','titan','cb300'].includes(id)){box(0,headY+.294,-.176,.115,.038,.034,'d94837');box(0,headY+.321,-.127,.115,.03,.035,'d94837')}
 const result={body:geometry(body),head:geometry(head)};const [y,z,lean]=posture[id]||[0,0,0];for(let g of [result.body,result.head]){g.translate(0,-.84,-.25);g.rotateX(-lean);g.translate(0,.84+y,.25+z)}for(let g of [...body,...head])g.dispose();cache.set(key,result);return result
}
export const material=new T.ShaderMaterial({
 side:T.DoubleSide,vertexColors:true,
 vertexShader:`
 varying vec3 p,n,c;
 void main(){vec4 w=vec4(position,1.);vec3 N=normal;
 #ifdef USE_INSTANCING
 w=instanceMatrix*w;N=mat3(instanceMatrix)*N;
 #endif
 w=modelMatrix*w;p=w.xyz;n=normalize(mat3(modelMatrix)*N);c=color;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`
 varying vec3 p,n,c;
 void main(){vec3 N=normalize(n);vec3 L=normalize(vec3(-.55,.82,-.40));float sun=max(dot(N,L),0.);float toon=sun>.72?1.0:(sun>.27?.76:.50);vec3 lit=c*(.56+.48*toon);float chroma=max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b);float metal=(1.-smoothstep(.025,.12,chroma))*smoothstep(.06,.25,c.r);vec3 V=normalize(cameraPosition-p);float glint=pow(max(dot(reflect(-L,N),V),0.),18.)*metal*.18;lit+=vec3(glint);vec3 rgb=pow(max(lit,0.),vec3(.455));float edge=abs(dot(N,normalize(cameraPosition-p)));rgb*=mix(.48,1.,smoothstep(.06,.23,edge));float dist=length(cameraPosition-p);float fog=smoothstep(70.,135.,dist);gl_FragColor=vec4(mix(rgb,vec3(.63,.77,.90),min(.88,fog)),1.);}`
});
// Flatten the actual source GLB, retaining the individual meshes' material colors.
export function flatten(root,paint=null,filter=()=>true,ground=true){
 root.updateMatrixWorld(true);const parts=[];
 root.traverse(o=>{if(!o.isMesh||!filter(o))return;let g=o.geometry;let mat=Array.isArray(o.material)?o.material[0]:o.material;let c=(paint&&mat?.name==='Paint')?rgb(paint):(mat?.color||rgb('777777'));let a=colored(g,c);a.applyMatrix4(o.matrixWorld);parts.push(a)});
 const g=geometry(parts);for(let p of parts)p.dispose();g.computeBoundingBox();if(ground)g.translate(0,-g.boundingBox.min.y,0);return g
}
// Distance LOD by vertex clustering, retaining the original silhouette/material colors.
export function simplify(g,cell=.12){
 const p=g.attributes.position.array,n=g.attributes.normal.array,c=g.attributes.color.array;const pos=[],norm=[],colors=[];
 const q=x=>Math.round(x/cell)*cell;
 for(let i=0;i<p.length;i+=9){const a=[q(p[i]),q(p[i+1]),q(p[i+2])],b=[q(p[i+3]),q(p[i+4]),q(p[i+5])],d=[q(p[i+6]),q(p[i+7]),q(p[i+8])];const u=b.map((x,j)=>x-a[j]),v=d.map((x,j)=>x-a[j]);if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<1e-6)continue;pos.push(...a,...b,...d);for(let j=0;j<9;j++){norm.push(n[i+j]);colors.push(c[i+j])}}
 const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('normal',new T.Float32BufferAttribute(norm,3));o.setAttribute('color',new T.Float32BufferAttribute(colors,3));return o
}
export function bikeLOD(root,id){const g=finishBike(flatten(root,variants[id]?.[0]),id,root.getObjectByName('FrontWheel'));const r=rider(id,true);const parts=[simplify(g,.20),simplify(r.body,.15),simplify(r.head,.13)];const output=geometry(parts);g.dispose();for(let q of parts)q.dispose();return output}
export function sourceMaterial(mesh,id){let old=mesh.material;let c=variants[id]?.[0];return new T.MeshLambertMaterial({color:c&&old?.name==='Paint'?rgb(c):old?.color||rgb('777777'),side:T.DoubleSide})}

const detailCache=new Map();
function spokedWheel(root,w,pivot){
 const under=(o,w)=>{for(let n=o;n;n=n.parent)if(n===w)return true;return false};
 const rubber=flatten(root,null,o=>under(o,w)&&o.material?.name==='Rubber',false);rubber.translate(-pivot.x,-pivot.y,-pivot.z);rubber.computeBoundingBox();
 const rad=Math.max(rubber.boundingBox.max.y,-rubber.boundingBox.min.y,rubber.boundingBox.max.z,-rubber.boundingBox.min.z);
 const half=Math.max(Math.abs(rubber.boundingBox.max.x),Math.abs(rubber.boundingBox.min.x)),r=rad*.73,parts=[rubber];
 function part(g,c){parts.push(colored(g,rgb(c)))}
 function ring(radius,thick,x,c){let g=new T.TorusGeometry(radius,thick,5,28);g.rotateY(Math.PI/2);g.translate(x,0,0);part(g,c)}
 function tube(a,b,rr,c){let v=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(v),g=new T.CylinderGeometry(rr,rr,d.length(),4);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));g.translate(...v.add(q).multiplyScalar(.5).toArray());part(g,c)}
 let hub=new T.CylinderGeometry(rad*.24,rad*.24,half*2.2,12);hub.rotateZ(Math.PI/2);part(hub,'525960');
 for(let side of [-1,1]){const x=side*(half*.85);ring(r,.014,x,'c8d0d3');ring(r*.96,.007,x*1.08,'424950');for(let i=0;i<18;i++){let t=i*Math.PI*2/18,u=t+(i%2?.34:-.34);tube([x*.65,rad*.19*Math.cos(u),rad*.19*Math.sin(u)],[x,r*Math.cos(t),r*Math.sin(t)],.007,'b9c2c8')}}
 const output=geometry(parts);for(let part of parts)part.dispose();return output
}
function finishBike(base,id,front){
 if(!Object.hasOwn(variants,id))return base;
 const parts=[base],paint=variants[id][0];function detail(g,c){parts.push(colored(g,rgb(c)));g.dispose()}
 function form(x,y,z,sx,sy,sz,c,shape=1){let g=new T.SphereGeometry(1,16,10);const p=g.attributes.position;for(let i=0;i<p.count;i++){let a=p.getX(i),b=p.getY(i),d=p.getZ(i);p.setXYZ(i,x+a*sx*(1-.14*d),y+b*sy,z+d*sz)}g.computeVertexNormals();detail(g,c)}
 function tube(points,r,c){let curve=new T.CatmullRomCurve3(points.map(x=>new T.Vector3(...x)));detail(new T.TubeGeometry(curve,10,r,6,false),c)}
 // Distinct streamlined tank or step-through panel profiles for the individual motorcycle family.
 if(['titan','ybr','cb300','bros','crosser','lander'].includes(id)){
 const tank={titan:[.84,-.16,.227,.157,.30],ybr:[.81,-.16,.183,.142,.30],cb300:[.88,-.15,.267,.17,.31],bros:[.86,-.19,.194,.148,.27],crosser:[.88,-.18,.176,.14,.26],lander:[.91,-.19,.205,.151,.28]}[id];
 form(0,tank[0],tank[1],tank[2],tank[3],tank[4],paint);
 let cap=new T.CylinderGeometry(.062,.062,.016,14);cap.translate(0,tank[0]+tank[3]-.004,tank[1]-.025);detail(cap,'414b50');
 let engineY=['bros','crosser','lander'].includes(id)?.57:.49;for(let i=0;i<7;i++){const g=new T.BoxGeometry(.335,.010,.245);g.translate(0,engineY+i*.029,.03);detail(g,'a6acaf')}
 for(let side of [-1,1]){const g=new T.CylinderGeometry(.069,.069,.024,12);g.rotateZ(Math.PI/2);g.translate(side*.173,engineY-.06,.09);detail(g,'bac1c5');let b=new T.CylinderGeometry(.022,.022,.032,8);b.rotateZ(Math.PI/2);b.translate(side*.187,engineY-.06,.09);detail(b,'454b50')}
 // stainless header pipe wraps forward of the engine, connecting to the existing muffler body.
 tube([[.13,engineY+.16,-.13],[.17,engineY-.01,-.23],[.17,.25,-.10],[.22,.24,.29],[.23,.29,.51]],.022,'bac0c3')
 }else if(id==='pop'){form(0,.56,-.21,.145,.085,.23,paint)}
 else if(id==='biz'){form(0,.64,-.30,.232,.16,.145,paint)}
 // Sculpt each family with its own silhouette: low underbones, narrow high-front trail bikes, sports fairings and touring windscreens.
 function polySide(x,points,depth,c){
  const sh=new T.Shape();points.forEach(([z,y],i)=>i?sh.lineTo(z,y):sh.moveTo(z,y));sh.closePath();
  const g=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelThickness:.013,bevelSize:.013,bevelSegments:1,steps:1,curveSegments:1});g.rotateY(Math.PI/2);g.translate(x,0,0);detail(g,c)
 }
 function rect(x,y,z,w,h,d,c){let g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);detail(g,c)}
 function screen(w,top,z,c){let g=new T.SphereGeometry(1,10,6,0,Math.PI);g.scale(w,.20,.045);g.translate(0,top,z);detail(g,c)}
 function stripe(side,pts,c){polySide(side<0?-.235:.22,pts,.013,c)}
 if(id==='pop'){ // exposed step-through, narrow saddle and simple headlight
  form(0,.88,-.50,.11,.095,.10,'f2ede1');form(0,.865,-.59,.078,.052,.028,'f8f1c3');
  for(let side of [-1,1])rect(side*.115,.54,.22,.035,.115,.31,'222629');
 }
 if(id==='biz'){ // wide leg shield, enclosed underbone, integrated pointed headlight
  form(0,.65,-.40,.265,.24,.12,paint);form(0,.925,-.54,.17,.085,.105,paint);
  for(let side of [-1,1])form(side*.095,.925,-.628,.077,.044,.027,'fff3ca');
  form(0,.42,.14,.22,.075,.35,'2e3438');
 }
 if(id==='titan'||id==='ybr'||id==='cb300'||id==='cf400'){
  if(id==='titan'){form(0,.90,-.63,.126,.104,.096,'292d32');form(0,.90,-.718,.104,.075,.025,'fff4cd')}
  if(id==='ybr'){form(0,.90,-.59,.11,.11,.095,'30343a');form(0,.90,-.678,.093,.093,.024,'fff1c7')}
  if(id==='cb300'||id==='cf400'){form(0,.98,-.20,.27,.16,.31,paint);for(let side of [-1,1]){polySide(side*.225-.025,[[.38,.89],[.01,.94],[-.24,.72],[-.12,.57],[.23,.68]],.05,paint);rect(side*.15,.48,-.28,.055,.13,.24,'373d42');form(side*.069,.89,-.69,.075,.065,.085,'f9f0cf')}if(id==='cf400')form(0,.96,-.65,.14,.04,.07,'2b343c')}
 }
 if(trail.has(id)){
  const specs={bros:[.21,1.00,.91,.14],crosser:[.18,1.04,.91,.11],lander:[.23,1.08,.99,.16],xre:[.25,1.13,.98,.18],tenere:[.26,1.23,1.02,.22],africa:[.33,1.22,1.08,.27],cb500x:[.29,1.13,.97,.19]}[id];
  const [w,y,front,glass]=specs;
  form(0,y-.20,-.41,w,.13,.27,paint);form(0,y-.10,-front+.15,w*.63,.055,.20,paint);
  for(let side of [-1,1]){
   polySide(side*(w-.025)-.025,[[.18,y-.06],[.48,y-.12],[.73,y-.31],[.24,y-.33],[-.10,y-.44],[-.22,y-.20]],.045,paint);
   if(['xre','tenere','africa','cb500x'].includes(id))form(side*w*.82,y-.055,-.54,w*.38,.175,.20,paint);
   if(id==='africa')stripe(side,[[.14,1.10],[.42,.96],[.17,.87],[-.02,.99]],'dc3336')
  }
  if(['tenere','africa','cb500x','xre'].includes(id)){screen(glass,y+.19,-.66,'425c70');for(let side of [-1,1])form(side*.095,y-.04,-.81,.081,.047,.035,'fff5d7')}
  else {form(0,y-.05,-.73,w*.62,.095,.065,'353940');form(0,y-.055,-.794,w*.48,.066,.02,'fff1bf')}
  if(id==='crosser')rect(0,y-.05,-.80,.09,.12,.08,'252c2e');
  if(id==='lander')form(0,y-.15,-.9,.094,.04,.18,paint);
  if(id==='xre')form(0,y-.15,-1.02,.095,.05,.19,paint);
 }
 if(sport.has(id)){
  const isBMW=id==='s1000',w=isBMW?.31:.28,cc=isBMW?'2668ba':'f4f4ed';
  form(0,.98,-.11,w,.15,.32,paint);
  for(let side of [-1,1]){
   polySide(side*w-.025,[[.20,.94],[.57,.84],[.98,.71],[.89,.51],[.42,.39],[-.10,.39],[-.24,.64],[-.05,.88]],.055,paint);
   polySide(side*(w+.025)-.014,[[.21,.78],[.56,.71],[.37,.61],[.09,.54]],.018,cc);
   if(isBMW)polySide(side*(w+.035)-.015,[[.58,.83],[.86,.78],[.65,.69]],.017,'d5363a');
   form(side*.12,.83,-.88,.105,.045,.035,'fcf4d9');
  }
  form(0,.87,-.80,.27,.10,.22,paint);screen(.20,1.14,-.62,'38546c');form(0,.90,.76,.145,.07,.22,paint)
 }
 // Round and continuous road-model mudguard, conforming to the actual wheel radius.
 if(front&&['titan','ybr','pop','biz','cb300'].includes(id)){const pivot=front.getWorldPosition(new T.Vector3());let r=.32;if(id==='pop'||id==='biz')r=.29;let vertices=[],idx=[],steps=14;
  for(let t=0;t<=steps;t++){let a=-1.02+1.95*t/steps;for(let j=0;j<=6;j++){let x=(j/6-.5)*.205,arch=(Math.cos((j/6-.5)*Math.PI))*.024;vertices.push(x,pivot.y+(r+.045+arch)*Math.cos(a),pivot.z+(r+.045+arch)*Math.sin(a))}if(t)for(let j=0;j<6;j++){let a=(t-1)*7+j,b=t*7+j;idx.push(a,b,a+1,a+1,b,b+1)}}
  let f=new T.BufferGeometry();f.setAttribute('position',new T.Float32BufferAttribute(vertices,3));f.setIndex(idx);f.computeVertexNormals();detail(f,paint)
 }
 // Rear brake lamp with rounded housing and red lens.
 form(0,.80,.81,.12,.045,.045,'23252b');form(0,.80,.845,.105,.029,.018,'e23d35');
 const output=geometry(parts);for(let p of parts)p.dispose();return output
}
export function detailBike(root,id){
 let data=detailCache.get(id);
 if(!data){
  const wheels=['RearWheel','FrontWheel'].map(n=>root.getObjectByName(n)).filter(Boolean);const isUnder=(o,w)=>{for(let n=o;n;n=n.parent)if(n===w)return true;return false};
  const paint=variants[id]?.[0],body=finishBike(flatten(root,paint,o=>!wheels.some(w=>isUnder(o,w)),false),id,wheels[1]),parts=[];
  for(let w of wheels){const pivot=w.getWorldPosition(new T.Vector3());let g;if(spokeModels.has(id)){g=spokedWheel(root,w,pivot)}else{g=flatten(root,paint,o=>isUnder(o,w),false);g.translate(-pivot.x,-pivot.y,-pivot.z)}parts.push({g,pivot})}
  data={body,parts};detailCache.set(id,data)
 }
 let g=new T.Group();g.add(new T.Mesh(data.body,outlineMaterial),new T.Mesh(data.body,material));let wheels=data.parts.map(({g:geo,pivot})=>{const m=new T.Mesh(geo,material);m.position.copy(pivot);g.add(m);return m});return {g,wheels}
}

export const outlineMaterial=new T.ShaderMaterial({side:T.BackSide,vertexShader:`
varying vec3 p;
void main(){vec4 w=modelMatrix*vec4(position+normal*.0065,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`
varying vec3 p;
void main(){float d=length(cameraPosition-p);float fog=smoothstep(70.,135.,d);gl_FragColor=vec4(mix(vec3(.095,.11,.13),vec3(.63,.77,.90),min(.88,fog)),1.);}`});
