// Port of the supplied Fabrica-Role-3D-Projeto render.py (rider, variants, palette).
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const variants = {
 titan:['dc352d','e6ab76','20b5ae','4286cf','eeeae1',true],bros:['1f62b6','e7aa77','f09a2e','448bce','ed9b29',true],
 ybr:['2370ba','c98e65','e64033','396fa9','285daa',true],crosser:['f0a32f','d99a65','2d80c9','3d7fca','f5a52e',true],
 cb300:['e8e8e2','d5a16e','d84246','386eac','f5f0e7',true],pop:['edebe7','eab780','28aea6','448ace','f4f0e5',true],
 lander:['2378c7','c99666','2867b1','3b81c4','1e5fa8',true],biz:['d93f37','d9a875','efad32','427bc0','f7bc34',true]
};
const defaultV=variants.titan, cache=new Map();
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
 // New chibi NPR reconstruction: open-front shell with large readable face and thick dark edging.
 // Motorcycle meshes remain from the supplied GLB library.
 const skinColor=skin,helmetColor=hair,headY=1.67;
 ball(0,headY,-.033,.305,.325,.287,skinColor);
 function helmetShell(t0,t1,p0,p1,rx,ry,rz,c){const g=new T.SphereGeometry(1,low?8:18,low?5:12,p0,p1-p0,t0,t1-t0);g.scale(rx,ry,rz);g.translate(0,headY+.015,.002);a.push(colored(g,rgb(c)))}
 // crown, sides and back leaving a wide opening towards -Z (theta front).
 // SphereGeometry forward -Z corresponds to phi 3*pi/2.
 helmetShell(0,Math.PI*.47,0,Math.PI*2,.347,.365,.331,helmetColor);
 helmetShell(Math.PI*.39,Math.PI*.92,0,Math.PI*1.13,.347,.365,.331,helmetColor);
 helmetShell(Math.PI*.39,Math.PI*.92,Math.PI*1.87,Math.PI*2,.347,.365,.331,helmetColor);
 // dark opening rim, temples, chin strap; actual face remains visible.
 for(let sign of [-1,1]){
 ball(sign*.278,headY-.06,-.165,.067,.178,.097,'25262a');ball(sign*.294,headY-.01,-.145,.057,.14,.071,helmetColor);
 ball(sign*.325,headY+.015,-.01,.027,.048,.043,'22262a');
 ball(sign*.103,headY+.024,-.284,.042,.055,.021,'20242a');ball(sign*.092,headY+.039,-.303,.012,.014,.008,'fffaf0');
 box(sign*.104,headY+.095,-.278,.082,.016,.02,'493128');
 }
 ball(0,headY-.034,-.303,.037,.036,.034,skinColor);
 ball(0,headY-.126,-.272,.048,.018,.012,'61392c');
 ball(0,headY+.151,-.216,.291,.043,.137,'25262a');
 if(id==='pop'||id==='titan'||id==='cb300'){ball(0,headY+.327,-.04,.09,.029,.055,'da4436')}
 // jacket sleeves and shoes already baked in body geometry.
 const result={body:geometry(body),head:geometry(head)};for(let g of [...body,...head])g.dispose();cache.set(key,result);return result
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
 void main(){vec3 N=normalize(n);vec3 L=normalize(vec3(-.55,.82,-.40));float sun=max(dot(N,L),0.);float toon=sun>.72?1.0:(sun>.27?.76:.52);vec3 lit=c*(.62+.40*toon);vec3 rgb=pow(max(lit,0.),vec3(.455));float edge=abs(dot(N,normalize(cameraPosition-p)));rgb*=mix(.48,1.,smoothstep(.045,.18,edge));float dist=length(cameraPosition-p);float fog=1.-exp(-dist*dist*.000035);gl_FragColor=vec4(mix(rgb,vec3(.63,.77,.90),min(.88,fog)),1.);}`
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
export function bikeLOD(root,id){const g=flatten(root,variants[id]?.[0]);const r=rider(id,true);const parts=[simplify(g,.20),simplify(r.body,.15),simplify(r.head,.13)];const output=geometry(parts);g.dispose();for(let q of parts)q.dispose();return output}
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
export function detailBike(root,id){
 let data=detailCache.get(id);
 if(!data){
  const wheels=['RearWheel','FrontWheel'].map(n=>root.getObjectByName(n)).filter(Boolean);const isUnder=(o,w)=>{for(let n=o;n;n=n.parent)if(n===w)return true;return false};
  const paint=variants[id]?.[0],body=flatten(root,paint,o=>!wheels.some(w=>isUnder(o,w)),false),parts=[];
  for(let w of wheels){const pivot=w.getWorldPosition(new T.Vector3());let g;if(Object.hasOwn(variants,id)){g=spokedWheel(root,w,pivot)}else{g=flatten(root,paint,o=>isUnder(o,w),false);g.translate(-pivot.x,-pivot.y,-pivot.z)}parts.push({g,pivot})}
  data={body,parts};detailCache.set(id,data)
 }
 let g=new T.Group();g.add(new T.Mesh(data.body,material));let wheels=data.parts.map(({g:geo,pivot})=>{const m=new T.Mesh(geo,material);m.position.copy(pivot);g.add(m);return m});return {g,wheels}
}

export const outlineMaterial=new T.ShaderMaterial({side:T.BackSide,vertexShader:`
varying vec3 p;
void main(){vec4 w=modelMatrix*vec4(position+normal*.009,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`
varying vec3 p;
void main(){float d=length(cameraPosition-p);float fog=1.-exp(-d*d*.000035);gl_FragColor=vec4(mix(vec3(.095,.11,.13),vec3(.63,.77,.90),min(.88,fog)),1.);}`});
