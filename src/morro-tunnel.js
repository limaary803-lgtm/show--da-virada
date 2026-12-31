import * as T from 'three';
// Approx. 1 km real tunnel, rendered at the route's 35% scale.
export const tunnelBounds=L=>({start:L.morro-175,end:L.morro+175});
export function tunnelMix(d,L){const {start,end}=tunnelBounds(L);return Math.max(0,Math.min(1,(d-start)/12,(end-d)/12))}
export function installTunnel(scene,sample,L,{offset=0,inner=8.8,outer=9.55}={}){
 const {start,end}=tunnelBounds(L),N=Math.ceil((end-start)/4),segments=18;
 const cross=(theta,r)=>[Math.cos(theta)*r,2.0+Math.sin(theta)*(r*.66)];
 function point(d,x,y){let p=sample(d);return [p.x-p.dz*(x+offset),(p.y||0)+y,p.z+p.dx*(x+offset)]}
 const vertices=[],colors=[],indices=[];
 const tint=new T.Color();function vertex(p,c){vertices.push(...p);tint.set(c);colors.push(tint.r,tint.g,tint.b);return vertices.length/3-1}
 function quad(a,b,c,d,color){const j=vertex(a,color);vertex(b,color);vertex(c,color);vertex(d,color);indices.push(j,j+1,j+2,j,j+2,j+3)}
 for(let i=0;i<N;i++){const a=start+(end-start)*i/N,b=start+(end-start)*(i+1)/N;
  for(const side of [-1,1])quad(point(a,side*inner,.02),point(b,side*inner,.02),point(b,side*inner,2),point(a,side*inner,2),i%5===0?0x92918a:0xaaa9a1);
  for(let j=0;j<segments;j++){const t=j*Math.PI/segments,u=(j+1)*Math.PI/segments,[x,y]=cross(t,inner),[xx,yy]=cross(u,inner);quad(point(a,x,y),point(b,x,y),point(b,xx,yy),point(a,xx,yy),i%5===0?0x858680:0x969790);
   const [ox,oy]=cross(t,outer),[oxx,oyy]=cross(u,outer);quad(point(a,ox,oy),point(b,ox,oy),point(b,oxx,oyy),point(a,oxx,oyy),0x4e6554)}
 }
 for(const d of [start,end]){for(let j=0;j<segments;j++){const t=j*Math.PI/segments,u=(j+1)*Math.PI/segments,[x,y]=cross(t,inner),[xx,yy]=cross(u,inner),[ox,oy]=cross(t,outer),[oxx,oyy]=cross(u,outer);quad(point(d,x,y),point(d,xx,yy),point(d,oxx,oyy),point(d,ox,oy),0xc1c0b5)}for(const side of [-1,1])quad(point(d,side*inner,.02),point(d,side*outer,.02),point(d,side*outer,2),point(d,side*inner,2),0xb4b4ab)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();const wall=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));scene.add(wall);
 const lightGeo=new T.BoxGeometry(.25,.12,2.5),lightMat=new T.MeshBasicMaterial({color:0xffe9a7});const count=Math.ceil((end-start)/12)*2,lamps=new T.InstancedMesh(lightGeo,lightMat,count),o=new T.Object3D();let k=0;
 for(let d=start+5;d<end;d+=12){const p=sample(d);for(const s of [-1,1]){o.position.set(...point(d,s*inner*.56,2+inner*.52));o.rotation.y=p.angle;o.updateMatrix();lamps.setMatrixAt(k++,o.matrix)}}lamps.count=k;scene.add(lamps);
 // Portal name on a fixed, double-sided board outside the opening.
 if(offset===0&&typeof document!=='undefined'){const cv=document.createElement('canvas');cv.width=768;cv.height=128;const c=cv.getContext('2d');c.fillStyle='#23604c';c.fillRect(0,0,768,128);c.fillStyle='#fff';c.font='bold 57px sans-serif';c.textAlign='center';c.fillText('TÚNEL DO MORRO DO BOI',384,82,740);const tex=new T.CanvasTexture(cv),mesh=new T.Mesh(new T.PlaneGeometry(9,1.5),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));const p=sample(start-4);mesh.position.set(p.x,(p.y||0)+8.55,p.z);mesh.rotation.y=p.angle;scene.add(mesh)}
 return wall
}
