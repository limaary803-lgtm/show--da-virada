// Port of the supplied Fabrica-Role-3D-Projeto render.py (rider, variants, palette).
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const variants = {
 titan:['296dd4','eac49d','39b4cb','4e86d8','faf3e5',true],bros:['f5eee1','e7b888','ecae36','448bce','eda92c',true],
 ybr:['2370ba','c98e65','e64033','396fa9','285daa',true],crosser:['f0a32f','d99a65','2d80c9','3d7fca','f5a52e',true],
 cb300:['e8e8e2','d5a16e','d84246','386eac','f5f0e7',true],pop:['edebe7','eab780','28aea6','448ace','f4f0e5',true],
 lander:['2378c7','c99666','2867b1','3b81c4','1e5fa8',true],biz:['d93f37','d9a875','efad32','427bc0','f7bc34',true],
 cbr650:['2777d4','e5b98e','397e56','4777bb','252e38',true], s1000:['2d83d9','cd9063','cf6138','343948','2b3b50',true],
 cf400:['169caa','dfab78','414b52','3b5672','323c46',true],tenere:['3489e6','eac29a','262d35','4f85d2','397ee0',true],
 africa:['ed9d37','e8ba87','367b58','4269a7','4197dd',true],xre:['b6a16b','ba825b','535b45','455770','373a37',true],
 cb500x:['4b746a','e3b07d','596a78','354660','484b4c',true]
};
const defaultV=variants.titan, cache=new Map();
const spokeModels=new Set(['titan','ybr','pop','bros','crosser','lander','tenere','africa','xre']);
const sport=new Set(['s1000','cbr650']),trail=new Set(['bros','crosser','lander','xre','tenere','africa','cb500x']);
const posture={pop:[-.04,.04,0],biz:[-.025,.06,0],titan:[0,0,0],ybr:[-.025,.02,0],cb300:[.03,-.03,.05],cf400:[.025,-.04,.10],bros:[.05,-.02,0],crosser:[.07,-.02,0],lander:[.09,-.025,0],xre:[.07,-.025,0],tenere:[.13,-.025,0],africa:[.11,-.04,.02],cb500x:[.06,-.035,.02],s1000:[.02,-.13,.29],cbr650:[0,-.11,.24]};

