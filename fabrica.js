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
const angularLights=new Set(['titan','pop','bros','crosser','lander','xre']);
const sport=new Set(['s1000','cbr650']),trail=new Set(['bros','crosser','lander','xre','tenere','africa','cb500x']);
const posture={pop:[-.04,.04,0],biz:[-.025,.06,0],titan:[0,0,0],ybr:[-.025,.02,0],cb300:[.03,-.03,.05],cf400:[.025,-.04,.10],bros:[.05,-.02,0],crosser:[.07,-.02,0],lander:[.09,-.025,0],xre:[.07,-.025,0],tenere:[.13,-.025,0],africa:[.11,-.04,.02],cb500x:[.06,-.035,.02],s1000:[.02,-.13,.29],cbr650:[0,-.11,.24]};

function rgb(h){return new T.Color('#'+h)}
function colored(g,c){let a=g.index?g.toNonIndexed():g;let col=new Float32Array(a.attributes.position.count*3);for(let i=0;i<col.length;i+=3){col[i]=c.r;col[i+1]=c.g;col[i+2]=c.b}const b=new T.BufferGeometry();b.setAttribute('position',a.attributes.position.clone());b.setAttribute('normal',a.attributes.normal.clone());b.setAttribute('color',new T.BufferAttribute(col,3));return b}
function geometry(parts){return mergeGeometries(parts,false)}
export function rider(id, low=false){
 const key=id+':'+low;if(cache.has(key))return cache.get(key);
 const [,skin,shirt,pants,hair,helmet]=variants[id]||defaultV;
 const body=[],head=[];let a=body,visorGeometry=null;
 function ball(x,y,z,rx,ry,rz,c,hemi=false){const g=new T.SphereGeometry(1,low?6:12,low?4:8,0,Math.PI*2,0,hemi?Math.PI/2:Math.PI);g.scale(rx,ry,rz);g.translate(x,y,z);a.push(colored(g,rgb(c)))}
 function box(x,y,z,sx,sy,sz,c){let g=new T.BoxGeometry(sx,sy,sz);g.translate(x,y,z);a.push(colored(g,rgb(c)))}
 function limb(x,y,r,c){let aa=new T.Vector3(...x),bb=new T.Vector3(...y),v=bb.clone().sub(aa),g=new T.CylinderGeometry(r,r,v.length(),low?5:8);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));g.translate(...aa.add(bb).multiplyScalar(.5).toArray());a.push(colored(g,rgb(c)))}
 ball(0,.84,.25,.175,.15,.16,pants);ball(0,1.10,.10,.225,.285,.15,shirt);ball(0,1.34,.035,.10,.09,.10,skin);
 // Solid colored upper body with contrasting cuffs, matching the approved videos.
 for(let s of [-1,1]){
 let sh=[s*.205,1.24,.045],el=[s*.29,1.04,-.19],ha=[s*.31,.99,-.55];
 ball(...sh,.107,.112,.103,shirt);limb(sh,el,.081,shirt);ball(...el,.081,.079,.079,shirt);limb(el,ha,.072,shirt);ball(...ha,.071,.067,.066,skin);limb([s*.31,.99,-.50],ha,.078,'303740');
 let hip=[s*.115,.85,.25],knee=[s*.22,.62,-.065],ank=[s*.20,.32,.19];
 limb(hip,knee,.094,pants);ball(...knee,.096,.091,.086,pants);limb(knee,ank,.071,pants);ball(s*.20,.29,.12,.093,.068,.15,'282e38');box(s*.20,.244,.115,.15,.03,.24,'f6f2e9')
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
 void main(){vec3 N=normalize(n);vec3 L=normalize(vec3(-.55,.82,-.40));float sun=max(dot(N,L),0.);float toon=sun>.72?1.0:(sun>.27?.70:.34);vec3 lit=c*(.27+.76*toon);float chroma=max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b);float metal=(1.-smoothstep(.025,.12,chroma))*smoothstep(.06,.25,c.r);vec3 V=normalize(cameraPosition-p);float glint=pow(max(dot(reflect(-L,N),V),0.),18.)*metal*.18;lit+=vec3(glint);vec3 rgb=pow(max(lit,0.),vec3(.455));float edge=abs(dot(N,normalize(cameraPosition-p)));rgb*=mix(.20,1.,smoothstep(.055,.18,edge));float dist=length(cameraPosition-p);float fog=smoothstep(70.,135.,dist);gl_FragColor=vec4(mix(rgb,vec3(.63,.77,.90),min(.88,fog)),1.);}`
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
export function bikeLOD(root,id){const g=finishBike(flatten(root,variants[id]?.[0],o=>!(angularLights.has(id)&&o.material?.name==='HeadLamp')),id,root.getObjectByName('FrontWheel'),false);const r=rider(id,true);const parts=[simplify(g,.20),simplify(r.body,.15),simplify(r.head,.13)];const output=geometry(parts);g.dispose();for(let q of parts)q.dispose();return output}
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
 // Brake rotor, darker carrier and perforation-style recesses on the actual hub.
 const discX=half*1.03,discRad=rad*.47;
 let disk=new T.RingGeometry(rad*.22,discRad,24);disk.rotateY(Math.PI/2);disk.translate(discX,0,0);part(disk,'aeb7bb');
 let carrier=new T.CylinderGeometry(rad*.22,rad*.22,.019,12);carrier.rotateZ(Math.PI/2);carrier.translate(discX,0,0);part(carrier,'586068');
 for(let j=0;j<9;j++){let t=j*Math.PI*2/9,g=new T.CircleGeometry(rad*.037,6);g.rotateY(Math.PI/2);g.translate(discX+.002,discRad*.79*Math.cos(t),discRad*.79*Math.sin(t));part(g,'434a50')}
 const output=geometry(parts);for(let part of parts)part.dispose();return output
}
function finishBike(base,id,front,high=true){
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
 function headlight(y,z,w,h,style='angular'){
  const pts=style==='pop'?[[-.94,.50],[-.70,.88],[.70,.88],[.94,.50],[.84,-.70],[-.84,-.70]]:[[-1,.48],[-.74,.92],[.74,.92],[1,.48],[.66,-.40],[0,-1],[-.66,-.40]];
  function lamp(sx,sy,zz,c,depth){const sh=new T.Shape();pts.forEach(([x,k],i)=>i?sh.lineTo(x*sx,k*sy):sh.moveTo(x*sx,k*sy));sh.closePath();let g=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelThickness:.009,bevelSize:.009,bevelSegments:1,steps:1});g.translate(0,y,zz);detail(g,c)}
  lamp(w,h,z-.045,'272d32',.055);lamp(w*.80,h*.76,z-.068,'f0e8c8',.010);
  // Diffuse reflector accent, not a flat circular lamp.
  let q=new T.BoxGeometry(w*.95,.011,.006);q.translate(0,y+h*.18,z-.083);detail(q,'ffffef')
 }
 function rect(x,y,z,w,h,d,c){let g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);detail(g,c)}
 function screen(w,top,z,c){let g=new T.SphereGeometry(1,10,6,0,Math.PI);g.scale(w,.20,.045);g.translate(0,top,z);detail(g,c)}
 function stripe(side,pts,c){polySide(side<0?-.235:.22,pts,.013,c)}
 if(id==='pop'){ // exposed step-through, narrow saddle and simple headlight
  form(0,.88,-.50,.11,.095,.10,'f2ede1');headlight(.95,-.715,.10,.061,'pop');
  for(let side of [-1,1])rect(side*.115,.54,.22,.035,.115,.31,'222629');
 }
 if(id==='biz'){ // wide leg shield, enclosed underbone, integrated pointed headlight
  form(0,.65,-.40,.265,.24,.12,paint);form(0,.925,-.54,.17,.085,.105,paint);
  for(let side of [-1,1])form(side*.095,.925,-.628,.077,.044,.027,'fff3ca');
  form(0,.42,.14,.22,.075,.35,'2e3438');
 }
 if(id==='titan'||id==='ybr'||id==='cb300'||id==='cf400'){
  if(id==='titan'){form(0,.92,-.62,.134,.116,.077,'292d32');headlight(.95,-.79,.125,.088)}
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
  if(['tenere','africa','cb500x','xre'].includes(id)){screen(glass,y+.19,-.66,'425c70');if(id==='xre')headlight(y-.04,-.85,.145,.10);else for(let side of [-1,1])form(side*.095,y-.04,-.81,.081,.047,.035,'fff5d7')}
  else {form(0,y-.05,-.73,w*.62,.095,.065,'353940');headlight(y-.05,-.804,w*.55,.084)}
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
 // Contrasting adventure fairing panels inspired by the supplied pictures.
 if(['tenere','africa','cb500x','xre'].includes(id)){
  const w=id==='africa'?.33:id==='cb500x'?.29:id==='xre'?.25:.26;
  for(let side of [-1,1]){
   polySide(side*w-.018,[[.09,.96],[.47,1.04],[.77,.85],[.59,.69],[.25,.77]],.038,'f2eee0');
   polySide(side*(w+.035)-.012,[[.27,.93],[.53,.94],[.66,.84],[.45,.81]],.013,'267bd7');
   if(high){tube([[side*.18,.64,-.23],[side*.34,.55,-.21],[side*.31,.30,.06],[side*.24,.26,.30],[side*.17,.54,.31]],.024,'a6aeb4')}
  }
  if(id==='tenere'){rect(0,1.02,-.95,.20,.24,.08,'313b42');for(let y of [.98,1.10])rect(0,y,-1.002,.15,.075,.023,'fff0b8')}
 }
 // Close views: hardware placed around the real source geometry, not placeholder blocks.
 if(high){
  const frontP=front?.getWorldPosition(new T.Vector3())||new T.Vector3(0,.32,-.69);
  const steering=frontP.z+.13,handleY=trail.has(id)?1.065:sport.has(id)?.97:.985;
  // Rear suspension, engine covers, pegs and exhaust end cap.
  for(let side of [-1,1]){
   const x=side*(trail.has(id)?.20:.21);
   if(!sport.has(id)&&!['cb300','cf400','cb500x','africa','tenere'].includes(id)){
    tube([[x,.40,.52],[x,.58,.40],[x,.78,.32]],.020,'a8b0b3');
    const coil=[];for(let j=0;j<=44;j++){let t=j/44,ang=t*Math.PI*12;coil.push([x+.038*Math.cos(ang),.44+.26*t,.51-.15*t+.038*Math.sin(ang)])}tube(coil,.010,'c1c6c9');
   }
   tube([[side*.12,.37,.12],[side*.25,.35,.12]],.019,'c6cbd0');form(side*.23,.35,.12,.057,.024,.044,'33383c');
   // Small tapered mirrors, with narrow metal stems, positioned away from rider hands.
   let mx=side*(sport.has(id)?.39:.40),my=handleY+.18,mz=steering-.035;
   tube([[side*.27,handleY,steering],[mx,my,mz]],.012,'30383c');
   form(mx,my,mz,.086,.045,.034,'292f35');form(mx,my,mz+.028,.070,.032,.008,'91a2a9')
  }
  // Model-specific mufflers: trails mounted high, commuter bikes low, sport compact.
  if(trail.has(id)&&!['cb500x','africa'].includes(id)){
   form(.235,.65,.54,.063,.065,.275,'525b62');form(.235,.65,.795,.061,.059,.028,'a6adb2');form(.235,.65,.815,.029,.029,.012,'1d2429')
  } else if(!sport.has(id)){
   form(.236,.32,.56,.060,.061,.28,'9ca7ac');form(.236,.32,.82,.056,.055,.025,'535d63');form(.236,.32,.84,.024,.024,.012,'252a2c')
  } else{form(.22,.35,.50,.09,.07,.21,'52585d');form(.22,.35,.69,.068,.048,.03,'9aa4aa')}
 }
 // Rear brake lamp with rounded housing and red lens.
 form(0,.80,.81,.12,.045,.045,'23252b');form(0,.80,.845,.105,.029,.018,'e23d35');
 const output=geometry(parts);for(let p of parts)p.dispose();return output
}
export function detailBike(root,id){
 let data=detailCache.get(id);
 if(!data){
  const wheels=['RearWheel','FrontWheel'].map(n=>root.getObjectByName(n)).filter(Boolean);const isUnder=(o,w)=>{for(let n=o;n;n=n.parent)if(n===w)return true;return false};
  const paint=variants[id]?.[0],body=finishBike(flatten(root,paint,o=>!wheels.some(w=>isUnder(o,w))&&!(angularLights.has(id)&&o.material?.name==='HeadLamp'),false),id,wheels[1]),parts=[];
  for(let w of wheels){const pivot=w.getWorldPosition(new T.Vector3());let g;if(spokeModels.has(id)){g=spokedWheel(root,w,pivot)}else{g=flatten(root,paint,o=>isUnder(o,w),false);g.translate(-pivot.x,-pivot.y,-pivot.z)}parts.push({g,pivot})}
  data={body,parts,edges:new T.EdgesGeometry(body,44)};detailCache.set(id,data)
 }
 let g=new T.Group();g.add(new T.Mesh(data.body,outlineMaterial),new T.Mesh(data.body,material),new T.LineSegments(data.edges,edgeMaterial));let wheels=data.parts.map(({g:geo,pivot})=>{const m=new T.Mesh(geo,material);m.position.copy(pivot);g.add(m);return m});return {g,wheels}
}

export const edgeMaterial=new T.LineBasicMaterial({color:0x252a30,transparent:true,opacity:.58});
export const visorMaterial=new T.MeshPhongMaterial({color:0x9ecbdf,transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide,shininess:95,specular:0xffffff});
export const outlineMaterial=new T.ShaderMaterial({side:T.BackSide,vertexShader:`
varying vec3 p;
void main(){vec4 w=modelMatrix*vec4(position+normal*.010,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`
varying vec3 p;
void main(){float d=length(cameraPosition-p);float fog=smoothstep(70.,135.,d);gl_FragColor=vec4(mix(vec3(.095,.11,.13),vec3(.63,.77,.90),min(.88,fog)),1.);}`});
