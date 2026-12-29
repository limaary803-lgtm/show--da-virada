// Stylized celebration on the beach beside the existing Ferris wheel.
export function createFinale({THREE:T,scene,sample,LANDMARKS,N,lowPower,participant,bikeType}){
 const group=new T.Group(),base=sample(LANDMARKS.wheel-50);group.position.set(base.x,base.y||0,base.z);group.rotation.y=base.angle;scene.add(group);group.visible=false;
 const dummy=new T.Object3D(),colors=[0x2489cd,0xe6503d,0xf2bd45,0x317956,0x403f58,0xe8e1d0],skin=[0xe0ae85,0xad7451,0x875638,0xe9ba98],helmet=[0x234592,0xe9e9e9,0x202631,0xd13426,0xf4a62b,0x277967];
 function inst(geo,color,count){const m=new T.InstancedMesh(geo,new T.MeshToonMaterial({color}),count);m.frustumCulled=false;group.add(m);return m}
 const sphere=new T.SphereGeometry(1,7,5),box=new T.BoxGeometry(1,1,1);
 const torso=inst(sphere,0xffffff,N),head=inst(sphere,0xffffff,N),visor=inst(sphere,0x263441,N),legs=inst(box,0x354761,N*2),arms=inst(sphere,0xffffff,N*2),hands=inst(sphere,0xffffff,N);
 const sand=new T.Mesh(new T.BoxGeometry(126,.12,126),new T.MeshToonMaterial({color:0xe6d3a7}));sand.position.set(92,.015,6);group.add(sand);
 const coords=[],ncol=100;
 function put(m,i,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)}
 function hash(i){let n=Math.imul(i+123,2654435761)>>>0;return (n%1000)/1000}
 for(let i=0;i<N;i++){
  let row=Math.floor(i/ncol),col=i%ncol,x=44+row*.99+hash(i)*.23,z=-48+col*1.02+hash(i+N)*.28;
  if(i<4){x=42;z=-2.4+i*1.6} // four leaders in front
  coords.push([x,z]);const c=new T.Color(colors[i%colors.length]),sc=new T.Color(skin[i%skin.length]),hc=new T.Color(helmet[i%helmet.length]);
  // Front points towards the wheel and the approaching drone; visor faces upwards.
  put(torso,i,x,.96,z,.23,.34,.16,0,-Math.PI/2);torso.setColorAt(i,c);
  put(head,i,x-.045,1.53,z,.30,.31,.30,0,-Math.PI/2);head.setColorAt(i,hc);
  put(visor,i,x-.23,1.62,z,.17,.13,.235,0,0,.38);
  for(let k=0;k<2;k++){put(legs,i*2+k,x,.39,z+(k?1:-1)*.105,.16,.64,.13);arms.setColorAt(i*2+k,c)}
  put(arms,i*2,x+.10,.96,z-.26,.075,.29,.075,0,0,-.14);hands.setColorAt(i,sc);
 }
 for(const m of [torso,head,visor,legs,arms,hands]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 // Registered handles get labels as the drone approaches the front group.
 const labels=[];for(let i=0;i<N;i++){const p=participant(i);if(!p?.handle)continue;const c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d');ctx.font='bold 46px system-ui';ctx.textAlign='center';ctx.strokeStyle='#10151d';ctx.lineWidth=8;ctx.strokeText(p.handle,256,64,500);ctx.fillStyle='white';ctx.fillText(p.handle,256,64,500);const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:true}));sprite.scale.set(3.4,.64,1);sprite.position.set(coords[i][0],2.15,coords[i][1]);group.add(sprite);labels.push(sprite);if(labels.length>=300)break}
 const count=lowPower?2200:4800,pos=new Float32Array(count*3),col=new Float32Array(count*3),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(col,3));const spark=new T.Points(geo,new T.PointsMaterial({size:.31,vertexColors:true,transparent:true,opacity:.95,depthWrite:false,blending:T.AdditiveBlending}));spark.frustumCulled=false;group.add(spark);
 const confCount=lowPower?350:800,conf=inst(box,0xffffff,confCount);for(let i=0;i<confCount;i++)conf.setColorAt(i,new T.Color(colors[i%colors.length]));
 const v=new T.Vector3(),target=new T.Vector3();
 let lastWave=-Infinity;function update(time,camera,now){
  const t=Math.max(0,time);if(now-lastWave>70){lastWave=now;for(let i=0;i<N;i++){const [x,z]=coords[i],wave=.55*Math.sin(t*5+i*.61);put(arms,i*2+1,x-.13,1.42,z+.30,.072,.38,.072,.36+wave,0,-.40);put(hands,i,x-.27,1.77,z+.40+.22*Math.sin(wave),.09,.10,.08)}arms.instanceMatrix.needsUpdate=true;hands.instanceMatrix.needsUpdate=true}
  for(let i=0;i<count;i++){const burst=Math.floor(i/80),j=i%80,life=((t+burst*1.17)%3.3)/3.3,az=j*2.399963+burst,el=Math.acos(1-2*(j+.5)/80),r=life*18;const x=20+hash(burst+210)*105,y=26+hash(burst+610)*30,z=-54+hash(burst+1000)*110;pos[i*3]=x+r*Math.sin(el)*Math.cos(az);pos[i*3+1]=y+r*Math.cos(el)-life*life*8;pos[i*3+2]=z+r*Math.sin(el)*Math.sin(az);const c=new T.Color(colors[burst%colors.length]).multiplyScalar((1-life)*1.85);col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}
  geo.attributes.position.needsUpdate=true;geo.attributes.color.needsUpdate=true;
  for(let i=0;i<confCount;i++){const f=(hash(i+88)+t*.13)%1;put(conf,i,43+hash(i+910)*102+Math.sin(t+i)*1.5,2+f*40,-50+hash(i+578)*103,.15,.04,.22,t+i,t*.5+i,i*.3)}conf.instanceMatrix.needsUpdate=true;
  // Begin from the side of the wheel and climb: people look towards the wheel/drone.
  const climb=Math.min(1,t/28),s=climb*climb*(3-2*climb);v.set(12-25*s,15+75*s,-28+10*s);target.set(70+20*s,5+10*s,5);group.localToWorld(v);group.localToWorld(target);camera.position.copy(v);camera.up.set(0,1,0);camera.lookAt(target);camera.fov=65;camera.updateProjectionMatrix();
 }
 let fogFar=scene.fog?.far;return {show(){group.visible=true;if(scene.fog)scene.fog.far=245},hide(){group.visible=false;if(scene.fog&&fogFar)scene.fog.far=fogFar},update};
}