// Coordinates of the original GLB steering nodes, in source-model units.
const steeringPos={africa:[1.09,-.71],biz:[.955,-.52],bros:[1.025,-.60],cb300:[1,-.59],cb500x:[1.02,-.63],cbr650:[1,-.62],cf400:[.99,-.59],crosser:[1.055,-.61],lander:[1.075,-.64],pop:[.945,-.53],s1000:[1.02,-.65],tenere:[1.12,-.68],titan:[.99,-.57],xre:[1.06,-.64],ybr:[.955,-.54]};
export function gripTarget(id,side){const [y,z]=steeringPos[id]||steeringPos.titan;return [side*.319,y+.07,z+.14]}
function rgb(h){return new T.Color('#'+h)}
function colored(g,c){let a=g.index?g.toNonIndexed():g;let col=new Float32Array(a.attributes.position.count*3);for(let i=0;i<col.length;i+=3){col[i]=c.r;col[i+1]=c.g;col[i+2]=c.b}const b=new T.BufferGeometry();b.setAttribute('position',a.attributes.position.clone());b.setAttribute('normal',a.attributes.normal.clone());b.setAttribute('color',new T.BufferAttribute(col,3));return b}
function geometry(parts){return mergeGeometries(parts,false)}
export function rider(id, low=false){
 const key=id+':'+low;if(cache.has(key))return cache.get(key);
 const [,skin,shirt,pants,hair,helmet]=variants[id]||defaultV;
 const body=[],head=[];let a=body,visorGeometry=null;
 const [seatY,seatZ,leanAngle]=posture[id]||[0,0,0];
 // Fit palms and boots to the actual grip and footrest after the riding-pose transform.
 const local=(v)=>{let q=new T.Vector3(...v);q.sub(new T.Vector3(0,.84+seatY,.25+seatZ));q.applyAxisAngle(new T.Vector3(1,0,0),leanAngle);q.add(new T.Vector3(0,.84,.25));return q.toArray()};
 function ball(x,y,z,rx,ry,rz,c,hemi=false){const g=new T.SphereGeometry(1,low?6:12,low?4:8,0,Math.PI*2,0,hemi?Math.PI/2:Math.PI);g.scale(rx,ry,rz);g.translate(x,y,z);a.push(colored(g,rgb(c)))}
 function box(x,y,z,sx,sy,sz,c){let g=new T.BoxGeometry(sx,sy,sz);g.translate(x,y,z);a.push(colored(g,rgb(c)))}
 function limb(x,y,r,c){let aa=new T.Vector3(...x),bb=new T.Vector3(...y),v=bb.clone().sub(aa),g=new T.CylinderGeometry(r,r,v.length(),low?5:8);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));g.translate(...aa.add(bb).multiplyScalar(.5).toArray());a.push(colored(g,rgb(c)))}
 ball(0,.84,.25,.175,.15,.16,pants);ball(0,1.10,.10,.225,.285,.15,shirt);ball(0,1.34,.035,.10,.09,.10,skin);
 // Solid colored upper body with contrasting cuffs, matching the approved videos.
 for(let s of [-1,1]){
 let sh=[s*.205,1.24,.045],el=[s*.29,1.04,-.19],ha=local(gripTarget(id,s));
 ball(...sh,.107,.112,.103,shirt);limb(sh,el,.081,shirt);ball(...el,.081,.079,.079,shirt);limb(el,ha,.072,shirt);ball(...ha,.071,.067,.066,skin);limb(el,el.map((v,i)=>v+(ha[i]-v)*.24),.078,shirt);
 let hip=[s*.115,.85,.25],knee=[s*.22,.62,-.065],ank=local([s*.225,.43,.105]);
 limb(hip,knee,.094,pants);ball(...knee,.096,.091,.086,pants);limb(knee,ank,.071,pants);ball(ank[0],ank[1]-.035,ank[2]-.045,.092,.064,.13,'282e38');box(ank[0],ank[1]-.082,ank[2]-.045,.15,.027,.22,'f6f2e9')
 }
 a=head;
 // Curved, true 3D motorcycle helmets. No flat face-frame or TV-like box:
 // spherical shell opens around the actual face; wraparound visor follows the curvature.
 const headY=1.64,hz=.015,helmetColor=hair;
 const jet=['biz','ybr'].includes(id);
 const cross=['bros','crosser','lander','xre','tenere'].includes(id);
 const tinted=['s1000','cf400','cb500x'].includes(id);
 const RX=.310,RY=.321,RZ=.327,span=1.37;
 const aperture=p=>{let q=Math.min(1,Math.abs(p)/span);return Math.pow(Math.max(0,1-q**8),.52)};
 const upper=p=>1.43-.32*aperture(p);
 const lower=p=>1.43+(jet?1.62:cross?.55:.46)*aperture(p);
 function point(p,t,r=1){
  let si=Math.sin(t),co=Math.cos(p),front=Math.max(0,co),rear=Math.max(0,-co);
  // helmet crown tapers to a narrower neck; cheek guards are broad, chin bar projects in a separate shape.
  let jaw=Math.exp(-(((t-2.10)/.46)**2)),crown=1-.10*Math.max(0,Math.cos(t))+.045*jaw;
  let chin=!jet?jaw*front**3*(cross?.18:.125):0;
  let rearShell=.035*rear*Math.exp(-(((t-1.28)/.62)**2));
  let x=RX*r*si*Math.sign(Math.sin(p))*Math.abs(Math.sin(p))**.88*crown;
  let y=headY+RY*r*Math.cos(t)+.035*rear*jaw;
  return [x,y,hz-RZ*r*si*co-chin+rearShell]
 }
 function surface(p0,p1,top,bottom,r,c,nu=low?12:28,nv=low?4:10){
  const verts=[],idx=[];for(let i=0;i<=nu;i++){let p=p0+(p1-p0)*i/nu;for(let j=0;j<=nv;j++){const t=top(p)+(bottom(p)-top(p))*j/nv;verts.push(...point(p,t,r))}if(i)for(let j=0;j<nv;j++){let a=(i-1)*(nv+1)+j,b=i*(nv+1)+j;idx.push(a,b,a+1,a+1,b,b+1)}}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();if(c==='clear'){visorGeometry=g;return}head.push(colored(g,rgb(c)));g.dispose()
 }
 // round head inside a single, continuous round shell
 if(!tinted){
  ball(0,headY-.018,-.046,.254,.261,.255,skin);
  for(let side of [-1,1]){
   ball(side*.096,headY+.026,-.284,.042,.052,.018,'262a30');
   ball(side*.087,headY+.044,-.301,.013,.014,.006,'fff9e8');
   ball(side*.096,headY+.091,-.278,.044,.013,.010,'48362c');
  }
  ball(0,headY-.043,-.302,.022,.026,.020,skin);ball(0,headY-.094,-.281,.033,.009,.008,'51362c');if(jet){ball(0,headY-.105,-.258,.039,.012,.012,'633b30');ball(0,headY-.174,-.05,.088,.10,.078,skin)}
 }else{ball(0,headY,-.015,.235,.255,.235,skin)}
 surface(-Math.PI,Math.PI,()=>0,upper,1,helmetColor);
 surface(-Math.PI,Math.PI,lower,()=>Math.PI,1,helmetColor);
 // thin integrated dark cheek padding and brow lip follows the shell, not a separate box.
 surface(-span,span,p=>upper(p)-.065*aperture(p),p=>upper(p)+.095*aperture(p),1.009,'272b31',low?9:22,low?2:3);
 if(!jet)surface(-span,span,p=>lower(p)-.075*aperture(p),p=>lower(p)+.070*aperture(p),1.009,'252a2f',low?9:22,low?2:3);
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
  for(let i=0;i<=n;i++){let v=-1+2*i/n,x=v*.25;for(let j=0;j<=3;j++){let t=j/3;vertices.push(x*(1-.11*t),headY+.206-.04*t-.025*v*v,-.18-.21*t*(1-.28*v*v))}if(i)for(let j=0;j<3;j++){let a=(i-1)*4+j,b=i*4+j;idx.push(a,b,a+1,a+1,b,b+1)}}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(idx);g.computeVertexNormals();head.push(colored(g,rgb(helmetColor)));g.dispose()
 }
 // Integrated side pivots and chin vent, small curved details.
 for(let side of [-1,1]){
  ball(side*.304,headY+.015,-.027,.020,.041,.041,'20252b');ball(side*.319,headY+.015,-.027,.009,.023,.023,'e54c39');
  if(!jet)ball(side*.26,headY-.067,-.074,.013,.017,.039,helmetColor);
 }
 if(!jet){
  let z=cross?-.405:-.37;
  ball(0,headY-.145,z,.085,.022,.014,'292e33');
  for(let i of [-1,0,1])ball(i*.037,headY-.145,z-.011,.012,.013,.006,'171c22')
 }
 // Painted swept side graphics conform to the shell: dark, red and white stripes.
 for(let side of [-1,1]){
  let A=side>0?1.18:-2.63,B=side>0?2.63:-1.18;
  function stripe(p){const t=(Math.abs(p)-1.18)/1.45;return .95+.38*t-.12*t*t}
  function spread(p){let t=(Math.abs(p)-1.18)/1.45;return Math.max(0,Math.sin(Math.PI*t))**.62}
  surface(A,B,p=>stripe(p)+.15*spread(p),p=>stripe(p)+.27*spread(p),1.012,'20262e',low?8:18,2);
  surface(A,B,p=>stripe(p)+.04*spread(p),p=>stripe(p)+.17*spread(p),1.014,'f5f3e9',low?8:18,2);
  surface(A,B,p=>stripe(p)-.05*spread(p),p=>stripe(p)+.07*spread(p),1.016,id==='tenere'?'e8eefb':'ef5237',low?8:18,2);
 }
 // Molded lower-shell rim and rear contour as on a real helmet.
 surface(-Math.PI,-span,()=>2.34,()=>2.48,1.009,'343b41',low?5:12,2);surface(span,Math.PI,()=>2.34,()=>2.48,1.009,'343b41',low?5:12,2);if(!jet)surface(-span,span,p=>Math.max(lower(p),2.32),()=>2.45,1.009,'343b41',low?8:18,2);
 // A slim stripe follows the domed top rather than floating above it.
 if(['titan','pop','cb300','s1000','africa'].includes(id))surface(-.095,.095,()=>.08,p=>upper(p)-.09,1.003,id==='s1000'?'2a66b7':'cf3738',4,low?4:10);
 const result={body:geometry(body),head:geometry(head),visor:visorGeometry};const [y,z,lean]=posture[id]||[0,0,0];for(let g of [result.body,result.head,visorGeometry].filter(Boolean)){g.translate(0,-.84,-.25);g.rotateX(-lean);g.translate(0,.84+y,.25+z)}for(let g of [...body,...head])g.dispose();cache.set(key,result);return result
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
 void main(){vec3 N=normalize(n);vec3 L=normalize(vec3(-.55,.82,-.40));float sun=max(dot(N,L),0.);float toon=sun>.72?1.0:(sun>.27?.70:.34);vec3 lit=c*(.27+.76*toon);float chroma=max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b);float metal=(1.-smoothstep(.025,.12,chroma))*smoothstep(.06,.25,c.r);vec3 V=normalize(cameraPosition-p);float glint=pow(max(dot(reflect(-L,N),V),0.),18.)*metal*.18;lit+=vec3(glint);vec3 rgb=pow(max(lit,0.),vec3(.455));float edge=abs(dot(N,normalize(cameraPosition-p)));rgb*=mix(.34,1.,smoothstep(.045,.15,edge));float dist=length(cameraPosition-p);float fog=smoothstep(70.,135.,dist);gl_FragColor=vec4(mix(rgb,vec3(.63,.77,.90),min(.88,fog)),1.);}`
});
// Flatten the actual source GLB, retaining the individual meshes' material colors.
export function flatten(root,paint=null,filter=()=>true,ground=true,model=null){
 root.updateMatrixWorld(true);const parts=[];
 root.traverse(o=>{if(!o.isMesh||!filter(o))return;let g=o.geometry;let mat=Array.isArray(o.material)?o.material[0]:o.material;let c=(paint&&mat?.name==='Paint')?rgb(paint):(mat?.color||rgb('777777'));let a=colored(g,c);a.applyMatrix4(o.matrixWorld);if(model)surfaceFinish(a,mat?.name,model,o.parent?.name);parts.push(a)});
 const g=geometry(parts);for(let p of parts)p.dispose();g.computeBoundingBox();if(ground)g.translate(0,-g.boundingBox.min.y,0);return g
}
// Distance LOD by vertex clustering, retaining the original silhouette/material colors.
export function simplify(g,cell=.12){
 const p=g.attributes.position.array,n=g.attributes.normal.array,c=g.attributes.color.array;const pos=[],norm=[],colors=[];
 const q=x=>Math.round(x/cell)*cell;
 for(let i=0;i<p.length;i+=9){const a=[q(p[i]),q(p[i+1]),q(p[i+2])],b=[q(p[i+3]),q(p[i+4]),q(p[i+5])],d=[q(p[i+6]),q(p[i+7]),q(p[i+8])];const u=b.map((x,j)=>x-a[j]),v=d.map((x,j)=>x-a[j]);if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<1e-6)continue;pos.push(...a,...b,...d);for(let j=0;j<9;j++){norm.push(n[i+j]);colors.push(c[i+j])}}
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
  if(tone)for(let j=i;j<i+3;j++)c.setXYZ(j,tone.r,tone.g,tone.b);
 }
}
export function bikeLOD(root,id){const g=flatten(root,variants[id]?.[0],()=>true,false,id);const r=rider(id,true);const parts=[simplify(g,.13),simplify(r.body,.13),simplify(r.head,.12)];const output=geometry(parts);g.dispose();for(let q of parts)q.dispose();return output}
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
 let hub=new T.CylinderGeometry(rad*.24,rad*.24,half*1.95,12);hub.rotateZ(Math.PI/2);part(hub,'525960');
 for(let side of [-1,1]){const x=side*(half*.85);ring(r,.014,x,'c8d0d3');ring(r*.96,.007,x*1.08,'424950');for(let i=0;i<18;i++){let t=i*Math.PI*2/18,u=t+(i%2?.34:-.34);tube([x*.65,rad*.19*Math.cos(u),rad*.19*Math.sin(u)],[x,r*Math.cos(t),r*Math.sin(t)],.007,'b9c2c8')}}
 // Brake rotor, darker carrier and perforation-style recesses on the actual hub.
 const discX=half*1.03,discRad=rad*.47;
 let disk=new T.RingGeometry(rad*.22,discRad,24);disk.rotateY(Math.PI/2);disk.translate(discX,0,0);part(disk,'aeb7bb');
 let carrier=new T.CylinderGeometry(rad*.22,rad*.22,.019,12);carrier.rotateZ(Math.PI/2);carrier.translate(discX,0,0);part(carrier,'586068');
 for(let j=0;j<9;j++){let t=j*Math.PI*2/9,g=new T.CircleGeometry(rad*.037,6);g.rotateY(Math.PI/2);g.translate(discX+.002,discRad*.79*Math.cos(t),discRad*.79*Math.sin(t));part(g,'434a50')}
 const output=geometry(parts);for(let part of parts)part.dispose();return output
}
export function detailBike(root,id){
 let data=detailCache.get(id);
 if(!data){
  const wheels=['RearWheel','FrontWheel'].map(n=>root.getObjectByName(n)).filter(Boolean);const isUnder=(o,w)=>{for(let n=o;n;n=n.parent)if(n===w)return true;return false};
  const paint=variants[id]?.[0],body=flatten(root,paint,o=>!wheels.some(w=>isUnder(o,w)),false,id),parts=[];
  for(let w of wheels){const pivot=w.getWorldPosition(new T.Vector3());let g;if(spokeModels.has(id)){g=spokedWheel(root,w,pivot)}else{g=flatten(root,paint,o=>isUnder(o,w),false);g.translate(-pivot.x,-pivot.y,-pivot.z)}parts.push({g,pivot})}
  data={body,parts,edges:new T.EdgesGeometry(body,44)};detailCache.set(id,data)
 }
 let g=new T.Group();g.add(new T.Mesh(data.body,outlineMaterial),new T.Mesh(data.body,material),new T.LineSegments(data.edges,edgeMaterial));let wheels=data.parts.map(({g:geo,pivot})=>{const m=new T.Mesh(geo,material);m.position.copy(pivot);g.add(m);return m});return {g,wheels}
}

export const edgeMaterial=new T.LineBasicMaterial({color:0x252a30,transparent:true,opacity:.38});
export const visorMaterial=new T.MeshPhongMaterial({color:0x9ecbdf,transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide,shininess:95,specular:0xffffff});
export const outlineMaterial=new T.ShaderMaterial({side:T.BackSide,vertexShader:`
varying vec3 p;
void main(){vec4 w=modelMatrix*vec4(position+normal*.0075,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`
varying vec3 p;
void main(){float d=length(cameraPosition-p);float fog=smoothstep(70.,135.,d);gl_FragColor=vec4(mix(vec3(.095,.11,.13),vec3(.63,.77,.90),min(.88,fog)),1.);}`});
