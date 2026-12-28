// Port of the supplied Fabrica-Role-3D-Projeto render.py (rider, variants, palette).
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const variants = {
 titan:['d93331','c89163','eaeffa','27394c','241b1f',false],bros:['2375bd','965d3e','e9a12d','303d50','242934',false],
 ybr:['259a74','d6a17b','1f8c50','344053','342124',false],crosser:['f0b63e','9a644b','324d9c','3b3e4a','1b2532',true],
 cb300:['7d5dce','b9815d','d84246','253645','272227',false],pop:['f1dfd0','d7a685','4b66a8','253645','27333e',true],
 lander:['ef5c34','a97452','272f3b','304050','272227',false],biz:['e682b4','d9ae85','eac44e','334258','614335',false]
};
const defaultV=variants.titan, cache=new Map();
function rgb(h){return new T.Color('#'+h)}
function colored(g,c){let a=g.index?g.toNonIndexed():g;let col=new Float32Array(a.attributes.position.count*3);for(let i=0;i<col.length;i+=3){col[i]=c.r;col[i+1]=c.g;col[i+2]=c.b}const b=new T.BufferGeometry();b.setAttribute('position',a.attributes.position.clone());b.setAttribute('normal',a.attributes.normal.clone());b.setAttribute('color',new T.BufferAttribute(col,3));return b}
function geometry(parts){return mergeGeometries(parts,false)}
export function rider(id, low=false){
 const key=id+':'+low;if(cache.has(key))return cache.get(key);
 const [,skin,shirt,pants,hair,helmet]=variants[id]||defaultV;
 const body=[],head=[];let a=body;
 function ball(x,y,z,rx,ry,rz,c,hemi=false){const g=new T.SphereGeometry(1,low?7:16,low?5:10,0,Math.PI*2,0,hemi?Math.PI/2:Math.PI);g.scale(rx,ry,rz);g.translate(x,y,z);a.push(colored(g,rgb(c)))}
 function box(x,y,z,sx,sy,sz,c){let g=new T.BoxGeometry(sx,sy,sz);g.translate(x,y,z);a.push(colored(g,rgb(c)))}
 function limb(x,y,r,c){let aa=new T.Vector3(...x),bb=new T.Vector3(...y),v=bb.clone().sub(aa),g=new T.CylinderGeometry(r,r,v.length(),low?5:12);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));g.translate(...aa.add(bb).multiplyScalar(.5).toArray());a.push(colored(g,rgb(c)))}
 ball(0,.84,.25,.175,.15,.16,pants);ball(0,1.10,.10,.225,.285,.15,shirt);ball(0,1.34,.035,.10,.09,.10,skin);
 box(0,1.11,-.050,.23,.069,.017,'f6f2e9');box(0,1.20,-.054,.23,.042,.013,'f6f2e9');
 for(let s of [-1,1]){
 let sh=[s*.205,1.24,.045],el=[s*.29,1.04,-.19],ha=[s*.31,.99,-.55];
 ball(...sh,.107,.112,.103,shirt);limb(sh,el,.075,skin);ball(...el,.075,.075,.075,skin);limb(el,ha,.063,skin);ball(...ha,.071,.067,.066,skin);
 let hip=[s*.115,.85,.25],knee=[s*.22,.62,-.065],ank=[s*.20,.32,.19];
 limb(hip,knee,.094,pants);ball(...knee,.096,.091,.086,pants);limb(knee,ank,.071,pants);ball(s*.20,.29,.12,.093,.068,.15,'282e38');box(s*.20,.244,.115,.15,.03,.24,'f6f2e9')
 }
 a=head;ball(0,1.57,-.028,.239,.267,.227,skin);ball(-.229,1.57,-.01,.05,.073,.035,skin);ball(.229,1.57,-.01,.05,.073,.035,skin);
 if(helmet){ball(0,1.62,-.025,.264,.258,.246,hair,true);ball(0,1.57,-.22,.247,.100,.073,'263a49')}
 else {ball(0,1.64,-.025,.254,.214,.238,hair,true);ball(-.115,1.735,-.181,.122,.085,.11,hair);for(let s of [-1,1]){ball(s*.092,1.608,-.214,.066,.077,.029,'f6f2e9');ball(s*.092,1.606,-.241,.032,.045,.012,'191c26');ball(s*.08,1.626,-.251,.011,.012,.006,'f6f2e9');box(s*.09,1.706,-.205,.105,.022,.026,hair)}ball(0,1.544,-.255,.047,.040,.05,skin);ball(0,1.465,-.223,.063,.028,.015,'522f28');ball(0,1.475,-.237,.052,.013,.008,'f6f2e9')}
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
 void main(){vec3 N=normalize(n);vec3 L=normalize(vec3(-.55,.82,-.40));float sun=max(dot(N,L),0.);vec3 lit=c*(.47+.16*max(N.y,0.)+.77*sun);vec3 rgb=pow(max(lit,0.),vec3(.455));float dist=length(cameraPosition-p);float fog=1.-exp(-dist*dist*.000085);gl_FragColor=vec4(mix(rgb,vec3(.63,.77,.90),min(.88,fog)),1.);}`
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
export function bikeLOD(root,id){const g=flatten(root,variants[id]?.[0]);const r=rider(id,true);const simplified=simplify(g,.12);const output=geometry([simplified,simplify(r.body,.10),simplify(r.head,.09)]);g.dispose();simplified.dispose();return output}
export function sourceMaterial(mesh,id){let old=mesh.material;let c=variants[id]?.[0];return new T.MeshLambertMaterial({color:c&&old?.name==='Paint'?rgb(c):old?.color||rgb('777777'),side:T.DoubleSide})}

const detailCache=new Map();
export function detailBike(root,id){
 let data=detailCache.get(id);
 if(!data){
  const wheels=['RearWheel','FrontWheel'].map(n=>root.getObjectByName(n)).filter(Boolean);const isUnder=(o,w)=>{for(let n=o;n;n=n.parent)if(n===w)return true;return false};
  const paint=variants[id]?.[0],body=flatten(root,paint,o=>!wheels.some(w=>isUnder(o,w)),false),parts=[];
  for(let w of wheels){const pivot=w.getWorldPosition(new T.Vector3()),g=flatten(root,paint,o=>isUnder(o,w),false);g.translate(-pivot.x,-pivot.y,-pivot.z);parts.push({g,pivot})}
  data={body,parts};detailCache.set(id,data)
 }
 let g=new T.Group();g.add(new T.Mesh(data.body,material));let wheels=data.parts.map(({g:geo,pivot})=>{const m=new T.Mesh(geo,material);m.position.copy(pivot);g.add(m);return m});return {g,wheels}
}
