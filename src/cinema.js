import * as T from 'three';

// An optional rendering pipeline. All textures are generated locally; no assets, paid
// services or changes to the underlying convoy are necessary.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function texture(w,h,fn){const a=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=fn(x,y),i=(y*w+x)*4;a.set(c,i)}let t=new T.DataTexture(a,w,h);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
const hash=(x,y)=>{let k=Math.imul(x+137,374761393)+Math.imul(y+71,668265263);k=Math.imul(k^(k>>>13),1274126177);return ((k^(k>>>16))>>>0)/4294967295};
const sunDir=new T.Vector3(-.52,.32,-.79).normalize();
function environment(renderer,hdr){
 const w=256,h=128,arr=hdr?new Float32Array(w*h*4):new Uint8Array(w*h*4);for(let y=0;y<h;y++){const t=(y+.5)/h*Math.PI,sy=Math.cos(t),r=Math.sin(t);for(let x=0;x<w;x++){const p=(x+.5)/w*Math.PI*2-Math.PI,d=new T.Vector3(r*Math.cos(p),sy,r*Math.sin(p)),dot=Math.max(0,d.dot(sunDir)),glow=Math.pow(dot,24)*.85,disc=Math.pow(dot,1700)*5,sky=clamp(sy,0,1),ground=sy<0?.38:1;let rgb=[(.96-.54*sky)*ground+glow+disc, (.68-.18*sky)*ground+glow*.65+disc*.85,(.55+.32*sky)*ground+glow*.31+disc*.52];let i=(y*w+x)*4;for(let j=0;j<3;j++)arr[i+j]=hdr?rgb[j]:Math.round(clamp(rgb[j],0,1)*255);arr[i+3]=hdr?1:255}}
 const t=new T.DataTexture(arr,w,h,T.RGBAFormat,hdr?T.FloatType:T.UnsignedByteType);t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.LinearSRGBColorSpace;t.minFilter=T.LinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;let generator=new T.PMREMGenerator(renderer);const env=generator.fromEquirectangular(t);generator.dispose();return {image:t,map:env}
}
export function roadTextures(){
 const n=128,noise=(x,y)=>hash((x+n)%n,(y+n)%n)*.7+hash((Math.floor(x/3)+43)%n,(Math.floor(y/3)+71)%n)*.3;
 const map=texture(n,n,(x,y)=>{let v=Math.round(93+42*noise(x,y));return [v,v-2,v-1,255]});map.colorSpace=T.SRGBColorSpace;
 const normal=texture(n,n,(x,y)=>{let dx=(noise(x-1,y)-noise(x+1,y))*.29,dy=(noise(x,y-1)-noise(x,y+1))*.29;return [Math.round(128+dx*127),Math.round(128+dy*127),254,255]});
 const rough=texture(n,n,(x,y)=>{let v=Math.round(185+60*noise(x,y));return [v,v,v,255]});return {map,normal,rough}
}
export function physicalBike(helmet=false){
 const m=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,metalness:helmet?.12:.30,roughness:helmet?.32:.42,clearcoat:helmet?.86:.72,clearcoatRoughness:.25,envMapIntensity:.82});
 m.userData.cinematicShared=true;
 if(!helmet){m.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 rvLocal;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrvLocal=position;');
  shader.fragmentShader='varying vec3 rvLocal;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nfloat rvLum=dot(diffuseColor.rgb,vec3(.299,.587,.114));float rvCh=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))-min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));roughnessFactor=mix(.31,.82,smoothstep(.08,.22, .22-rvLum));');
  shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(.08,.65,(1.-smoothstep(.025,.15,rvCh))*smoothstep(.08,.35,rvLum));');
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat rvFront=step(rvLocal.z,-.53)*step(.73,rvLocal.y)*step(.55,diffuseColor.r)*step(.45,diffuseColor.g)*step(.22,diffuseColor.b);float rvTail=step(.64,rvLocal.z)*step(.55,rvLocal.y)*step(.40,diffuseColor.r)*step(diffuseColor.g,.12)*step(diffuseColor.b,.15);totalEmissiveRadiance+=vec3(1.7,1.28,.67)*rvFront+vec3(1.4,.07,.025)*rvTail;');
 };m.customProgramCacheKey=()=> 'role-bike-pbr-v1';}
 return m
}
export function dust(){
 const n=100,a=new Float32Array(n*3),seed=new Float32Array(n);for(let i=0;i<n;i++){a[i*3]=(hash(i,23)-.5)*24;a[i*3+1]=.2+hash(i,97)*2.0;a[i*3+2]=(hash(i,53)-.5)*38;seed[i]=hash(i,17)}
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(a,3));geometry.setAttribute('aSeed',new T.BufferAttribute(seed,1));
 const alphaMap=texture(32,32,(x,y)=>{let k=Math.max(0,1-Math.hypot((x-15.5)/15.5,(y-15.5)/15.5));let v=Math.round(255*k*k);return [v,v,v,255]});alphaMap.wrapS=alphaMap.wrapT=T.ClampToEdgeWrapping;
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0},alphaMap:{value:alphaMap},strength:{value:.2}},vertexShader:'attribute float aSeed; uniform float time; varying float vAlpha; void main(){vec3 p=position;p.z=mod(p.z+19.0+time*(.6+aSeed*.9),38.0)-19.0;p.x+=sin(time*.8+aSeed*10.)*.25;p.y+=sin(time*.5+aSeed*8.)*.13;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(38./max(1.,-v.z),1.,7.);vAlpha=(.3+.7*aSeed)*smoothstep(1.,5.,-v.z);}',fragmentShader:'uniform sampler2D alphaMap; uniform float strength; varying float vAlpha;void main(){float a=texture2D(alphaMap,gl_PointCoord).g*vAlpha*strength;gl_FragColor=vec4(.86,.67,.45,a);}'});
 const points=new T.Points(geometry,material);points.frustumCulled=false;points.visible=false;return points
}
export function post(renderer,hdr){
 const rt=new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType,format:T.RGBAFormat,depthBuffer:true});rt.texture.colorSpace=T.LinearSRGBColorSpace;
 const uniforms={image:{value:rt.texture},texel:{value:new T.Vector2(1,1)},sun:{value:new T.Vector2(-2,-2)},rays:{value:0},motion:{value:0},bloom:{value:.18},exposure:{value:1.12}};
 const mat=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
 varying vec2 uv0;uniform sampler2D image;uniform vec2 texel,sun;uniform float motion,rays,bloom,exposure;
 vec3 tap(vec2 uv){return texture2D(image,clamp(uv,vec2(.001),vec2(.999))).rgb;}
 vec3 bright(vec3 c){return max(c-vec3(.66),vec3(0.));}
 void main(){
  vec2 edge=uv0-vec2(.5,.46);float mask=smoothstep(.17,.67,length(edge));vec2 d=edge*motion*mask;
  vec3 c=tap(uv0)*.6+(tap(uv0+d)+tap(uv0-d))*.2;
  vec3 b=bright(tap(uv0+vec2(texel.x*4.,0.)))+bright(tap(uv0-vec2(texel.x*4.,0.)))+bright(tap(uv0+vec2(0.,texel.y*4.)))+bright(tap(uv0-vec2(0.,texel.y*4.)));
  c+=b*bloom*.25;
  vec2 path=(sun-uv0)*.09;vec2 p=uv0;vec3 shafts=vec3(0.);
  for(int j=0;j<6;j++){p+=path;shafts+=bright(tap(p))*.13;}
  c+=shafts*rays;
  c=max(c*exposure,vec3(0.));c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);
  c=pow(c,vec3(1./2.2));gl_FragColor=vec4(c,1.);
 }`});
 const scene=new T.Scene(),camera=new T.Camera();scene.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));return {rt,uniforms,scene,camera}
}

export function createCinema(renderer,scene,sun,hemisphere,originalMaterial,outline,{lowPower=false}={}){
 let mode='original',env=null,pipeline=null,particle=null,reflectors=[],reflectionLoading=false,reflectionEnabled=false,lastShadow=0,lastFrame=0;
 const originalSky=scene.background,originalFog=scene.fog,origSun=sun.color.clone(),origSunIntensity=sun.intensity,origSunPos=sun.position.clone(),origHemi=hemisphere.color.clone(),origHemiGround=hemisphere.groundColor.clone(),origHemiIntensity=hemisphere.intensity;
 const originals=new WeakMap(),hidden=new WeakMap(),worldMaterials=new Map();
 let road=null,bike=null,helmet=null,body=null,liteRoad=null,liteSky=null;const projected=new T.Vector3(),point=new T.Vector3(),center=new T.Vector3(),bounds=new T.Vector2(),sunTarget=new T.Object3D();
 scene.add(sunTarget);
 const hdr=!!renderer.extensions.has('EXT_color_buffer_float');
 function init(){
  if(pipeline)return;
  env=environment(renderer,hdr&&!lowPower);pipeline=post(renderer,hdr);particle=dust();scene.add(particle);
  bike=physicalBike();helmet=physicalBike(true);body=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9,metalness:0,envMapIntensity:.4});body.userData.cinematicShared=true;
  const maps=roadTextures();road=new T.MeshStandardMaterial({color:0x777575,map:maps.map,normalMap:maps.normal,normalScale:new T.Vector2(.28,.28),roughnessMap:maps.rough,roughness:.78,metalness:.03,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3,envMapIntensity:.45});road.userData.cinematicShared=true;
 }
 function makeLite(){
  if(liteRoad)return;
  const maps=roadTextures();liteRoad=new T.MeshBasicMaterial({color:0xb7a49b,map:maps.map,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3});liteRoad.userData.cinematicShared=true;
  // Screen-sized dawn gradient made locally, no PMREM, post-processing or floating point target.
  liteSky=texture(4,128,(x,y)=>{const t=y/127,k=Math.pow(t,.72);return [Math.round(239-93*k),Math.round(158+9*k),Math.round(110+86*k),255]});liteSky.colorSpace=T.SRGBColorSpace;liteSky.wrapS=liteSky.wrapT=T.ClampToEdgeWrapping;liteSky.minFilter=T.LinearFilter;
 }
 function roadUV(o){if(o.geometry.attributes.uv)return;let a=o.geometry.attributes.position,uv=new Float32Array(a.count*2),n=new Float32Array(a.count*3);for(let j=0;j<a.count;j++){uv[j*2]=a.getX(j)*.42;uv[j*2+1]=a.getZ(j)*.42;n[j*3+1]=1}o.geometry.setAttribute('uv',new T.BufferAttribute(uv,2));o.geometry.setAttribute('normal',new T.BufferAttribute(n,3))}
 function liteConvert(o){if(!o.isMesh||o.userData.cinemaRole!=='road'||o.material===liteRoad)return;roadUV(o);originals.set(o,{material:o.material,cast:o.castShadow,receive:o.receiveShadow});o.material=liteRoad}
 function setStyle(value){if(originalMaterial.uniforms?.cinemaStyle)originalMaterial.uniforms.cinemaStyle.value=value;if(outline.uniforms?.cinemaStyle)outline.uniforms.cinemaStyle.value=value}
 function restore(o){let old=originals.get(o);if(old){o.material=old.material;o.castShadow=old.cast;o.receiveShadow=old.receive;originals.delete(o)}if(hidden.has(o)){o.visible=hidden.get(o);hidden.delete(o)}}
 function convert(o){
  if(!o.isMesh||!o.material||Array.isArray(o.material))return;
  if(o.userData.cinemaOverlay||o.material.userData?.cinematicShared)return;
  if(o.material===outline||o.isLineSegments){if(o.material===outline&&!hidden.has(o)){hidden.set(o,o.visible);o.visible=false;}return}
  let m=null,old=o.material,role=o.userData.cinemaRole;if(role==='convoy'&&o.geometry.attributes.wheelSpin)return;
  if(role==='road'){m=road;if(!o.geometry.attributes.uv){let a=o.geometry.attributes.position,uv=new Float32Array(a.count*2),n=new Float32Array(a.count*3);for(let j=0;j<a.count;j++){uv[j*2]=a.getX(j)*.42;uv[j*2+1]=a.getZ(j)*.42;n[j*3+1]=1}o.geometry.setAttribute('uv',new T.BufferAttribute(uv,2));o.geometry.setAttribute('normal',new T.BufferAttribute(n,3))}}
  else if(old===originalMaterial){m=role==='cloth'?body:role==='helmet'?helmet:role==='bike'||role==='convoy'?bike:body;}
  else if(old.isMeshToonMaterial||old.isMeshLambertMaterial){if(!worldMaterials.has(old)){const q=new T.MeshStandardMaterial({color:old.color,map:old.map||null,side:old.side,transparent:old.transparent,opacity:old.opacity,roughness:.88,metalness:.02,envMapIntensity:.4});q.userData.cinematicShared=true;worldMaterials.set(old,q)}m=worldMaterials.get(old)}
  if(m){originals.set(o,{material:old,cast:o.castShadow,receive:o.receiveShadow});o.material=m;if(role==='road')o.receiveShadow=true;}
 }
 function prepare(object){object.traverse(mode==='original'?restore:mode==='leve'?liteConvert:convert)}
 async function reflections(){
  if(reflectionLoading||reflectors.length)return;reflectionLoading=true;
  try{const {Reflector}=await import('three/addons/objects/Reflector.js');const surfaces=[];scene.traverse(o=>{if(o.userData.cinemaRole==='water')surfaces.push(o)});
   for(let o of surfaces){let g=o.geometry.clone();g.rotateX(Math.PI/2);const r=new Reflector(g,{color:0x718c9c,textureWidth:lowPower?256:512,textureHeight:lowPower?256:512,clipBias:.004});r.rotateX(-Math.PI/2);r.position.y=.018;r.userData.cinemaOverlay=true;r.visible=false;r.geometry.computeBoundingBox();scene.add(r);reflectors.push({original:o,mirror:r});}
  }catch(e){console.warn('Reflexos opcionais',e)}finally{reflectionLoading=false}
 }
 function setMode(next){
  if(!['original','leve','cinema','ultra'].includes(next))next='original';
  if(mode===next)return mode;
  if(next==='leve')makeLite();else if(next!=='original')try{init()}catch(e){console.warn('PBR indisponível; visual leve',e);next='leve';makeLite()}
  scene.traverse(restore);setStyle(0);mode=next;
  if(next==='original'){prepare(scene);scene.background=originalSky;scene.environment=null;scene.fog=originalFog;sun.color.copy(origSun);sun.intensity=origSunIntensity;sun.position.copy(origSunPos);sun.target.position.set(0,0,0);hemisphere.color.copy(origHemi);hemisphere.groundColor.copy(origHemiGround);hemisphere.intensity=origHemiIntensity;sun.castShadow=false;renderer.shadowMap.enabled=false;if(particle)particle.visible=false;for(let p of reflectors)p.mirror.visible=false;return mode}
  if(next==='leve'){setStyle(1);prepare(scene);scene.background=liteSky;scene.environment=null;scene.fog=new T.Fog(0xe6ad85,42,140);sun.color.setHex(0xffb77a);sun.intensity=2.1;sun.position.copy(sunDir).multiplyScalar(45);sun.target.position.set(0,0,0);hemisphere.color.setHex(0xffd5a9);hemisphere.groundColor.setHex(0x7b666d);hemisphere.intensity=1.08;sun.castShadow=false;renderer.shadowMap.enabled=false;if(particle)particle.visible=false;for(let p of reflectors)p.mirror.visible=false;reflectionEnabled=false;return mode}
  prepare(scene);scene.background=env.image;scene.environment=env.map.texture;scene.fog=new T.FogExp2(0xd2a88c,.011);sun.color.setHex(0xffcc9c);sun.intensity=2.5;hemisphere.color.setHex(0xffe1bc);hemisphere.groundColor.setHex(0x897c75);hemisphere.intensity=.8;
  sun.target=sunTarget;sun.castShadow=true;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;sun.shadow.mapSize.set(lowPower?512:1024,lowPower?512:1024);sun.shadow.camera.left=-15;sun.shadow.camera.right=15;sun.shadow.camera.top=15;sun.shadow.camera.bottom=-15;sun.shadow.camera.near=.5;sun.shadow.camera.far=75;sun.shadow.bias=-.0002;sun.shadow.normalBias=.035;sun.shadow.camera.updateProjectionMatrix();sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
  particle.visible=true;reflectionEnabled=next==='ultra';if(reflectionEnabled)reflections();return mode
 }
 function update(now,p,camera,riders,moving=true){
  if(mode==='original'||mode==='leve')return;center.set(p.x,p.y||0,p.z);point.copy(center).addScaledVector(sunDir,36);sun.position.copy(point);sunTarget.position.copy(center);sunTarget.updateMatrixWorld();
  for(let r of riders.values())if(r.loaded){let near=r.g.position.distanceToSquared(center)<144;r.g.traverse(o=>{if(o.isMesh&&o.material!==outline)o.castShadow=near&&o.material.userData?.cinematicShared===true})}
  if(now-lastShadow>110){sun.shadow.needsUpdate=true;lastShadow=now}
  particle.position.copy(center);particle.material.uniforms.time.value=now*.001;particle.material.uniforms.strength.value=mode==='ultra'?.23:.12;
  for(let r of reflectors)r.mirror.visible=false;
  if(reflectionEnabled){let best=null,dist=Infinity;for(let r of reflectors){const box=r.mirror.geometry.boundingBox,world=r.mirror.localToWorld(box.getCenter(new T.Vector3()));let d=world.distanceToSquared(center);if(d<dist){best=r;dist=d}}if(best&&dist<4000000)best.mirror.visible=true}
  projected.copy(camera.position).addScaledVector(sunDir,100).project(camera);
  pipeline.uniforms.sun.value.set(projected.x*.5+.5,projected.y*.5+.5);
  const inView=projected.z<1&&Math.abs(projected.x)<1.5&&Math.abs(projected.y)<1.5;
  pipeline.uniforms.rays.value=inView?(mode==='ultra'?.33:.15):0;
  pipeline.uniforms.motion.value=moving?(mode==='ultra'?.002:.001):0;pipeline.uniforms.bloom.value=mode==='ultra'?.34:.19;lastFrame=now;
 }
 function render(camera){
  if(mode==='original'||mode==='leve'||!pipeline){renderer.render(scene,camera);return}
  renderer.getDrawingBufferSize(bounds);const scale=mode==='ultra'?(lowPower?.78:1):.82,w=Math.max(1,Math.floor(bounds.x*scale)),h=Math.max(1,Math.floor(bounds.y*scale));
  if(pipeline.rt.width!==w||pipeline.rt.height!==h){pipeline.rt.setSize(w,h);pipeline.uniforms.texel.value.set(1/w,1/h)}
  try{renderer.setRenderTarget(pipeline.rt);renderer.render(scene,camera)}finally{renderer.setRenderTarget(null)}renderer.render(pipeline.scene,pipeline.camera);
 }
 return {setMode,prepare,update,render,get mode(){return mode},get hdr(){return hdr},get reflectionReady(){return reflectors.length>0}};
}
