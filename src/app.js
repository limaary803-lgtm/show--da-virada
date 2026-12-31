import {createCompatibleRenderer} from './webgl-compat.js';
import {isNpr,loadNpr,nprCatalog,nprInfo,nprExtras,eventNprModel} from './npr-original.js';
import {LEADER_GAP,activeMoveRow,movementPose,movementPhase,mergeGap,gapShift,makeHelmet} from './convoy-movement.js';
import {createReactionController} from './camera-reactions.js';
import {createCelebration,CELEBRATION_SECONDS} from './celebration-v38.js';
import {assignRiderHandles} from './rider-handles.js';
import {createGeoStream,terrainHeight} from './geo-stream.js';
import {trafficSections,OPPOSITE_CENTER,OPPOSITE_WIDTH,WAIT_SIDE} from './traffic-layout.js';
import {compatibleModel,compatibleLook} from './v42-compat.js';
let geoStream;
import {createPitMotion,choosePit} from './pit-motion.js?v=pit3';
import {dragDrone,pinchDrone,isScenePointer,smoothDrone,glideDrone} from './director-gesture.js?v=panels5';
import {createFrameRecorder} from './frame-recorder.js?v=host2';
import {automaticShot,directorPose} from './auto-director.js';
import {createAutomaticRecorder} from './auto-recorder.js';
import {createFormation,ROAD_WIDTH,LANES,SPACING} from './formation.js';
import {groundedPose,roadStations,ROAD_SURFACE_Y,headAnchor} from './bike-ground.js';
import {normalizeQuality,qualityProfile} from './graphics-quality.js';
import {isImported,loadImported} from './mesh-catalog.js?v=malhas3';
import {createPace,showoff} from './ride-motion.js';
import {createGarage} from './garage.js?v=malhas3';
import {createMotoAudio} from './soundscape.js?v=host2';
import {stuntPose,actionDuration,actionBeforeStart} from './stunt-motion.js?v=burn1';
import {createRideEffects} from './effects.js?v=burn1';
import * as THREE from 'three';
import {createCinema} from './cinema.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ROUTE as RAW_ROUTE,MARKS,REAL_KM,LANDMARKS} from './route-data.js';
import {createMotion} from './motion.js?v=burn1';
import {initPanel,publishRide,requestConvoyMove} from './panel.js?v=malhas3';
import {installLandmarks} from './landmarks.js?v=burn1';
import {installTunnel,tunnelMix,tunnelBounds} from './morro-tunnel.js?v=burn1';
import {STOPS,installStops,stopPoints,standing,spectatorGeometry,spectatorFacing} from './stops.js?v=force2a';
const ROUTE=RAW_ROUTE.filter((p,i,a)=>!i||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>.01);
import {cockpit,rider,nameplateHeight,bikeTrim,material as fabricaMat,bikeLOD,sourceMaterial,variants,flatten,detailBike,outlineMaterial,visorMaterial,edgeMaterial} from './fabrica.js?v=malhas3';
const $=id=>document.getElementById(id),N=10200,SPAN=(Math.ceil(N/LANES)-1)*SPACING+LEADER_GAP,PERIOD=3000,VALID=/^@[a-z0-9_.]{1,30}$/;
const MODELS={crossnew:"Motocross (malha detalhada)",diavel:"Ducati Diavel",mt25:"Yamaha MT-25",yamaharetro:"Yamaha clássica",bonneville:"Triumph Bonneville",z1000:"Kawasaki Z1000",tenere250:"Yamaha Ténéré 250",zh2:"Kawasaki Z H2",yamahanaked:"Yamaha Naked (malha enviada)",pop:'Honda Pop 110i',titan:'Honda Titan 160',biz:'Honda Biz',bros:'Honda Bros',crosser:'Yamaha Crosser',lander:"Yamaha Lander 250",ybr:'Yamaha YBR',cb300:'Honda CB 300',cbr650:'Honda CBR 650',cf400:'CFMoto 400',tenere:'Yamaha Ténéré 600',africa:"Honda Africa Twin CRF1000L",s1000:'BMW S1000RR',xre:'Honda XRE 300',cb500x:'Honda CB 500X',moped:'Bicicleta motorizada / ciclomotor',touring3d:'Trail Adventure',sport3d:'Esportiva carenada',cross3d:'Motocross',scooter3d:'Scooter clássica',cg125:'Honda CG 125 (recriação)',hayabusa:'Suzuki Hayabusa (recriação)',delivery:'Moto de entrega com baú'};
const trialParams=new URLSearchParams(location.search);
const pendingTrial=trialParams.get('teste')==='1'&&!trialParams.has('organizador')&&trialParams.get('admin')!=='1'&&trialParams.get('obs')!=='1';
Object.assign(MODELS,{atv:"Quadriciclo ATV",repsol93:"Repsol 93 (moto de pista)"});
Object.assign(MODELS,{ml125:"Honda ML 125",titan150:"Honda CG Titan 150",titanclassic:"Honda Titan clássica",panigale:"Ducati Panigale",z50:"Honda Z50",componente31:"Moto urbana (malha enviada)",untitled:"Moto street (malha enviada)"});
const keys=Object.keys(nprCatalog),ambientKeys=keys,leaderOnly=[];
const catalog={...nprCatalog};Object.assign(MODELS,catalog);
for(const [id,name] of Object.entries(catalog))$('guest-bike').add(new Option(name,id));$('guest-bike').value='npr00';
const obs=new URLSearchParams(location.search).get('obs')==='1';if(obs)document.body.classList.add('obs');$('obs').href='?obs=1';
let rideEffects,ambientEffects=[],effectAnchors=[],effectSlots=new Map();let cinema=null,cinemaShaderError=false,own=null,scene,camera,renderer,frame=0,shot=0,auto=false,ready=false,fallbackMode=false;let guestSlot=8;const leaders={0:{name:"Ary",handle:"@a_rysousa",model:"cf400",appearance:{bike_color:"2b76c8"}},1:{name:"Júnior",handle:"@sousa_ajunior",model:"cbr650",appearance:{bike_color:"276fba"}},2:{name:"Vinícius",handle:"@vini",model:"cf400"},3:{name:"Thiago",handle:"@Thiago_wvs",model:"cross3d"}};const roster=new Map();let riderHandles=[];let guestLook={gender:'male',helmet:'sl2',color:'286cdf',passenger:'none',passenger_helmet:'sl2'},arenaActive=false,sceneStarting=false;let focusSlot=obs?0:guestSlot,guestModel='npr00',activeMove=null,lastActionAt=0,photoURL=null,contextLost=false;
const models=new Map(),loader=new GLTFLoader(),palette=[0xe95a37,0x2f6fce,0xc9bd20,0x26a785,0xcf2f61,0x555d70],riders=new Map();
const hashCache=new Map();const h=x=>{if(hashCache.has(x))return hashCache.get(x);let n=2166136261;for(const c of String(x))n=Math.imul(n^c.charCodeAt(0),16777619);n>>>=0;hashCache.set(x,n);return n};
const motion=createMotion(ROUTE,SPAN,PERIOD),LEN=motion.len,pace=createPace(SPAN,SPACING,LANES);
const highwayStart=MARKS.find(m=>m.kind==='via').distance,highwayEnd=MARKS.find(m=>m.kind==='centrobc').distance-600;
const dualSections=trafficSections(LANDMARKS,LEN,SPAN);for(const x of dualSections)motion.addCarriageway(x.start,x.end,OPPOSITE_CENTER);
const dualAt=d=>dualSections.some(x=>d>=x.start&&d<=x.end);
function smooth(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
function heightAt(d){if(d<=180)return 0;return terrainHeight(d)*smooth((d-180)/160)}
function sample(d,lane=1.5,out={}){motion.sample(d,lane,out);out.y=heightAt(d);return out}
let eventEpoch=0,clockOffset=0;let localPreview=obs?null:{distance:Math.floor(guestSlot/LANES)*SPACING,offset:Math.floor(guestSlot/LANES)*SPACING,start:performance.now()},stopState=null,stopPending=false,pitRequest=0;
const convoyMoves=new Map();let moveRequestBusy=false,celebration=null,finalFog=null,finalStart=0;
let gateReady=false,gateStart=0,gateRevision=-1,organizer=false,directorAuto=false,lastDirectorFollow=0,activityQueue=[];
function elapsed(){return gateReady&&gateStart?Math.max(0,(Date.now()+clockOffset-gateStart)/1000):0}
function movingNow(){return gateReady&&gateStart>0&&Date.now()+clockOffset>=gateStart&&elapsed()<PERIOD}
function updateGateUI(){const finished=gateReady&&elapsed()>=PERIOD,waiting=!movingNow()&&!finished;const countdown=gateStart?Math.ceil((gateStart-Date.now()-clockOffset)/1000):0;$('start-banner').hidden=!waiting&&!finished;$('start-banner').textContent=finished?'ROLÊ DA VIRADA 2027 · Obrigado por fazer parte!':countdown>0?'Largada em '+countdown+' s':'Aguardando o START do organizador';for(const id of ['wheelie','slow','visit-stop'])if($(id))$(id).disabled=!movingNow()||fallbackMode||!!stopState||stopPending;if($('ride-stop'))$('ride-stop').disabled=!movingNow()||fallbackMode||!!stopState||stopPending||!!currentConvoyMove(guestSlot);if($('burnout'))$('burnout').disabled=movingNow()||elapsed()>=PERIOD||fallbackMode;if($('rev'))$('rev').disabled=finished||fallbackMode;if($('boost'))$('boost').disabled=finished||fallbackMode;}
function acceptGate(row){if(row.revision<gateRevision)return;const changed=gateRevision>=0&&gateRevision!==row.revision;gateReady=true;gateRevision=row.revision;gateStart=Date.parse(row.started_at)||0;if(changed){convoyMoves.clear();clearStop();pace.reset();activeMove=null;remoteStates.clear();localPreview=null;lastHead=null;lastCaption=-1;setFocus(guestSlot);droneTarget=droneCursor=focusSlot;droneYaw=0}updateGateUI()}
function progress(){const t=Math.min(PERIOD+CELEBRATION_SECONDS,elapsed());if(!gateReady||!gateStart||Date.now()+clockOffset<gateStart)return {t:0,head:0};
 if(t>=PERIOD)return {t,head:LEN-5};
 if(localPreview&&(organizer||localPractice)){const offset=localPreview.offset||0;let pt=Math.min(PERIOD,motion.toTime(Math.max(0,localPreview.distance-offset))+(performance.now()-localPreview.start)/1000);return {t:pt,head:Math.min(LEN-5,motion.toDistance(pt)+offset)}}
 const brake=22,scale=(LEN-5)/(LEN+SPAN),start=PERIOD-brake,startD=motion.toDistance(start)*scale;
 const head=t<=start?motion.toDistance(t)*scale:startD+(LEN-5-startD)*(2*(t-start)/brake-((t-start)/brake)**2);
 return {t,head}
}
function currentConvoyMove(i){const r=convoyMoves.get(i);if(!r||elapsed()>=PERIOD)return null;const now=Date.now()+clockOffset;return activeMoveRow(r,now,gateRevision)?r:null}
let cachedGapAt=0,cachedGaps=[];
function currentGaps(){const now=Date.now()+clockOffset;if(now-cachedGapAt>=30||now<cachedGapAt){cachedGapAt=now;cachedGaps=[];for(const r of convoyMoves.values()){if(r.kind!=='front')continue;const g=mergeGap(r,now,formation.coord(r.slot),gateRevision);if(g)cachedGaps.push(g)}}return cachedGaps}
let poseCache=new Map(),poseBucket=-1;function specialPose(i){if(!convoyMoves.has(i))return null;const now=Date.now()+clockOffset,bucket=Math.floor(now/25);if(bucket!==poseBucket){poseCache.clear();poseBucket=bucket}if(poseCache.has(i))return poseCache.get(i);const r=currentConvoyMove(i),pose=r?movementPose(r,now,formation.coord(i),gateRevision):null;poseCache.set(i,pose);return pose}
function specialCenter(i){const k=specialPose(i);return k?Math.max(0,Math.min(N-1,Math.round((k.behind-LEADER_GAP)/SPACING)*LANES)):null}
function receiveMovement(rows,offset){poseCache.clear();const before=[...convoyMoves.values()].map(r=>r.slot+':'+r.kind+':'+r.berth).join(',');convoyMoves.clear();for(const r of rows)convoyMoves.set(Number(r.slot),r);if(Number.isFinite(offset))clockOffset=offset;if(before!==rows.map(r=>r.slot+':'+r.kind+':'+r.berth).join(','))lastLOD=0}
async function convoyCommand(op){if(moveRequestBusy||!own||stopState||!movingNow()||(organizer&&!op.startsWith('leader_'))||(!organizer&&op.startsWith('leader_')))return;
 if(localPractice){
  const now=Date.now()+clockOffset,iso=x=>new Date(x).toISOString();
  if(op==='return'&&movementPhase(currentConvoyMove(guestSlot),now,gateRevision)==='queued')convoyMoves.delete(guestSlot);
  else if(op==='front'&&!currentConvoyMove(guestSlot)){
   const base=formation.coord(guestSlot),dep=now+2000,arr=dep+1000*(8+Math.max(5,Math.ceil((base.behind-.5)/48))),hold=arr+60000,end=hold+1000*(8+Math.max(5,Math.ceil((base.behind-.5)/8)));
   convoyMoves.set(guestSlot,{slot:guestSlot,kind:'front',berth:0,revision:gateRevision,started_at:iso(now),departure_at:iso(dep),phase_at:iso(arr),hold_until:iso(hold),ends_at:iso(end),heartbeat_until:iso(end+1000)});
   pace.reset();activeMove=null;setFocus(guestSlot);
  }
  updateMovementUI();return;
 }
 moveRequestBusy=true;try{
 const r=await requestConvoyMove(op);pace.reset();activeMove=null;setFocus(guestSlot);if(r.row){convoyMoves.set(guestSlot,r.row);poseCache.clear();}else if(op==='return')convoyMoves.delete(guestSlot);
 }catch(e){$('action-status').textContent=e.message;}finally{moveRequestBusy=false;updateMovementUI()}
}
function updateMovementUI(){
 const r=currentConvoyMove(guestSlot),now=Date.now()+clockOffset,phase=movementPhase(r,now,gateRevision),front=[...convoyMoves.values()].filter(x=>x.kind==='front'&&activeMoveRow(x,now,gateRevision)).length;
 if(!$('front-spot'))return;
 $('front-spot').textContent='Ir para a frente · '+front+'/8';$('front-spot').disabled=!!phase||!movingNow()||organizer||moveRequestBusy||!!stopState;
 $('free-spot').disabled=localPractice||$('front-spot').disabled;$('return-spot').hidden=!phase;$('return-spot').disabled=!['queued','free','transfer'].includes(phase)||moveRequestBusy;
 const label=phase==='leader_slow'?'Líder · à esquerda, deixando o comboio passar':phase==='leader_resume'?'Líder · retornando à frente':phase==='front'?'Destaque · '+Math.max(0,Math.ceil((Date.parse(r.hold_until)-now)/1000))+' s':phase==='free'?'Modo livre · até 20 fileiras':phase==='return'?'Desacelerando · voltando à vaga':phase==='queued'?'Aguardando a moto da frente…':phase==='merge'?'Desacelerando e entrando à esquerda…':phase==='overtake'?'Ultrapassando o comboio…':phase==='arriving'?'Chegando ao destaque…':phase==='transfer'?'Indo para o espaço reservado…':'';
 if(organizer){$('slow').setAttribute('aria-pressed',String(phase==='leader_slow'));$('boost').setAttribute('aria-pressed',String(phase==='leader_resume'))};$('convoy-move-status').textContent=label;$('convoy-move-status').hidden=!label;
}


const formation=createFormation(sample,motion.bank,h,SPAN,LEN,{chaotic:true});
function rideCollision(head,behind,range=10){
 const row=Math.round(behind/SPACING),near=[],seen=new Set();
 for(let i=Math.max(0,(row-range-Math.ceil(LEADER_GAP/SPACING))*LANES);i<Math.min(N,(row+range+1)*LANES);i++){
  if(i===guestSlot||!visibleSlot(i))continue;seen.add(i);
  const remote=remoteStates.get(i);
  if(remote){const k=slotPos(i,head);near.push([head-k.distance,k.side]);}
  else{const k=formation.coord(i);near.push([k.behind,k.side]);}
 }
 for(const [i,r] of remoteStates){if(i===guestSlot||seen.has(i)||!visibleSlot(i))continue;const k=slotPos(i,head);if(Math.abs(head-k.distance-behind)<32)near.push([head-k.distance,k.side])}
 const lateral=guestModel==='atv'?1.15:.96;
 const buckets=new Map();for(const q of near){const key=Math.floor(q[0]/2.1);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(q);}
 return (b,x)=>{const key=Math.floor(b/2.1);for(let k=key-1;k<=key+1;k++)for(const [q,y] of buckets.get(k)||[])if(((b-q)/2.1)**2+((x-y)/lateral)**2<1)return true;return false;};
}
const remoteStates=new Map(),ZERO={pitch:0,advance:0,rev:0,wave:0,burn:0,burnTravel:0};let lastSend=0,wasMoving=false,lastKind='';
function remoteEvent(row){const i=mapLeader(row).slot,stamp=Date.parse(row.updated_at);if((i===guestSlot&&own)||!Number.isInteger(i)||i<0||i>=N||!Number.isFinite(stamp))return;let old=remoteStates.get(i);if(old?.stamp>=stamp)return;if(row.action==='free'){remoteStates.delete(i);return;}if(old&&(['pit','free'].includes(old.row.action)||['pit','free'].includes(row.action))&&old.row.action!==row.action)old=null;remoteStates.set(i,{...old,stamp,row,offset:old?.offset??row.offset_m,side:old?.side??row.side,clearance:old?.clearance??row.clearance});if(row.action!=='none'&&row.action!=='pit'&&row.action!=='free'&&(!old||row.action!==old.row.action||row.elapsed_ms<old.row.elapsed_ms)&&Date.now()+clockOffset-stamp<1500&&Math.abs(i-focusSlot)<70)motoAudio.nearby(row.action,bikeType(i))}
function tickRemote(dt){const now=Date.now()+clockOffset,a=1-Math.exp(-dt*6);for(const [i,r] of remoteStates){const fresh=now-r.stamp<9000;for(const [k,key] of [['offset','offset_m'],['side','side'],['clearance','clearance']])r[k]+=((fresh?r.row[key]:0)-r[k])*a;if(!fresh&&['pit','free'].includes(r.row.action)){remoteStates.delete(i);continue}if(!fresh&&Math.abs(r.offset)<.03&&r.side<.01&&r.clearance<.01)remoteStates.delete(i)}}
function remoteRow(i,r){if(r.row.action==='pit')return Math.max(0,Math.min(N-1,Math.round((progress().head-r.offset)/SPACING)*LANES));return Math.max(0,Math.min(N-1,Math.round((formation.coord(i).behind-LEADER_GAP-r.offset)/SPACING)*LANES))}
function extraSlots(lo,hi){const result=[];for(const [i] of convoyMoves){const n=specialCenter(i);if(n!==null&&n>=lo&&n<hi)result.push(i)}for(const [i,r] of remoteStates){const n=remoteRow(i,r);if((n>=lo&&n<hi)||i===focusSlot)result.push(i)}return result}
function slotPos(i,head,out={},advance=0){
 const base=formation.coord(i),shift=gapShift(i,base,currentGaps()),special=specialPose(i);
 if(special){const d=head-special.behind-(special.phase==='queued'?shift:0);formation.road(d,special.side,out);out.distance=d;out.side=special.side;out.bank=motion.bank(d)+(special.steer||0)*.45;out.angle+=special.steer||0;return out}
 if(i===guestSlot&&pace.pose){const d=head-pace.pose.behind-shift;formation.road(d,pace.pose.side,out);out.distance=d;out.side=pace.pose.side;out.bank=motion.bank(d);return out}
 const r=remoteStates.get(i);if((i!==guestSlot||!own)&&r){if(r.row.action==='pit'){formation.road(r.offset,r.side,out);out.distance=r.offset;out.side=r.side;out.bank=0;return out}const d=head-base.behind-shift+Math.max(-formation.retreatLimit(i),Math.min(0,r.offset||0)),side=base.side+(r.clearance>.8?(r.side-.5)*.7:0);formation.road(d,side,out);out.distance=d;out.side=side;out.bank=motion.bank(d);return out;}
 const d=head-base.behind-shift;formation.road(d,base.side,out);out.distance=d;out.side=base.side;out.bank=motion.bank(d);return out
}
function syncRide(now){if(!own||!rehearsalMode||localPractice||elapsed()>=PERIOD)return;if(stopState){if(now-lastSend>900||lastKind!=='pit'){publishRide({action:'pit',offset_m:stopState.motion.distance,side:stopState.motion.lateral,clearance:0,mode:0,elapsed_ms:0});lastSend=now;lastKind='pit';wasMoving=true}return}const a=activeMove,kind=a&&now-a.start<a.duration?a.kind:'none',moving=!!(pace.mode||pace.side>.01||Math.abs(pace.offset)>.01||kind!=='none');if((moving||wasMoving)&&(now-lastSend>900||kind!==lastKind||!moving)){publishRide({offset_m:pace.offset,side:pace.side,clearance:pace.clearance,mode:pace.mode,action:kind,elapsed_ms:kind==='none'?0:Math.round(now-a.start)});lastSend=now;wasMoving=moving;lastKind=kind}}

function zone(d){const tunnel=tunnelBounds(LANDMARKS);if(d>=tunnel.start&&d<=tunnel.end)return 'Túnel do Morro do Boi';let name=MARKS[0].name;for(let m of MARKS)if(d>=m.distance)name=m.name;return name}
let rehearsalMode=true,localPractice=false;function updateUI(){ $('count').textContent='';$('status').textContent=localPractice?'● Teste local':rehearsalMode?'● Teste aberto':'● Evento';}
// Teste de visitação: não consulta, mostra ou altera inscrições.
function selectedSlot(){return focusSlot}
function centerSlot(i){const special=specialCenter(i);if(special!==null)return special;return i===guestSlot&&pace.pose?Math.min(N-1,pace.row(guestSlot)):remoteStates.has(i)?remoteRow(i,remoteStates.get(i)):i}
let lastPaceUI=null;function paceUI(){if(!$('slow')||lastPaceUI===pace.mode)return;lastPaceUI=pace.mode;$('boost').setAttribute('aria-pressed',String(pace.mode>0));$('slow').setAttribute('aria-pressed',String(pace.mode<0))}
function setFocus(i){if(stopState||stopPending)return;focusSlot=nearestActive(Math.max(0,Math.min(N-1,Math.round(i))));lastLOD=0;orbitYaw=0;orbitPitch=0;zoom=1;if(organizer){droneVelocity=0;droneTarget=droneCursor=focusSlot;droneYaw=0}syncTour()}
function leaderSlot(handle){const normalized=String(handle||'').trim().toLowerCase();for(const [slot,p] of Object.entries(leaders))if(p.handle.toLowerCase()===normalized)return Number(slot);return null}
function mapLeader(p){const slot=leaderSlot(p.handle);return slot===null?p:{...leaders[slot],...p,handle:leaders[slot].handle,slot}}
function visibleSlot(i){return (i===guestSlot&&!!own)||(!localPractice&&roster.get(i)?.online===true)}
function activeSlots(){return [...new Set([...(own?[guestSlot]:[]),...Array.from(roster.keys()).filter(visibleSlot)])].sort((a,b)=>a-b)}
function nearestActive(i){const slots=activeSlots();return slots.reduce((best,n)=>Math.abs(n-i)<Math.abs(best-i)?n:best,slots[0]??guestSlot)}
function participant(i){return (own&&i===guestSlot?own:null)||roster.get(i)||leaders[i];}
function refreshRiderHandles(){riderHandles=[];for(const i of activeSlots())riderHandles[i]=participant(i)?.handle}
function syncTour(){ $('tour-range').value=focusSlot;if($('director-range'))$('director-range').value=focusSlot;const p=participant(focusSlot);$('tour-position').textContent='Seguindo '+(riderHandles[focusSlot]||p?.handle||p?.name||MODELS[bikeType(focusSlot)]); }
$('tour-front').onclick=()=>setFocus(0);$('tour-middle').onclick=()=>setFocus(Math.floor(N/2));$('tour-end').onclick=()=>setFocus(N-1);$('tour-own').onclick=()=>setFocus(guestSlot);$('tour-range').oninput=e=>{$('tour-position').textContent='Explorando comboio'};$('tour-range').onchange=e=>setFocus(Number(e.target.value));for(let m of MARKS)$('landmark-select').add(new Option(m.name,m.kind));if(!obs){$('landmark-select').value='beira';$('preview-note').textContent='Ensaio local: saída da Beira-Mar Norte.'}$('landmark-select').onchange=e=>{if(stopState||(!organizer&&!localPractice)||!movingNow()){$('landmark-select').value='';return;}pace.reset();paceUI();let mark=MARKS.find(x=>x.kind===e.target.value);localPreview=mark?{distance:Math.max(0,mark.distance-25+Math.floor(focusSlot/LANES)*SPACING),offset:Math.floor(focusSlot/LANES)*SPACING,start:performance.now()}:null;setFocus(focusSlot);$('preview-note').textContent=mark?'Prévia local do trecho · o passeio compartilhado continua independente.':'Percurso sincronizado pelo relógio do ensaio.';lastCaption=-1;};$('tour-prev').onclick=()=>setFocus(focusSlot-LANES);$('tour-next').onclick=()=>setFocus(focusSlot+LANES);
const mat=c=>new THREE.MeshToonMaterial({color:c});
const mats=new Map(); const M=c=>mats.get(c)|| (mats.set(c,mat(c)),mats.get(c));
function mesh(g,c,p,parent=scene){let m=new THREE.Mesh(g,M(c));m.position.set(...p);parent.add(m);return m}
function box(w,y,d,c,p,parent=scene){return mesh(new THREE.BoxGeometry(w,y,d),c,p,parent)}
function ball(x,y,z,c,p,parent){let a=mesh(new THREE.SphereGeometry(1,14,10),c,p,parent);a.scale.set(x,y,z);return a}
function beam(a,b,r,c,parent){let aa=new THREE.Vector3(...a),bb=new THREE.Vector3(...b),d=bb.clone().sub(aa);let o=mesh(new THREE.CylinderGeometry(r,r,d.length(),10),c,aa.clone().add(bb).multiplyScalar(.5).toArray(),parent);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o}

function loadModel(id){if(nprExtras[id])return loadNpr(nprExtras[id].pilot).then(()=>loadBaseModel(id));return loadBaseModel(id)}
function loadBaseModel(id){if(isNpr(id)){if(!models.has(id))models.set(id,loadNpr(id).then(()=>new THREE.Group()).catch(e=>{models.delete(id);throw e}));return models.get(id)}if(isImported(id)){if(!models.has(id))models.set(id,loadImported(id).then(()=>new THREE.Group()).catch(e=>{models.delete(id);throw e}));return models.get(id)}if(!models.has(id))models.set(id,loader.loadAsync('./assets/'+({cg125:'ybr',hayabusa:'s1000',delivery:'titan'}[id]||id)+'.glb').then(g=>{const root=g.scene; const box3=new THREE.Box3().setFromObject(root); root.position.y-=box3.min.y;root.updateMatrixWorld(true);return root}).catch(e=>{console.error('Modelo',id,e);models.delete(id);throw e}));return models.get(id)}
const lods=new Map(),lodLoading=new Map();
function lodKey(id,opts={}){const trim=bikeTrim(opts),a=opts.appearance||{},custom=trim||Object.keys(a).length||opts.gender||opts.passenger;return id+(custom?':'+JSON.stringify([trim,opts.gender,opts.helmet,opts.color,opts.passenger,opts.passenger_helmet,a]):'')+(opts.horizon?':horizon':opts.far?':far':'')}
function loadLOD(id,opts={}){const key=lodKey(id,opts);if(lods.has(key))return Promise.resolve(lods.get(key));if(lodLoading.has(key))return lodLoading.get(key);const promise=(opts.horizon&&!isNpr(id)?Promise.resolve(null):loadModel(id)).then(async root=>{if(!opts.horizon)await new Promise(r=>setTimeout(r,16));const g=bikeLOD(root,id,opts);g.setAttribute('burnoutTravel',new THREE.InstancedBufferAttribute(new Float32Array(opts.horizon?2048:256),1).setUsage(THREE.DynamicDrawUsage));const m=new THREE.InstancedMesh(g,fabricaMat,opts.horizon?2048:256);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.userData.lastUsed=performance.now();m.userData.cinemaRole='convoy';scene.add(m);cinema?.prepare(m);lods.set(key,m);return m}).catch(e=>{console.warn('Modelo distante',id,e);return null}).finally(()=>lodLoading.delete(key));lodLoading.set(key,promise);return promise}

function bikeType(i){return eventNprModel(i===guestSlot&&own?guestModel:compatibleLook(roster.get(i)||leaders[i]||{}).model||leaders[i]?.model||ambientKeys[h(i)%ambientKeys.length])}
function bio(i){return compatibleLook(i===guestSlot&&own?guestLook:roster.get(i)||leaders[i]||makeHelmet(i));}
function bioKey(i){let o=bio(i);return [o.gender,o.helmet,o.color,o.passenger,o.passenger_helmet,bikeTrim(o),JSON.stringify(o.appearance||{})].join(':')}
function label(s){let cv=document.createElement('canvas');cv.width=1024;cv.height=160;let ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.strokeStyle='#17191e';ctx.lineWidth=12;ctx.font='bold 66px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeText(s,512,80,980);ctx.fillText(s,512,80,980);let a=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),depthTest:true}));a.scale.set(Math.min(4.0,Math.max(1.55,.115*s.length)),.36,1);a.position.y=2.35;return a}
function riderBody(g,id,opts={}){let {body,head,visor}=rider(id,false,opts),b=new THREE.Mesh(body,fabricaMat),q=new THREE.Mesh(head,fabricaMat);b.userData.cinemaRole='cloth';q.userData.cinemaRole='helmet';const bo=new THREE.Mesh(body,outlineMaterial),ho=new THREE.Mesh(head,outlineMaterial);g.add(bo,ho,b,q);const isPilot=opts.passenger!==true;if(isPilot){q.userData.pilotHead=ho.userData.pilotHead=true;g.userData.pilotBody=b;g.userData.pilotOutline=bo}if(visor){const vm=new THREE.Mesh(visor,visorMaterial);if(isPilot)vm.userData.pilotHead=true;g.add(vm)}if(opts.passenger&&opts.passenger!=='none'&&opts.passenger!==true){riderBody(g,id,{gender:opts.passenger,helmet:opts.passenger_helmet||'sl2',color:opts.appearance?.passenger_color||'252a30',appearance:opts.appearance,passenger:true})}return q}
const mobile=matchMedia('(max-width: 760px)').matches||navigator.maxTouchPoints>0&&matchMedia('(pointer: coarse)').matches, lowPower=mobile||((navigator.hardwareConcurrency||4)<=4)||(navigator.deviceMemory||8)<=4;const matrix=new THREE.Matrix4(),quat=new THREE.Quaternion(),pos=new THREE.Vector3(),scale=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0),temp={};
let qualityMode='maximum';try{qualityMode=normalizeQuality(localStorage.getItem('role-graphics-v42'))}catch{}
let quality=qualityProfile(qualityMode,lowPower,devicePixelRatio||1);
const graphicsSelectors=()=>[$('graphics-select'),$('director-graphics-select')].filter(Boolean);
function syncGraphicsControls(disabled=false){for(const el of graphicsSelectors()){el.value=qualityMode;el.disabled=disabled}
 const note=$('graphics-note');if(note)note.textContent=disabled?'Disponível quando o 3D iniciar.':quality.low?'Modo leve · menos pixels e detalhes distantes.':'Cartoon NPR original · definição máxima.';
}
function applyGraphicsMode(mode){qualityMode=normalizeQuality(mode);quality=qualityProfile(qualityMode,lowPower,devicePixelRatio||1);
 try{localStorage.setItem('role-graphics-v42',qualityMode)}catch{}
 mobileRange=quality.range;renderSamples=renderSum=0;lastLOD=0;lastKitAt=-Infinity;
 if(renderer&&!fallbackMode){renderer.setPixelRatio(quality.pixelRatio);cinema?.setMode('original');if(finalFog){finalFog.near=quality.low?48:75;finalFog.far=quality.low?90:lowPower?135:185;if(elapsed()<PERIOD){scene.fog.near=finalFog.near;scene.fog.far=finalFog.far;}}}
 syncGraphicsControls(fallbackMode);
}
const nameplates=new Map(),renderedNameSlots=new Set(),labelPositions=new Float32Array(N*3),groundTemp={};
const tagWorld=new THREE.Vector3(),tagScreen=new THREE.Vector3();
function rememberAnchor(i,anchor,transform){if(!anchor)return;tagWorld.fromArray(anchor).applyMatrix4(transform);const a=i*3;labelPositions[a]=tagWorld.x;labelPositions[a+1]=tagWorld.y;labelPositions[a+2]=tagWorld.z;renderedNameSlots.add(i)}
function groundGroup(g,k,wheels,stunt=0,bank=k.bank||0){const p=groundedPose(wheels,k.grade,stunt,bank,groundTemp);g.position.set(k.x,k.y+p.lift,k.z);g.rotation.set(p.pitch,k.angle,p.bank,'YXZ');g.userData.roadGrade=k.grade||0;return p}

function riderLabel(name,online){
 const cv=document.createElement('canvas');cv.width=1024;cv.height=160;
 const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.strokeStyle='#17191e';ctx.lineWidth=10;
 ctx.font='bold 70px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.strokeText(name,532,80,920);ctx.fillText(name,532,80,920);ctx.fillStyle=online?'#80ff84':'#aab2b3';ctx.beginPath();ctx.arc(32,80,14,0,Math.PI*2);ctx.fill();
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),depthTest:true,depthWrite:false,transparent:true}));
 sprite.scale.set(Math.min(4.6,Math.max(1.55,.12*name.length)),.38,1);return sprite;
}
function updateNameplates(head,now,s,current,viewCamera=camera,plates=nameplates){
 const candidates=[],maxDistance=quality.labelDistance,maxCount=quality.labels;
 viewCamera.updateMatrixWorld();
 for(const i of renderedNameSlots){
  if((stopState&&i===guestSlot)||(s===4&&i===current))continue;
  const name=riderHandles[i];if(!name)continue;
  const r=riders.get(i);
  if(plates!==nameplates&&r?.loaded&&r.g.visible&&r.anchor){r.g.updateMatrix();tagWorld.fromArray(r.anchor).applyMatrix4(r.g.matrix);}
  else tagWorld.fromArray(labelPositions,i*3);
  const distance=tagWorld.distanceToSquared(viewCamera.position);
  if(distance>maxDistance*maxDistance||distance<.8)continue;
  tagScreen.copy(tagWorld).project(viewCamera);
  if(tagScreen.z<-1||tagScreen.z>1||Math.abs(tagScreen.x)>1.05||Math.abs(tagScreen.y)>1.05)continue;
  candidates.push({i,name,x:tagWorld.x,y:tagWorld.y,z:tagWorld.z,distance,sx:tagScreen.x,sy:tagScreen.y,priority:i===current?2:i<4?1:0});
 }
 candidates.sort((a,b)=>b.priority-a.priority||(a.distance*(now-(plates.get(a.i)?.lastSeen||-Infinity)<120?.84:1))-(b.distance*(now-(plates.get(b.i)?.lastSeen||-Infinity)<120?.84:1))||a.i-b.i);
 const selected=[],wanted=new Set();
 for(const c of candidates){
  if(selected.length>=maxCount)break;
  // Avoid piling text over text when the camera looks down a crowded lane.
  if(selected.some(p=>Math.abs(p.sx-c.sx)<.12&&Math.abs(p.sy-c.sy)<.042))continue;
  selected.push(c);wanted.add(c.i);
 }
 for(const [i,v] of plates){
  if(v.name!==riderHandles[i]||v.online!==!!(i===guestSlot&&own||roster.get(i)?.online)||(!wanted.has(i)&&now-v.lastSeen>1000)){scene.remove(v.sprite);v.sprite.material.map.dispose();v.sprite.material.dispose();plates.delete(i);}
  else v.sprite.visible=wanted.has(i);
 }
 for(const c of selected){
  let v=plates.get(c.i);
  if(!v){const online=!!(c.i===guestSlot&&own||roster.get(c.i)?.online),sprite=riderLabel(c.name,online);scene.add(sprite);v={name:c.name,sprite,online};plates.set(c.i,v)}
  v.sprite.position.set(c.x,c.y,c.z);v.sprite.visible=true;v.lastSeen=now;
 }
}
let low=[],surface=[],decor=[],kit=new Map(),look=new THREE.Vector3(),camGoal=new THREE.Vector3(),currentTarget=0,lastLOD=0;
function roadRibbon(start,end,width,color,y,offset=0,follow=true){
 const verts=[],inds=[],stations=roadStations(start,end,formation.start,formation.step);for(let i=0;i<stations.length;i++){for(const sign of [-1,1]){const p=formation.road(stations[i],offset+sign*width/2);verts.push(p.x,y+(follow?p.y:0),p.z)}if(i){let k=i*2;inds.push(k-2,k,k-1,k-1,k,k+1)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(inds);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:(color===0x62646a||color===0x64686b)?-2:0,polygonOffsetUnits:(color===0x62646a||color===0x64686b)?-3:0}));m.frustumCulled=false;if(color===0x62646a||color===0x64686b)m.userData.cinemaRole='road';if(color===0x489ab8||color===0x3e99bb)m.userData.cinemaRole='water';scene.add(m)
}
function inst(g,color,n){let a=new THREE.InstancedMesh(g,new THREE.MeshToonMaterial({color}),n);a.frustumCulled=false;a.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(a);return a}
const bankAxis=new THREE.Vector3(0,0,1),bankQuat=new THREE.Quaternion(),pitchAxis=new THREE.Vector3(1,0,0),pitchQuat=new THREE.Quaternion();
function place(m,i,p,y,sx,sy,sz,offset=0,bank=0,pitch=0){quat.setFromAxisAngle(Y,p.angle);if(pitch)quat.multiply(pitchQuat.setFromAxisAngle(pitchAxis,pitch));if(bank)quat.multiply(bankQuat.setFromAxisAngle(bankAxis,bank));pos.set(p.x+p.dx*offset,y+(p.y||0),p.z+p.dz*offset);scale.set(sx,sy,sz);matrix.compose(pos,quat,scale);m.setMatrixAt(i,matrix)}
let hills,rockHills,streetPoles,streetWires;const crowd=[];
function scenery(){
 installLandmarks(scene,sample,LANDMARKS,MARKS,roadRibbon,motion.clear);installTunnel(scene,sample,LANDMARKS);installTunnel(scene,sample,LANDMARKS,{offset:OPPOSITE_CENTER,inner:4.40,outer:5.20});installStops(scene,sample,undefined,pendingTrial);for(let i=0;i<5;i++){let m=new THREE.InstancedMesh(spectatorGeometry(i),fabricaMat,160);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);crowd.push(m)}
 for(let kind of ['casa_sobrado','casa_terraco','loja_esquina','predio_apartamentos','predio_misto','casa_media','casa_medio_alta','casa_simples_b','casa_simples_c','ipe_amarelo','araucaria']){
  loader.loadAsync('./assets/fabrica/'+kind+'.glb').then(g=>{let geo=flatten(g.scene),m=new THREE.InstancedMesh(geo,fabricaMat,100);geo.computeBoundingBox();let b=geo.boundingBox;m.userData.groundMin=b.min.y;m.userData.footprint=Math.hypot(Math.max(Math.abs(b.min.x),Math.abs(b.max.x)),Math.max(Math.abs(b.min.z),Math.abs(b.max.z)));m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);kit.set(kind,m)}).catch(e=>console.warn('Cenário fábrica',kind,e))
 }
 streetPoles=inst(new THREE.BoxGeometry(.13,4.9,.13),0x8d8170,90);streetPoles.count=0;streetWires=inst(new THREE.BoxGeometry(.035,.035,14),0x282a2b,180);streetWires.count=0;hills=inst(new THREE.SphereGeometry(1,12,7),0x538359,180);hills.count=0;rockHills=inst(new THREE.SphereGeometry(1,9,6),0x74866b,64);rockHills.count=0;
 for(let mark of MARKS){let p=sample(mark.distance),g=new THREE.Group();g.position.set(p.x-p.dz*12,(p.y||0),p.z+p.dx*12);scene.add(g);let sign=label(mark.name);sign.scale.multiplyScalar(2.5);sign.position.y=5;g.add(sign)}
}
function profile(d){let p=MARKS[0];for(let m of MARKS)if(d>=m.distance)p=m;return p.kind}
function updateKit(d){
 let c=new Map();for(let [k,m] of kit)c.set(k,0);
 const base=Math.floor(d/14)*14,lim=quality.low?8:lowPower?12:16;
 const urban=new Set(['beira','estreito','via','saojose','biguacu','tijucas','itapema','centrobc','bc','wheel']);
 const special=[LANDMARKS.prf,LANDMARKS.gov,LANDMARKS.tijucas,LANDMARKS.pedagio,LANDMARKS.bc];
 let hi=0,ri=0,pi=0,wi=0,cc=[0,0,0,0,0],lots=[];
 for(let n=-lim;n<=lim;n++){
  let along=base+n*14,kind=profile(along),a=sample(along);if(along>LANDMARKS.bridgeStart-110&&along<LANDMARKS.bridgeEnd+110||tunnelMix(along,LANDMARKS)>0)continue;
  let close=special.some(x=>Math.abs(x-along)<38)||STOPS.some(x=>Math.abs(x.d-along)<35)||(stopState?.stop.temporary&&Math.abs(stopState.stop.d-along)<35);
  for(let side of [-1,1]){
   if(((kind==='beira'||kind==='bc'||kind==='wheel')&&side===1)&&Math.round(along/14)%2!==0)continue;
   let seed=h(along+':'+side),isCity=urban.has(kind)&&Math.abs(along)>20&&(['beira','bc','wheel','estreito','centrobc','via'].includes(kind)||MARKS.some(m=>m.kind===kind&&Math.abs(m.distance-along)<320));
   if(isCity&&!close&&(a.y||0)<.35&&kind!=='beira'&&kind!=='bc'&&kind!=='wheel'&&side===-1){let dist=12.3,p={...a,x:a.x-a.dz*side*dist,z:a.z+a.dx*side*dist};if(streetPoles&&pi<90)place(streetPoles,pi++,p,2.45,1,1,1);if(streetWires&&wi<180){let q={...p,x:p.x+p.dx*7,z:p.z+p.dz*7};place(streetWires,wi++,q,4.55,1,1,1);place(streetWires,wi++,q,4.22,1,1,1)}}
   if(isCity&&!close&&(a.y||0)<.35&&seed%7!==0){let num=3+seed%5;for(let j=0;j<num;j++){let v=h(seed+':'+j),choice=v%5,m=crowd[choice];if(!m||cc[choice]>=160)continue;let at=along+(j-(num-1)/2)*1.65+(v%100)/100*.6,q=sample(at),dist=(dualAt(along)&&side===1?23:10.8)+(v%9)*.13,p={...q,x:q.x-q.dz*side*dist,z:q.z+q.dx*side*dist};p.angle=spectatorFacing(p,q);let size=.85+(v%8)*.035;if(motion.clear(p.x,p.z,6.9))place(m,cc[choice]++,p,.02,size,size,size)}}
   if(['beira','bc','wheel'].includes(kind)&&side===1)continue; // no buildings in the seaside promenade
   if(isCity&&!close&&seed%3!==0){
    let kinds=(kind==='via'||kind==='saojose')?['loja_esquina','predio_apartamentos','predio_misto','casa_terraco']:['casa_sobrado','casa_terraco','loja_esquina','predio_apartamentos','casa_media','casa_medio_alta','casa_simples_b','casa_simples_c'];
    let name=kinds[seed%kinds.length],m=kit.get(name),offset=side===1&&dualAt(along)?31:side===1?25:12;
    if(m){let i=c.get(name),sc=(kind==='bc'||kind==='wheel'?2.8:1.85)+(seed%9)*.075,radius=(m.userData.footprint||2.5)*sc+1.0,dist=Math.max(offset+seed%5,10+radius)+(side===1&&dualAt(along)?4:0);
    for(let away=0;away<=32;away+=4){const k=dist+away,p={...a,x:a.x-a.dz*side*k,z:a.z+a.dx*side*k,angle:a.angle+side*Math.PI/2,y:a.y-.4};if(i<100&&motion.clear(p.x,p.z,radius+10.6)&&geoStream?.canBuild(p.x,p.z,radius+4)&&lots.every(q=>Math.hypot(q.x-p.x,q.z-p.z)>q.radius+radius+2)){lots.push({x:p.x,z:p.z,radius});place(m,i,p,-(m.userData.groundMin||0)*sc-.35,sc,sc,sc);c.set(name,i+1);break}}
    }
   }
   if(!close&&(seed%3===0||!isCity&&seed%2===0)){
    let name=seed%3===0?'ipe_amarelo':'araucaria',m=kit.get(name);if(m){let i=c.get(name),dist=side===1&&dualAt(along)?28:side===1?21:12,p={...a,x:a.x-a.dz*side*dist,z:a.z+a.dx*side*dist};if((a.y||0)<.4&&motion.clear(p.x,p.z,12)){place(m,i,p,.02,2.5,2.5,2.5);c.set(name,i+1)}}
   }
   // Consistent banks and forested Atlantic hills (stylized, not measured elevation).
   if(Math.round(along/14)%3===0&&!close&&(!isCity||kind==='itapema'||kind==='biguacu')){
    let dist=kind==='morro'?36:55,size=kind==='morro'?27:20,ht=kind==='morro'?20+(seed%15):8+(seed%13);
    let p={...a,x:a.x-a.dz*side*dist,z:a.z+a.dx*side*dist,y:0};if(hills&&hi<180&&motion.clear(p.x,p.z,size+10))place(hills,hi++,p,-1,size,ht,size*1.5);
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
 const g=new THREE.CircleGeometry(1,12);g.rotateX(-Math.PI/2);shadows=basicInst(g,0x10141a,512,.36);
}
function updateRoadDetails(d){let start=Math.floor(d/8)*8,count=0;for(let i=-20;i<=20;i++){let at=start+i*8;for(let side of dualAt(at)?[0,OPPOSITE_CENTER]:[0]){let q=formation.road(at,side);place(dashes,count++,q,.060,1,1,1,0,0,Math.atan(q.grade))}}
 dashes.count=count;dashes.instanceMatrix.needsUpdate=true;count=0;const base=Math.floor(d/20)*20;for(let i=-8;i<=8;i++){let p=sample(base+i*20);for(let side of [-13,dualAt(base+i*20)?22.5:9.2]){let q={...p,x:p.x-p.dz*side,z:p.z+p.dx*side};place(posts,count++,q,.3,1,1,1)}}posts.count=count;posts.instanceMatrix.needsUpdate=true}
async function sceneInit(){await Promise.all(['integral3d','uvex'].map(loadImported));await loadImported('mxhelmet');if(pendingTrial)await Promise.all(['spectator-dress','spectator-sport'].map(loadImported));scene=new THREE.Scene();geoStream=createGeoStream(scene,lowPower,(x,z)=>{const p=motion.nearestRoad(x,z,20);return p?{...p,y:heightAt(p.d)}:null});rideEffects=createRideEffects(scene);ambientEffects=Array.from({length:5},()=>createRideEffects(scene));effectAnchors=Array.from({length:5},()=>new THREE.Group());scene.background=new THREE.Color(0xacc6db);scene.fog=new THREE.Fog(0xacc6db,quality.low?48:75,quality.low?90:lowPower?135:185);camera=new THREE.PerspectiveCamera(55,1,.65,lowPower?235:320);renderer=createCompatibleRenderer({antialias:!lowPower,powerPreference:lowPower?'low-power':'high-performance'});renderer.setPixelRatio(quality.pixelRatio);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.debug.onShaderError=(gl,program,vertex,fragment)=>{console.warn('Falha de shader',gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment));if(cinema?.mode!=='original')cinemaShaderError=true};$('view').prepend(renderer.domElement);renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;autoFilm.stop('Gravação pausada: contexto 3D perdido. Os clipes gravados estão salvos.');$('loading').textContent='Restaurando gráficos…';$('loading').hidden=false});renderer.domElement.addEventListener('webglcontextrestored',()=>{contextLost=false;$('loading').hidden=true});const hemisphere=new THREE.HemisphereLight(0xfff7e7,0x667c86,1.40);scene.add(hemisphere);let sun=new THREE.DirectionalLight(0xffefd0,1.78);sun.position.set(-40,60,30);scene.add(sun);const ground=new THREE.Mesh(new THREE.PlaneGeometry(140000,140000),new THREE.MeshBasicMaterial({color:0x83a778,side:THREE.DoubleSide}));ground.rotation.x=-Math.PI/2;ground.position.set(-8000,-.35,-10000);ground.frustumCulled=false;scene.add(ground);
roadRibbon(-SPAN-300,LEN+SPAN+300,19.5,0xc9c0af,-.045);roadRibbon(-SPAN-300,LEN+SPAN+300,ROAD_WIDTH,0x62646a,ROAD_SURFACE_Y);
// Two lanes in the motorcycle direction; there is no forced lane following.
roadRibbon(-SPAN-300,LEN+SPAN+300,.12,0xe7e4d9,.062,-8.0);roadRibbon(-SPAN-300,LEN+SPAN+300,.12,0xe7e4d9,.062,8.0);
for(const seg of dualSections){
 roadRibbon(seg.start,seg.end,3.05,0x82966b,.012,10.5); // divider
 roadRibbon(seg.start,seg.end,OPPOSITE_WIDTH+2,0xd2cab5,-.026,OPPOSITE_CENTER);
 roadRibbon(seg.start,seg.end,OPPOSITE_WIDTH,0x64686b,.037,OPPOSITE_CENTER);
 for(const edge of [-OPPOSITE_WIDTH/2+.18,OPPOSITE_WIDTH/2-.18])roadRibbon(seg.start,seg.end,.13,0xf2eedb,.057,OPPOSITE_CENTER+edge);
 roadRibbon(seg.start,seg.end,3.4,0x73757a,.025,WAIT_SIDE);
}
for(let m of MARKS.filter(m=>['estreito','via','saojose','biguacu','tijucas','itapema','centrobc'].includes(m.kind))){let a=Math.max(0,m.distance-280),b=m.distance+320;roadRibbon(a,b,2.0,0xd6d0c0,.014,-11.2);if(dualAt(m.distance))roadRibbon(a,b,2.0,0xd6d0c0,.014,20.1)}
initRoadDetails();scenery();cinema=createCinema(renderer,scene,sun,hemisphere,fabricaMat,outlineMaterial,{lowPower});cinema.setMode('original');syncGraphicsControls();celebration=createCelebration(scene,sample,LEN-5,SPAN,lowPower);finalFog={near:scene.fog.near,far:scene.fog.far};
const resize=()=>{let v=$('view'),w=v.clientWidth,h=v.clientHeight;if(w<1||h<1)return;const old=renderer.getSize(new THREE.Vector2());if(old.x===w&&old.y===h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};resize();new ResizeObserver(resize).observe($('view'));
const first=await Promise.all([loadLOD(guestModel),loadModel('npr10')]);if(!first[0])throw Error('Não foi possível carregar as motos');await geoStream.ready;const initial=slotPos(focusSlot,progress().head);geoStream.update(initial.x,initial.z,true);detailWindow(focusSlot);syncTour();ready=true;updateStopUI('Parada virtual disponível durante o passeio.');if(localPreview&&localPreview.distance===(localPreview.offset||0))localPreview.start=performance.now();$('loading').hidden=true;animate(performance.now())}
let detailPending=0;async function detail(i){detailPending++;let p=participant(i),model=bikeType(i);let r={model,look:bioKey(i),g:new THREE.Group(),loaded:false,handle:p?.name||p?.handle};r.g.visible=false;r.g.rotation.order='YXZ';riders.set(i,r);scene.add(r.g);try{let original=await loadModel(model);if(riders.get(i)!==r)return;await new Promise(resolve=>setTimeout(resolve,16));if(riders.get(i)!==r)return;let m=detailBike(original,model,bio(i));r.g.add(m.g);r.wheels=m.wheels;r.wheelSupports=m.wheelSupports;r.head=riderBody(r.g,model,bio(i));r.anchor=headAnchor(r.head.geometry);r.normalBody=r.g.userData.pilotBody?.geometry;if(i!==guestSlot&&i>1&&(h(i+'show')>>>16)%8===0&&(h(i+'kind')>>>8)%4===3)r.waveBody=rider(model,false,{...bio(i),wave:true}).body;cinema?.prepare(r.g);r.loaded=true}catch(e){console.warn('GLB',model,e)}finally{detailPending--}}
function retireRider(i,r){
 scene.remove(r.g);riders.delete(i);const shared=new Set();for(const other of riders.values())other.g.traverse(o=>{if(o.geometry)shared.add(o.geometry)});
 r.g.traverse(o=>{if(o.geometry&&!shared.has(o.geometry))o.geometry.dispose();if(o.isSprite){o.material.map?.dispose();o.material.dispose()}else if(o.isMesh&&o.material!==fabricaMat&&o.material!==outlineMaterial&&o.material!==visorMaterial&&o.material!==edgeMaterial&&!o.material.userData?.cinematicShared)o.material.dispose()});
}
function detailWindow(center){const phase=specialPose(focusSlot)?.phase,travel=['merge','overtake','return','leader_resume'].includes(phase);const range=travel?quality.travelDetail:organizer&&shot===5?quality.droneDetail:quality.detail;let start=Math.max(0,Math.min(N-range,Math.floor(center/LANES)*LANES-Math.floor(range/2))),end=Math.min(N,start+range),wanted=new Set();for(let i of Array.from(new Set([...Array.from({length:end-start},(_,k)=>start+k),...extraSlots(start,end).slice(0,lowPower?4:6),...(!stopState?[focusSlot]:[])]).values()).sort((a,b)=>Math.abs(centerSlot(a)-center)-Math.abs(centerSlot(b)-center))){if(!visibleSlot(i))continue;if(i!==focusSlot&&specialPose(i)&&Math.abs(centerSlot(i)-center)>range*2)continue;wanted.add(i);let r=riders.get(i),p=participant(i);if(r&&(r.handle!==(p?.name||p?.handle)||r.model!==bikeType(i)||r.look!==bioKey(i))){retireRider(i,r);r=null}if(!r&&(i===focusSlot||detailPending<(quality.low?1:lowPower?2:3)))detail(i)}for(let [i,r] of riders)if(!wanted.has(i)){retireRider(i,r)}}
let orbitYaw=0,orbitPitch=0,zoom=1;
function updateStopUI(text){
 const st=stopState, busy=!!st||stopPending, dock=$('pit-dock');
 dock.hidden=!busy;document.body.classList.toggle('pit-active',busy);
 $('visit-stop').disabled=busy||!ready||!movingNow();$('ride-stop').disabled=busy||!ready||!movingNow();$('stop-controls').hidden=!busy;
 $('stop-exit').disabled=!st||st.stage!=='parked';
 $('stop-fuel').disabled=!st||st.stage!=='walking'||!!st.walk;
 $('stop-snack').disabled=!st||st.stage!=='walking'||!!st.walk;
 $('stop-mount').disabled=!st||st.stage!=='walking';
 $('stop-return').disabled=false;
 $('stop-return').textContent=stopPending?'Cancelar parada':st?.stage==='approach'?'Cancelar e voltar':st?.stage==='walking'?'Voltar à moto e ao comboio':['exit','catchup','merge'].includes(st?.stage)?'Retorno em andamento':'Voltar ao comboio';
 $('stop-return').disabled=!!st&&['exit','catchup','merge'].includes(st.stage);
 $('stop-recover').hidden=!st;
 $('guest-bike').disabled=busy||!!own;$('landmark-select').disabled=busy||(!organizer&&!localPractice);
 for(let id of ['tour-front','tour-middle','tour-end','tour-own','tour-range','tour-prev','tour-next','wheelie','boost','slow','rev'])$(id).disabled=busy;
 if(text){$('stop-status').textContent=text;$('action-status').textContent=text}
}
function dropPitObject(g){if(!g)return;scene?.remove(g);g.traverse(o=>{if(o.isSprite){o.material.map?.dispose();o.material.dispose()}else if(o.isMesh&&o.material===fabricaMat&&g.userData.temporaryStation){o.geometry.dispose()}})}
async function visitStop(){if(currentConvoyMove(guestSlot))return;
 if(!ready||fallbackMode||stopState||stopPending||!movingNow())return;
 let d=slotPos(guestSlot,progress().head).distance;const tunnel=tunnelBounds(LANDMARKS);
 const valid=x=>x<LEN-35&&(x<LANDMARKS.bridgeStart-175||x>LANDMARKS.bridgeEnd+175)&&(x<tunnel.start-55||x>tunnel.end+55)&&Math.abs(motion.bank(x))<.22;
 let stop=choosePit(d,STOPS,valid,LEN);
 if(!stop){$('action-status').textContent='Nenhum posto disponível neste trecho.';return}
 const request=++pitRequest;stopPending=true;setActionMenu(false);menu.hidden=true;toggle.setAttribute('aria-expanded','false');updateStopUI('Preparando a parada…');
 let bike,actor,temporary;
 try{
  const root=await loadModel(guestModel);if(request!==pitRequest||!movingNow())return;let start=slotPos(guestSlot,progress().head);
  if(stop.d<=start.distance+20){const next=choosePit(start.distance,STOPS,valid,LEN);if(!next)throw Error('Sem posto neste trecho');stop=next}
  const p=stopPoints(stop,sample),assembly=detailBike(root,guestModel,guestLook);bike=assembly.g;const seated=new THREE.Group();riderBody(seated,guestModel,{...guestLook,passenger:'none'});
  if(guestLook.passenger&&guestLook.passenger!=='none'){const back=new THREE.Group();riderBody(back,guestModel,{gender:guestLook.passenger,helmet:guestLook.passenger_helmet||'sl2',color:guestLook.appearance?.passenger_color||'252a30',appearance:guestLook.appearance,passenger:true});bike.add(back)}
  bike.add(seated);cinema?.prepare(bike);groundGroup(bike,start,assembly.wheelSupports);
  actor=standing(guestModel,guestLook);actor.g.position.copy(p.beside);actor.g.visible=false;
  if(stop.temporary){temporary=new THREE.Group();temporary.userData.temporaryStation=true;installStops(temporary,sample,[stop]);scene.add(temporary)}
  scene.add(bike,actor.g);stopPending=false;setFocus(guestSlot);stopState={stop,p,bike,wheels:assembly.wheels,wheelSupports:assembly.wheelSupports,seated,actor,temporary,stage:'approach',motion:createPitMotion(start.distance,start.side,stop.d),walk:null,fuel:false,snack:false};
  activeMove=null;pace.reset();paceUI();updateStopUI('Entrando no posto · '+Math.ceil(stop.d-start.distance)+' m');
 }catch(e){
  dropPitObject(bike);dropPitObject(actor?.g);dropPitObject(temporary);console.warn('Parada no posto',e);$('action-status').textContent='Não foi possível abrir o posto. Tente novamente.';
 }finally{if(request===pitRequest){stopPending=false;updateStopUI()}}
}
$('visit-stop').onclick=visitStop;
$('stop-exit').onclick=()=>{if(!stopState||stopState.stage!=='parked')return;let s=stopState;s.stage='walking';s.seated.visible=false;s.actor.g.visible=true;s.actor.g.position.copy(s.p.beside);updateStopUI('Você desceu da moto. Escolha o que fazer no posto.')};
function walkTo(target,action){let s=stopState;if(!s||s.stage!=='walking')return;if(s.walk&&!['mount','return'].includes(action))return;let from=s.actor.g.position.clone(),to=target.clone();s.walk={from,to,started:performance.now(),duration:Math.max(400,from.distanceTo(to)*240),action};updateStopUI(action==='fuel'?'Caminhando para a bomba…':action==='snack'?'Caminhando até a conveniência…':'Voltando à moto…')}
$('stop-fuel').onclick=()=>{if(stopState)walkTo(stopState.p.pump,'fuel')};$('stop-snack').onclick=()=>{if(stopState)walkTo(stopState.p.shop,'snack')};$('stop-mount').onclick=()=>{if(stopState)walkTo(stopState.p.beside,'mount')};
function clearStop(){++pitRequest;stopPending=false;if(stopState){dropPitObject(stopState.bike);dropPitObject(stopState.actor.g);dropPitObject(stopState.temporary);stopState=null}updateStopUI()}
function beginPitReturn(){let s=stopState;if(!s)return;s.stage=s.motion.leave();updateStopUI('Voltando ao comboio…');motoAudio.play('boost',guestModel)}
$('stop-return').onclick=()=>{if(stopPending){clearStop();$('action-status').textContent='Parada cancelada.';return}if(!stopState)return;if(stopState.stage==='walking'){walkTo(stopState.p.beside,'return');return}if(['parked','approach'].includes(stopState.stage))beginPitReturn()};
$('stop-recover').onclick=()=>{clearStop();pace.reset();setFocus(guestSlot);updateStopUI('Posição restaurada no comboio.');};
function tickStop(now,dt,head,roadSpeed){let s=stopState;if(!s)return;
 if(['approach','exit','catchup','merge'].includes(s.stage)){const before=s.stage,normal=formation.slot(guestSlot,head,-1,{offset:0,side:0},{}),m=s.motion;const phase=m.tick(dt,head,normal.distance,roadSpeed);s.stage=phase;const k=formation.road(m.distance,m.lateral,{});groundGroup(s.bike,k,s.wheelSupports);for(const w of s.wheels)w.rotation.x=-m.travel/(w.userData.radius||.3);
 if(phase==='done'){clearStop();pace.reset();setFocus(guestSlot);updateStopUI('De volta à sua posição no comboio.');return}
 if(phase==='approach'&&now-(s.lastHint||0)>1000){s.lastHint=now;$('stop-status').textContent='Entrando no posto · '+Math.ceil(Math.max(0,s.stop.d-m.distance))+' m'}if(phase!==before)updateStopUI(phase==='parked'?'Moto estacionada. Desça para explorar.':phase==='catchup'?'Acelerando para alcançar sua posição…':phase==='merge'?'Entrando de volta na sua vaga…':'Saindo do posto…');
 }
 let w=s.walk;if(w){let t=Math.min(1,(now-w.started)/w.duration);s.actor.g.position.lerpVectors(w.from,w.to,t);let d=w.to.clone().sub(w.from);if(d.lengthSq()>.0001)s.actor.g.rotation.y=Math.atan2(-d.x,-d.z);for(let [i,l] of s.actor.legs.entries())l.rotation.x=.48*Math.sin(now*.016+i*Math.PI);if(t>=1){s.walk=null;for(let l of s.actor.legs)l.rotation.x=0;
 if(w.action==='fuel'){s.fuel=true;updateStopUI('Abastecimento concluído · tanque cheio (virtual).')}
 if(w.action==='snack'){s.snack=true;updateStopUI('Lanche virtual recebido na conveniência!')}
 if(w.action==='mount'||w.action==='return'){s.stage='parked';s.actor.g.visible=false;s.seated.visible=true;if(w.action==='return')beginPitReturn();else updateStopUI('Você subiu na moto. Pode retornar ao comboio.')}
 }}}
const camOffset=new THREE.Vector3(),trackCenter=new THREE.Vector3(),trackGoal=new THREE.Vector3();let mobileRange=quality.range;let renderSamples=0,renderSum=0,lastFrame=0,lastKitAt=-Infinity,lastCaption=-1,lastFocus=-1,lastHead=null,lastRoadAt=-Infinity;
let lastHorn=-10000;let animationTime=0;function moveState(slot,now){if(elapsed()>=PERIOD)return ZERO;if(slot!==guestSlot||!own){const r=remoteStates.get(slot);if(r&&Date.now()+clockOffset-r.stamp<9000){return stuntPose(r.row.action,Math.max(0,Date.now()+clockOffset-r.stamp)+r.row.elapsed_ms,{moving:movingNow()})}return ZERO}if(!activeMove||activeMove.slot!==slot)return ZERO;const passed=now-activeMove.start;if(passed>=activeMove.duration){activeMove=null;return ZERO}return stuntPose(activeMove.kind,passed,{moving:movingNow(),revPulse:activeMove.kind==='rev'&&motoAudio.enabled?motoAudio.revPulse():undefined})}

function animate(now=0){requestAnimationFrame(animate);if(!arenaActive||!ready||contextLost||now-lastFrame<(lowPower?40:30))return;const gap=now-lastFrame;const dt=Math.min(.10,Math.max(.016,gap/1000));lastFrame=now;updateDrone(dt);let {t,head}=progress();if(frame%20===0){updateGateUI();updateMovementUI();}if(t>=PERIOD&&(stopState||stopPending))clearStop();if(directorAuto&&activityQueue.length&&now-lastDirectorFollow>4200){const a=activityQueue.shift();setFocus(mapLeader(a).slot);droneTarget=droneCursor=focusSlot;droneYaw=orbitYaw;shot=5;lastDirectorFollow=now}let baseKmh=lastHead===null?45:Math.max(0,Math.min(110,(head-lastHead)/dt*3.6));animationTime=t;const ownMovement=specialPose(guestSlot);motoAudio.setDrive(guestModel,movingNow()?Math.max(0,baseKmh+(ownMovement?.relativeSpeed||0)*3.6):0,ownMovement?.phase==='overtake'?1:ownMovement?.phase==='return'||ownMovement?.phase==='merge'?-1:pace.mode);fabricaMat.uniforms.wheelTravel.value=head;pace.tick(head,dt,guestSlot,!!stopState||!movingNow()||!!currentConvoyMove(guestSlot),formation.coord(guestSlot),b=>rideCollision(head,b),formation.retreatLimit(guestSlot,guestModel==='atv'?1.15:.96));tickRemote(dt);syncRide(now);paceUI();if(pace.mode<0&&now-lastHorn>4200){lastHorn=now;motoAudio.horn();}if(stopState)tickStop(now,Math.min(.3,gap/1000),head,baseKmh/3.6);let s=auto?(Math.floor(t/16)%4===3?2:0):shot,current=stopState?Math.max(0,Math.min(N-1,Math.round((head-stopState.motion.distance)/SPACING)*LANES)):focusSlot,p=slotPos(current,head),center=centerSlot(current),at=stopState?stopState.motion.distance:Number.isFinite(p.distance)?p.distance:head-Math.floor(center/LANES)*SPACING;if((!stopState&&current!==lastFocus&&(s!==5||now-lastLOD>180))||now-lastLOD>(stopState?650:600)){detailWindow(center);lastLOD=now}
renderedNameSlots.clear();for(let [i,r] of riders){let action=moveState(i,now),k=slotPos(i,head,{},action.advance);r.g.visible=visibleSlot(i)&&r.loaded&&!(stopState&&i===guestSlot);groundGroup(r.g,k,r.wheelSupports,action.pitch,k.bank);if(r.g.visible){r.g.updateMatrix();rememberAnchor(i,r.anchor,r.g.matrix)}const fp=s===4&&i===current&&!stopState;for(const node of r.g.children)if(node.userData.pilotHead)node.visible=!fp;if(fp&&!r.cockpit){r.cockpit=cockpit(r.model);r.g.add(r.cockpit)}if(r.cockpit){r.cockpit.visible=fp;if(fp&&frame%12===0)r.cockpit.userData.update(Math.max(0,Math.min(110,baseKmh+(i===guestSlot?pace.velocity*3.6:0)))) }if(r.waveBody&&r.normalBody){let g=action.wave>.35?r.waveBody:r.normalBody;r.g.userData.pilotBody.geometry=g;r.g.userData.pilotOutline.geometry=g}for(let w of r.wheels||[])w.rotation.x=-((specialPose(i)?k.distance+formation.coord(i).behind:remoteStates.get(i)?.row.action==='pit'?remoteStates.get(i).offset:head+(i===guestSlot?pace.offset:Math.max(-formation.retreatLimit(i),Math.min(0,remoteStates.get(i)?.offset||0))))+action.advance+(w.position.z>0?(action.burnTravel||0):0))/(w.userData.radius||.30)}
const ending=t>=PERIOD;const count=new Map();let lodBudget=quality.lodBudget;for(let [id,m] of lods)count.set(id,0);const range=quality.low||lowPower?mobileRange:850,lo=ending?0:Math.max(0,center-range),hi=ending?N:Math.min(N,center+range+1);for(const i of new Set([...Array.from({length:hi-lo},(_,k)=>lo+k).sort((a,b)=>ending?a-b:Math.abs(a-center)-Math.abs(b-center)),...extraSlots(lo,hi)])){if(!visibleSlot(i)||riders.get(i)?.loaded||stopState&&i===guestSlot||!ending&&Math.abs(centerSlot(i)-center)>range+16)continue;const id=bikeType(i),opts={...(!ending&&Math.abs(centerSlot(i)-center)<(quality.low?7:lowPower?14:20)&&(!riders.has(i)||['male','female'].includes(bio(i).passenger))?bio(i):{}),far:Math.abs(centerSlot(i)-(ending?0:center))>(s===5?quality.far+24:quality.far),horizon:ending?i>(quality.low?120:300):Math.abs(centerSlot(i)-center)>(s===5?quality.horizon+(quality.low?20:lowPower?60:100):quality.horizon)},key=lodKey(id,opts);if(!lods.has(key)&&!lodLoading.has(key)&&lodBudget>0&&lodLoading.size<(quality.low?1:lowPower?2:5)){lodBudget--;void loadLOD(id,opts);}let use=lods.has(key)?key:lods.has(id)&&!opts.far?id:lods.has(id+':far')?id+':far':lods.has(id)?id:id+':horizon',m=lods.get(use);if(!m)continue;m.userData.lastUsed=now;let j=count.get(use)||0;if(j>=m.instanceMatrix.count)continue;let a=opts.horizon?ZERO:moveState(i,now),k=slotPos(i,head,temp,a.advance);const gp=groundedPose(m.geometry.userData.wheelSupports,k.grade,a.pitch,k.bank,groundTemp);place(m,j,k,gp.lift,1,1,1,0,gp.bank,gp.pitch);m.geometry.attributes.burnoutTravel?.setX(j,a.burnTravel||0);count.set(use,j+1);if(Math.abs(centerSlot(i)-(ending?0:center))<=Math.ceil(160/SPACING)*LANES)rememberAnchor(i,m.geometry.userData.headAnchor,matrix)}for(let [id,m] of lods){m.count=count.get(id)||0;m.instanceMatrix.needsUpdate=true;if(m.geometry.attributes.burnoutTravel)m.geometry.attributes.burnoutTravel.needsUpdate=true;if(id.includes('[')&&m.count===0&&now-m.userData.lastUsed>12000){scene.remove(m);m.geometry.dispose();m.dispose();lods.delete(id)}}
rideEffects?.update(riders.get(guestSlot)?.g,moveState(guestSlot,now),now,bikeTrim(guestLook));const candidates=new Map();for(const [i,r] of riders){if(i===guestSlot||!r.loaded)continue;const a=moveState(i,now);if(a.burn>.01||a.rev>.7||a.pitch>.73)candidates.set(i,{a,g:r.g})}for(let j=0;j<85;j++){const i=center+(j%2?-1:1)*Math.ceil(j/2);if(!visibleSlot(i)||i<lo||i>=hi||i===guestSlot||riders.get(i)?.loaded)continue;const a=moveState(i,now);if(a.burn>.01||a.rev>.7||a.pitch>.73)candidates.set(i,{a})}
for(const [i,item] of [...candidates].sort((a,b)=>(b[1].a.burn||0)-(a[1].a.burn||0)||Math.abs(a[0]-center)-Math.abs(b[0]-center))){if(!effectSlots.has(i)){const used=new Set([...effectSlots.values()].map(x=>x.index));const free=ambientEffects.findIndex((_,idx)=>!used.has(idx));if(free<0)continue;effectSlots.set(i,{index:free,last:now})}const f=effectSlots.get(i);f.last=now;let g=item.g;if(!g){const k=slotPos(i,head,temp);g=effectAnchors[f.index];g.position.set(k.x,k.y+.02,k.z);g.rotation.set(item.a.pitch,k.angle,k.bank,'YXZ');g.visible=true}ambientEffects[f.index].update(g,item.a,now,bikeTrim(bio(i)))}for(const [i,f] of effectSlots){if(!candidates.has(i)){ambientEffects[f.index].update(null,{},now,0);if(now-f.last>1800)effectSlots.delete(i)}}for(let i=0;i<ambientEffects.length;i++){if(![...effectSlots.values()].some(f=>f.index===i))ambientEffects[i].update(null,{},now,0)}
if(ending){const q=sample(LEN-45);geoStream?.update(q.x,q.z)}else{geoStream?.update(p.x,p.z);}const kitAt=Math.floor((at)/14);if(kitAt!==lastKitAt||frame%30===0){updateKit(at);lastKitAt=kitAt}
let action=moveState(current,now);p=slotPos(current,head,{},action.advance);if(s===5&&organizer&&!stopState&&!specialPose(current)){p=formation.road(head-droneCursor/LANES*SPACING,0,{});action=ZERO}let nx=-p.dz,nz=p.dx;
if(s===0){const dir=center>N*.65?-1:1;camGoal.set(nx*8.9+p.dx*17*dir,5.3,nz*8.9+p.dz*17*dir)}
else if(s===1){camGoal.set(nx*5.4+p.dx*6.2,3.0,nz*5.4+p.dz*6.2)}
else if(s===2){camGoal.set(nx*8.2-p.dx*5.4,3.6,nz*8.2-p.dz*5.4)}
else if(s===6){camGoal.set(nx*.65-p.dx*5.2,2.7,nz*.65-p.dz*5.2)}
else if(s===5){camGoal.set(nx*9-p.dx*8,Math.max(3.2,7.2+droneTilt),nz*9-p.dz*8)}else{camGoal.set(nx*10,10,nz*10)}
camGoal.applyAxisAngle(Y,orbitYaw);camGoal.multiplyScalar(zoom);camGoal.y=Math.max(.68,camGoal.y+orbitPitch);
trackGoal.set(p.x,(p.y||0)+groundedPose(riders.get(current)?.wheelSupports,p.grade,action.pitch,p.bank,groundTemp).lift-ROAD_SURFACE_Y,p.z);
if(frame++===0||(s!==5&&current!==lastFocus)||lastHead!==null&&Math.abs(head-lastHead)>400)camOffset.copy(camGoal);
else camOffset.lerp(camGoal,1-Math.exp(-dt*4.2));
trackCenter.copy(trackGoal);
lastHead=head;lastFocus=current;camera.position.set(trackCenter.x+camOffset.x,trackCenter.y+camOffset.y,trackCenter.z+camOffset.z);
look.set(trackCenter.x,trackCenter.y+1.22,trackCenter.z);camera.up.set(0,1,0);camera.lookAt(look);
if(s===4&&!stopState){const r=riders.get(current),eye=new THREE.Vector3(0,1.84+((r?.head?.geometry?.boundingBox?.max?.y||1.90)-1.90)*.6,-.10),dir=new THREE.Vector3(Math.sin(Math.max(-1.45,Math.min(1.45,orbitYaw))),-.62+Math.max(-.25,Math.min(.45,orbitPitch*.06)),-Math.cos(Math.max(-1.45,Math.min(1.45,orbitYaw))));if(r?.loaded){r.g.updateMatrixWorld(true);r.g.localToWorld(eye);dir.applyQuaternion(r.g.quaternion);camera.up.set(0,1,0).applyQuaternion(r.g.quaternion)}else{eye.set(p.x,(p.y||0)+1.70,p.z);dir.applyAxisAngle(Y,p.angle)}camera.position.copy(eye);camera.lookAt(eye.clone().add(dir));}const fov=s===6?58:s===5?55:s===4?Math.max(37,Math.min(88,79*Math.sqrt(zoom))):55;if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
const tunnel=tunnelMix(at,LANDMARKS);motoAudio.setTunnel(tunnel);
if(tunnel>0&&!stopState&&s!==4){const rear=formation.road(Math.max(tunnelBounds(LANDMARKS).start+1,at-(s===5?12:7)),0,{}),target=formation.road(Math.min(tunnelBounds(LANDMARKS).end-1,at+9),0,{});camera.position.set(rear.x,rear.y+(s===5?4.4:2.75),rear.z);camera.lookAt(target.x,target.y+1.5,target.z)}
if(stopState){let st=stopState,target=st.stage==='walking'?st.actor.g.position:st.bike.position;let v=new THREE.Vector3(-4.2,2.8,5.8).applyAxisAngle(Y,st.bike.rotation.y+orbitYaw).multiplyScalar(zoom);camera.position.set(target.x+v.x,target.y+v.y,target.z+v.z);camera.lookAt(target.x,target.y+1.03,target.z)}
if(ending){celebration?.update(t-PERIOD);celebration?.camera(camera,t-PERIOD);scene.fog.near=350;scene.fog.far=SPAN*2.1;$('start-banner').textContent='ROLÊ DA VIRADA 2027 · Obrigado por fazer parte!';}else if(finalFog){celebration?.hide();scene.fog.near=finalFog.near;scene.fog.far=finalFog.far;const f=lowPower?235:320;if(camera.far!==f){camera.far=f;camera.updateProjectionMatrix()}}
updateNameplates(head,now,ending?-1:s,current);
const roadAt=Math.floor((at)/8);if(roadAt!==lastRoadAt){updateRoadDetails(at);lastRoadAt=roadAt}
let si=0;for(let i=Math.max(lo,center-quality.shadowRange);i<Math.min(hi,center+quality.shadowRange+1)&&si<512;i++){if(!visibleSlot(i)||stopState&&i===guestSlot)continue;let a=moveState(i,now),k=slotPos(i,head,temp,a.advance);place(shadows,si++,k,ROAD_SURFACE_Y+.006,.44,1,1.04,0,0,Math.atan(k.grade||0))}shadows.count=si;shadows.instanceMatrix.needsUpdate=true;
if(organizer&&autoFilm.active)renderAutomaticFilm(now,head,center,current,s,gap,ending?t-PERIOD:null);
const restoreManual=organizer&&recorder.active&&!ending?applyCameraReactions(camera,now,manualReactions):null;if(restoreManual){for(const [i,v] of nameplates){const r=riders.get(i);if(r?.loaded&&r.anchor&&v.sprite.visible){r.g.updateMatrix();v.sprite.position.fromArray(r.anchor).applyMatrix4(r.g.matrix);}}}
if(Math.floor(t)!==lastCaption){lastCaption=Math.floor(t);$('shot').textContent=zone(Math.max(0,at))+' · '+Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+ (localPreview?' · prévia local':'')}if(cinema){try{cinema.update(now,p,camera,riders,!stopState);cinema.render(camera);if(cinemaShaderError)throw Error('Shader incompatível')}catch(e){console.warn('Efeitos gráficos',e);cinemaShaderError=false;cinema.setMode('original');syncGraphicsControls();renderer.render(scene,camera)}}else renderer.render(scene,camera);
recorder.frame();restoreManual?.();if(ending&&t>=PERIOD+CELEBRATION_SECONDS&&recorder.active)recorder.stop();if(organizer&&autoFilm.active){autoFilm.frame(performance.now());if(t>=PERIOD+CELEBRATION_SECONDS)autoFilm.stop('Percurso concluído. Clipes salvos.');}else autoEndAt=0;
if((lowPower||quality.low)&&!ending){renderSum+=Math.min(gap,150);renderSamples++;if(renderSamples>=60){const ratio=renderer.getPixelRatio(),avg=renderSum/renderSamples;if(avg>65)mobileRange=Math.max(quality.rangeMin,mobileRange-24);else if(avg<53)mobileRange=Math.min(quality.rangeMax,mobileRange+12);const next=avg>65?Math.max(quality.pixelFloor,ratio-.05):avg<47?Math.min(quality.pixelCeiling,ratio+.05):ratio;if(Math.abs(next-ratio)>.03)renderer.setPixelRatio(next);renderSamples=0;renderSum=0}}}
function fallback(reason){fallbackMode=true;ready=false;autoFilm.stop('A gravação automática necessita do cenário 3D.');$('director-auto-record').disabled=true;syncGraphicsControls(true);const v=$('view'),c=document.createElement('canvas');v.prepend(c);const ctx=c.getContext('2d');$('loading').hidden=true;for(let id of ['wheelie','boost','slow','rev','selfie','visit-stop','first-person','zoom-in','zoom-out','camera'])$(id).disabled=true;$('action-status').textContent='Modo mapa: a cena 3D não iniciou. A foto do mapa continua disponível.';let xs=ROUTE.map(p=>p[0]),zs=ROUTE.map(p=>p[1]),first=sample(-SPAN),last=sample(LEN+SPAN);xs.push(first.x,last.x);zs.push(first.z,last.z);let minx=Math.min(...xs),maxx=Math.max(...xs),minz=Math.min(...zs),maxz=Math.max(...zs);let prev=0;function draw(now=0){requestAnimationFrame(draw);if(now-prev<120)return;prev=now;let w=v.clientWidth,h=v.clientHeight;if(c.width!==w||c.height!==h){c.width=w;c.height=h}ctx.fillStyle='#263d41';ctx.fillRect(0,0,w,h);let sc=Math.min((w-55)/(maxx-minx),(h-120)/(maxz-minz)),X=x=>w/2+(x-(minx+maxx)/2)*sc,Z=z=>h/2+(z-(minz+maxz)/2)*sc;ctx.beginPath();ctx.moveTo(X(first.x),Z(first.z));for(let [x,z] of ROUTE)ctx.lineTo(X(x),Z(z));ctx.lineTo(X(last.x),Z(last.z));ctx.strokeStyle='#9cb8ae';ctx.lineWidth=5;ctx.stroke();const {t,head}=progress();const sp=specialPose(guestSlot);motoAudio.setDrive(guestModel,movingNow()?Math.max(0,38+(sp?.relativeSpeed||0)*3.6):0,sp?.phase==='overtake'?1:0);ctx.fillStyle='#dcff70';for(let i of activeSlots()){let p=slotPos(i,head,temp);ctx.fillRect(X(p.x),Z(p.z),1.4,1.4)}ctx.font='bold 12px system-ui';ctx.fillStyle='#fff';for(let m of MARKS){let p=sample(m.distance);ctx.beginPath();ctx.arc(X(p.x),Z(p.z),3,0,Math.PI*2);ctx.fill();ctx.fillText(m.name.split(' · ')[0],X(p.x)+7,Z(p.z)-5)}for(let i of activeSlots()){let p=participant(i);let k=slotPos(Number(i),head);ctx.fillStyle='#ffb167';ctx.fillRect(X(k.x)-2,Z(k.z)-2,5,5);ctx.fillStyle='#fff';ctx.fillText(p.handle||p.name,X(k.x)+6,Z(k.z)+6)}let focus=slotPos(focusSlot,head);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(X(focus.x),Z(focus.z),7,0,Math.PI*2);ctx.stroke();$('shot').textContent=zone(Math.min(LEN,head))+' · mapa 2D · '+Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+''}draw()}
for(const el of graphicsSelectors())el.onchange=()=>applyGraphicsMode(el.value);syncGraphicsControls();
const filmReactions=createReactionController(),manualReactions=createReactionController();
const reactionCameraPoint=new THREE.Vector3(),reactionProjected=new THREE.Vector3();
function applyCameraReactions(cam,now,controller){
 cam.updateMatrixWorld();const candidates=[];
 for(const [slot,r] of riders){
  if(!r.loaded||!r.g.visible||!r.head)continue;
  reactionCameraPoint.copy(r.g.position);reactionCameraPoint.y+=1.65;const distance=reactionCameraPoint.distanceTo(cam.position);if(distance>17)continue;
  reactionProjected.copy(reactionCameraPoint).project(cam);
  const a=moveState(slot,now);
  const relative=Math.atan2(cam.position.x-r.g.position.x,cam.position.z-r.g.position.z)-r.g.rotation.y;
  const yaw=Math.atan2(Math.sin(relative-Math.PI),Math.cos(relative-Math.PI));
  candidates.push({slot,r,distance,yaw,facing:Math.abs(reactionProjected.x)<.96&&Math.abs(reactionProjected.y)<.96&&Math.abs(reactionProjected.z)<1&&Math.abs(yaw)<1.85,busy:a.pitch>.12||a.burn>.1||a.rev>.6,online:!!(slot===guestSlot&&own||roster.get(slot)?.online)});
 }
 candidates.sort((a,b)=>a.distance-b.distance);const saved=[];
 for(const v of controller.sample(candidates,now,movingNow())){
  const {r,strength,yaw,kind}=v;const box=r.head.geometry.boundingBox|| (r.head.geometry.computeBoundingBox(),r.head.geometry.boundingBox),pivot=box.getCenter(new THREE.Vector3());
  const angle=Math.max(-1.15,Math.min(1.15,-yaw))*strength,rot=new THREE.Quaternion().setFromAxisAngle(Y,angle);
  for(const n of r.g.children){if(!n.userData.pilotHead)continue;const oldP=n.position.clone(),oldQ=n.quaternion.clone();n.quaternion.premultiply(rot);n.position.copy(pivot).multiplyScalar(-1).applyQuaternion(rot).add(pivot);saved.push(()=>{n.position.copy(oldP);n.quaternion.copy(oldQ)})}
  if(kind==='hang'&&strength>.28&&r.normalBody){const body=r.g.userData.pilotBody,line=r.g.userData.pilotOutline,old=body.geometry;r.hangBody??=rider(r.model,false,{...bio(v.slot),selfie:'hang'}).body;body.geometry=line.geometry=r.hangBody;saved.push(()=>{body.geometry=line.geometry=old})}
  if(kind==='wheelie'){const old=r.g.rotation.x,y=r.g.position.y,tilt=.62*strength,grade=r.g.userData.roadGrade||0,stunt=old-Math.atan(grade);const before=groundedPose(r.wheelSupports,grade,stunt,r.g.rotation.z,groundTemp).lift;const after=groundedPose(r.wheelSupports,grade,stunt+tilt,r.g.rotation.z,groundTemp).lift;r.g.rotation.x+=tilt;r.g.position.y+=after-before;saved.push(()=>{r.g.rotation.x=old;r.g.position.y=y});}
  else if(kind==='rev'){const y=r.g.position.y;r.g.position.y+=.019*Math.sin(now*.08)*strength;saved.push(()=>r.g.position.y=y)}
  if(v.fresh&&(kind==='rev'||kind==='wheelie'))motoAudio.nearby(kind,r.model);
 }
 return ()=>{for(let i=saved.length-1;i>=0;i--)saved[i]();}
}
let filmCanvas=null,filmTarget=null,filmCamera=null,filmPixels=null,filmImage=null,filmCtx=null,filmLast=0,filmEpoch=0,filmShot=-1,autoEndAt=0,filmFrameReady=false,filmBusy=false,filmGeneration=0;
const filmPlates=new Map();
function releaseFilmScene(){filmGeneration++;filmReactions.clear();if(!filmBusy)filmTarget?.dispose();filmTarget=null;filmCamera=null;filmPixels=null;filmImage=null;filmCtx=null;filmFrameReady=false;filmLast=0;filmEpoch=0;filmShot=-1;for(const p of filmPlates.values()){scene?.remove(p.sprite);p.sprite.material.map.dispose();p.sprite.material.dispose()}filmPlates.clear();}
function setupFilmScene(){
 const cv=$('director-film-preview'),portrait=$('director-film-format').value==='vertical',long=lowPower?640:960,short=Math.round(long*9/16);
 const w=portrait?short:long,h=portrait?long:short;
 cv.width=w;cv.height=h;filmCanvas=cv;filmCtx=cv.getContext('2d',{alpha:false});if(!filmCtx)throw Error('Prévia automática indisponível.');
 filmCamera=new THREE.PerspectiveCamera(55,w/h,.55,camera.far);filmTarget=new THREE.WebGLRenderTarget(w,h,{depthBuffer:true,stencilBuffer:false});filmTarget.texture.colorSpace=THREE.SRGBColorSpace;
 filmPixels=new Uint8Array(w*h*4);filmImage=filmCtx.createImageData(w,h);
}
function renderAutomaticFilm(now,head,center,current,mainShot,gap,finalTime=null){
 const delay=lowPower?Math.max(85,Math.min(500,gap*1.7)):Math.max(50,Math.min(350,gap*1.35));
 if(filmBusy||filmLast&&now-filmLast<delay)return;
 filmLast=now;
 try{
  if(!filmTarget){setupFilmScene();filmEpoch=now;}
  const anchor=Math.max(0,Math.min(N-1,$('director-target').value==='own'&&Math.abs(centerSlot(guestSlot)-center)<(lowPower?100:180)?guestSlot:current)),p=slotPos(anchor,head,{});
  const shot=automaticShot((now-filmEpoch)/1000,tunnelMix(p.distance,LANDMARKS)>.1);
  if(shot.name!==filmShot){filmShot=shot.name;$('director-film-shot').textContent=shot.name;}
  const pose=directorPose(p,shot);
  const goal=new THREE.Vector3(...pose.position);if(tunnelMix(p.distance,LANDMARKS)>.1||filmLast===now&&filmEpoch===now)filmCamera.position.copy(goal);else filmCamera.position.lerp(goal,.46);filmCamera.up.set(0,1,0);filmCamera.lookAt(...pose.target);filmCamera.fov+=(pose.fov-filmCamera.fov)*.4;filmCamera.updateProjectionMatrix();if(finalTime!==null){celebration?.camera(filmCamera,finalTime);$('director-film-shot').textContent='Chegada · drone final';}else{filmCamera.far=lowPower?235:320;filmCamera.updateProjectionMatrix()}filmCamera.updateMatrixWorld();
  const hidden=[];
  for(const r of riders.values()){if(!r.loaded||!r.g.visible)continue;for(const node of r.g.children)if(node.userData.pilotHead&&!node.visible){hidden.push([node,false]);node.visible=true;}if(r.cockpit?.visible){hidden.push([r.cockpit,true]);r.cockpit.visible=false;}}
  for(const v of nameplates.values()){hidden.push([v.sprite,v.sprite.visible]);v.sprite.visible=false;}
  const oldTarget=renderer.getRenderTarget(),shadowAuto=renderer.shadowMap.autoUpdate,restore=finalTime===null?applyCameraReactions(filmCamera,now,filmReactions):null;
  let read=null;const target=filmTarget,pixels=filmPixels,generation=filmGeneration,w=filmCanvas.width,h=filmCanvas.height;
  try{
   updateNameplates(head,now,-1,anchor,filmCamera,filmPlates);
   renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(filmTarget);renderer.render(scene,filmCamera);if(renderer.readRenderTargetPixelsAsync)read=renderer.readRenderTargetPixelsAsync(target,0,0,w,h,pixels);else renderer.readRenderTargetPixels(target,0,0,w,h,pixels);
  }finally{restore?.();renderer.setRenderTarget(oldTarget);renderer.shadowMap.autoUpdate=shadowAuto;for(const v of hidden)v[0].visible=v[1];for(const v of filmPlates.values())v.sprite.visible=false;}
  const copy=()=>{if(generation!==filmGeneration)return;const stride=w*4;for(let y=0;y<h;y++)filmImage.data.set(pixels.subarray((h-1-y)*stride,(h-y)*stride),y*stride);filmCtx.putImageData(filmImage,0,0);filmFrameReady=true;filmLast=performance.now();};
  if(read){filmBusy=true;read.then(copy).catch(e=>{console.warn('Leitura do vídeo',e);autoFilm.stop('Gravação interrompida. Clipes já finalizados preservados.');releaseFilmScene()}).finally(()=>{filmBusy=false;if(generation!==filmGeneration)target.dispose()});}else copy();
 }catch(e){console.warn('Câmera automática',e);autoFilm.stop('Câmera automática indisponível neste aparelho. Use a gravação manual.');releaseFilmScene();}
}
const autoFilm=createAutomaticRecorder({button:$('director-auto-record'),status:$('auto-record-status'),indicator:$('auto-record-badge'),files:$('auto-record-files'),canvas:()=>filmFrameReady?filmCanvas:null,audioStream:()=>motoAudio.recordingStream(),lowPower,onActive:on=>{
 $('director-film-format').disabled=on;$('director-film-shot').textContent=on?'Preparando câmera…':'Câmera desligada';if(!on)releaseFilmScene();
 if(on){recorder?.stop();$('director-record').disabled=true;if($('director-target').value==='own')followOwn();enableMotor();}else $('director-record').disabled=false;
}});
const recorder=createFrameRecorder({button:$('director-record'),indicator:$('recording-indicator'),stopButton:$('recording-stop'),status:$('recording-status'),audioStream:()=>motoAudio.recordingStream(),canvas:()=>organizer&&ready&&!fallbackMode&&!contextLost?renderer.domElement:null});
const manualRecordClick=$('director-record').onclick;$('director-record').onclick=()=>{if(!autoFilm.active&&!autoFilm.finishing){if(!recorder.active)enableMotor();manualRecordClick();}};
const pointers=new Map();let lastPinch=0,droneVelocity=0,droneCursor=0,droneTarget=0,droneYaw=0,droneTilt=0;const view=$('view');
function droneSeek(i){if(!organizer||stopState)return;droneVelocity=0;droneTarget=Math.max(0,Math.min(N-1,Number(i)));shot=5;auto=false;directorAuto=false;$('director-auto').setAttribute('aria-pressed','false');if(Math.abs(droneTarget-droneCursor)>300){droneCursor=droneTarget;focusSlot=Math.round(droneCursor);lastLOD=0;syncTour()}}
function activateDrone(){if(shot!==5){droneCursor=droneTarget=focusSlot;droneYaw=orbitYaw}shot=5;auto=false}
function updateDrone(dt){if(!organizer||shot!==5||stopState)return;if(!pointers.size){droneTarget=Math.max(0,Math.min(N-1,droneTarget+droneVelocity*dt));droneVelocity=glideDrone(droneVelocity,dt)}droneCursor=smoothDrone(droneCursor,droneTarget,dt);if(Math.abs(droneCursor-droneTarget)<.01)droneCursor=droneTarget;orbitYaw=smoothDrone(orbitYaw,droneYaw,dt);const slot=Math.max(0,Math.min(N-1,Math.floor(droneCursor/LANES)*LANES+Math.min(3,LANES-1)));if(slot!==focusSlot){focusSlot=slot;syncTour()}}
view.addEventListener('pointerdown',e=>{if(obs&&!organizer||!isScenePointer(e.target))return;view.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,t:performance.now()});lastPinch=0;droneVelocity=0;if(organizer&&shot!==5){droneCursor=droneTarget=focusSlot;droneYaw=orbitYaw}});
view.addEventListener('pointermove',e=>{let prev=pointers.get(e.pointerId);if(!prev)return;let dx=e.clientX-prev.x,dy=e.clientY-prev.y;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,t:performance.now()});if(pointers.size===2){droneVelocity=0;let [a,b]=pointers.values(),d=Math.hypot(a.x-b.x,a.y-b.y);if(lastPinch)zoom=pinchDrone(zoom,lastPinch,d);lastPinch=d;return}if(organizer&&shot===5){const next=dragDrone({slot:droneTarget,yaw:droneYaw},dx,dy,zoom,N);droneVelocity=Math.max(-240,Math.min(240,(next.slot-droneTarget)/Math.max(.016,(performance.now()-prev.t)/1000)));droneTarget=next.slot;droneYaw=next.yaw;directorAuto=false;$('director-auto').setAttribute('aria-pressed','false');return}orbitYaw-=dx*.009;orbitPitch=Math.max(-4,Math.min(16,orbitPitch+dy*.045));if(auto){shot=Math.floor(progress().t/16)%4===3?2:0;auto=false}});
for(let evt of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(evt,e=>{const prev=pointers.get(e.pointerId);if(prev&&performance.now()-prev.t>120||evt==='pointercancel')droneVelocity=0;pointers.delete(e.pointerId);lastPinch=0});
view.addEventListener('wheel',e=>{if(obs&&!organizer||!isScenePointer(e.target))return;e.preventDefault();zoom=Math.max(.16,Math.min(4,zoom*Math.exp(e.deltaY*.001)));},{passive:false});

$('camera').onclick=()=>{orbitYaw=orbitPitch=0;zoom=1;shot=(auto?Math.floor(progress().t/12)%4:shot)+1;shot%=5;auto=false;cameraUI()};
$('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.querySelector('.visual').requestFullscreen?.()};
const motoAudio=createMotoAudio(),garage=createGarage(async id=>{await Promise.all(['integral3d','uvex'].map(loadImported));await loadImported('mxhelmet');return loadModel(id)});
function motorUI(){const b=$('motor');b.textContent=motoAudio.enabled?'Som ligado':'Ativar som';b.setAttribute('aria-pressed',String(motoAudio.enabled));}
async function enableMotor(){try{if(!await motoAudio.start())$('action-status').textContent='Toque em Ativar som para ouvir os motores.'}catch(e){console.warn(e);$('action-status').textContent='Toque em Ativar som para tentar novamente.'}finally{motorUI()}}
async function sound(){if(motoAudio.enabled){motoAudio.pause();motorUI()}else await enableMotor()}
function startMove(kind){if(elapsed()>=PERIOD)return;if(!movingNow()){kind=actionBeforeStart(kind);if(!kind)return}else if(kind==='burnout')return;if(stopState||stopPending||!ready||fallbackMode||contextLost){$('action-status').textContent='Aguarde a arena 3D carregar.';return}const now=performance.now();if(now-lastActionAt<250)return;if(focusSlot!==guestSlot)setFocus(guestSlot);lastActionAt=now;activeMove={kind,slot:guestSlot,start:now,duration:actionDuration[kind]};const names={wheelie:'Empinando!',boost:'Acelerando!',rev:'Cortando de giro!',throttle:'Acelerando parado!',burnout:'Queimando pneu!'};$('action-status').textContent=names[kind]+(own?'':' · teste local');if(motoAudio.enabled)motoAudio.play(kind,guestModel);setTimeout(()=>{if(lastActionAt===now)$('action-status').textContent=own?'Sua moto está no comboio.':'Você está no modo de teste.'},3400)}
for(let [id,kind] of [['wheelie','wheelie'],['rev','rev']])$(id).onclick=()=>startMove(kind);
function changePace(direction){const r=currentConvoyMove(guestSlot);if(organizer&&movingNow()){if(direction<0&&!r)void convoyCommand('leader_slow');else if(direction>0&&r?.kind==='leader'&&movementPhase(r,Date.now()+clockOffset,gateRevision)==='leader_slow')void convoyCommand('leader_resume');return;}if(r?.kind==='free'){void convoyCommand(direction>0?'ahead':'behind');return}if(r)return;if(!movingNow()){if(direction>0)startMove('throttle');return}if(stopState||stopPending||!ready||fallbackMode||contextLost)return;if(focusSlot!==guestSlot)setFocus(guestSlot);const mode=pace.toggle(direction);paceUI();$('action-status').textContent=mode>0?'Retornando à sua posição original':mode<0?'Reduzindo dentro do espaço disponível':'Ritmo normal';if(direction>0&&motoAudio.enabled)motoAudio.play('boost',guestModel);if(mode<0)motoAudio.horn()}
function cameraUI(){if(!$('first-person'))return;$('first-person').setAttribute('aria-pressed',String(shot===4));$('camera').textContent=shot===4?'Câmera externa':'Trocar câmera'}

function capture(selfie=false){const source=$('view').querySelector('canvas');if(!source||(!fallbackMode&&!ready)||contextLost){$('action-status').textContent='Aguarde a imagem carregar.';return}if(selfie&&fallbackMode){$('action-status').textContent='Selfie disponível apenas no 3D.';return}try{
 if(renderer&&!fallbackMode){if(selfie&&!stopState){let {head}=progress(),i=focusSlot,p=slotPos(i,head),cam=camera.clone();const pilot=riders.get(i);if(pilot?.g.userData.pilotBody){const pose=rider(pilot.model,false,{...bio(i),selfie:"hang"}).body;pilot.g.userData.pilotBody.geometry=pose;pilot.g.userData.pilotOutline.geometry=pose;}for(const node of pilot?.g.children||[])if(node.userData.pilotHead)node.visible=true;cam.up.set(0,1,0);cam.fov=55;cam.updateProjectionMatrix();cam.position.set(p.x+p.dx*3.25-p.dz*1.75,(p.y||0)+2.15,p.z+p.dz*3.25+p.dx*1.75);cam.lookAt(p.x,(p.y||0)+1.34,p.z);cinema?cinema.render(cam):renderer.render(scene,cam)}else cinema?cinema.render(camera):renderer.render(scene,camera)}
 const cv=document.createElement('canvas');cv.width=source.width;cv.height=source.height;const ctx=cv.getContext('2d');ctx.drawImage(source,0,0);let font=Math.max(12,cv.width*.034);ctx.font='bold '+font+'px system-ui';ctx.textAlign='left';ctx.textBaseline='bottom';ctx.lineWidth=font*.14;ctx.strokeStyle='#101417';ctx.fillStyle='#fff';const title=selfie?'EU PARTICIPEI DO':'ROLÊ DA VIRADA';if(selfie){ctx.font='900 '+Math.max(15,cv.width*.055)+'px system-ui';ctx.fillStyle='#dfff67';ctx.strokeText(title,cv.width*.045,cv.height*.86,cv.width*.91);ctx.fillText(title,cv.width*.045,cv.height*.86,cv.width*.91);ctx.font='900 '+Math.max(20,cv.width*.078)+'px system-ui';ctx.fillStyle='#fff';ctx.strokeText('ROLÊ DA VIRADA 2027',cv.width*.045,cv.height*.93,cv.width*.91);ctx.fillText('ROLÊ DA VIRADA 2027',cv.width*.045,cv.height*.93,cv.width*.91);ctx.font='bold '+font+'px system-ui';ctx.fillStyle='#dfff67';ctx.strokeText(own?.handle||riderHandles[guestSlot],cv.width*.045,cv.height*.975,cv.width*.91);ctx.fillText(own?.handle||riderHandles[guestSlot],cv.width*.045,cv.height*.975,cv.width*.91)}else{ctx.strokeText(title,cv.width*.045,cv.height*.96,cv.width*.91);ctx.fillText(title,cv.width*.045,cv.height*.96,cv.width*.91)}
 if(renderer&&!fallbackMode&&selfie){const r=riders.get(focusSlot);if(r?.normalBody){r.g.userData.pilotBody.geometry=r.normalBody;r.g.userData.pilotOutline.geometry=r.normalBody}if(shot===4)for(const node of riders.get(focusSlot)?.g.children||[])if(node.userData.pilotHead)node.visible=false;if(cinema)cinema.render(camera);else renderer.render(scene,camera)}
 if(photoURL)URL.revokeObjectURL(photoURL);cv.toBlob(blob=>{if(!blob)return;photoFile=new File([blob],'role-da-virada.png',{type:'image/png'});photoURL=URL.createObjectURL(blob);$('photo-preview').src=photoURL;$('photo-save').href=photoURL;$('photo-save').download='role-da-virada-'+Date.now()+'.png';$('photo-dialog').showModal?.();$('action-status').textContent='Foto pronta para salvar!'},'image/png')
 }catch(e){console.error(e);$('action-status').textContent='Não foi possível capturar a foto. Tente novamente.'}}
$('guest-bike').onchange=async()=>{if(own)return;const id=$('guest-bike').value;if(!Object.hasOwn(catalog,id))return;if(!ready||fallbackMode){guestModel=id;setFocus(guestSlot);return}$('action-status').textContent='Preparando '+MODELS[id]+'…';const model=await loadLOD(id);if(!model){$('action-status').textContent='Não foi possível carregar essa moto.';return}if($('guest-bike').value!==id||own)return;guestModel=id;setFocus(guestSlot);$('action-status').textContent='Tudo pronto! Você está pilotando sem cadastro.'};
let photoFile;const shareCaption='🏍️ EU FIZ PARTE DO ROLÊ DA VIRADA! De Florianópolis a Balneário Camboriú, fiz parte desse comboio virtual. Uma experiência que ficará na memória! 🔥 Idealizado por @a_rysousa #RoleDaVirada #RoleDeMotos #Floripa #BalnearioCamboriu #Motociclismo';
$('photo-copy').onclick=async()=>{try{await navigator.clipboard.writeText(shareCaption);$('share-status').textContent='Legenda copiada! Cole na publicação e marque @a_rysousa.'}catch{$('share-status').textContent='Copie a legenda no campo acima.'}};
$('photo-share').onclick=async()=>{if(!photoFile)return;try{if(navigator.canShare?.({files:[photoFile]})&&navigator.share){await navigator.share({files:[photoFile],text:shareCaption});$('share-status').textContent='Se escolheu o Instagram, confirme a publicação e confira a marcação.'}else{$('share-status').textContent='Salve a foto, copie a legenda e abra o Instagram.'}}catch(e){if(e.name!=='AbortError')$('share-status').textContent='Compartilhamento indisponível. Salve a foto e copie a legenda.'}};
$('photo').onclick=()=>capture(false);$('selfie').onclick=()=>{if(focusSlot!==guestSlot){setFocus(guestSlot);$('action-status').textContent='Câmera na sua moto. Toque em Selfie novamente.';return}if(!riders.get(guestSlot)?.loaded){$('action-status').textContent='Aguarde sua moto carregar.';return}capture(true)};$('photo-close').onclick=()=>$('photo-dialog').close();$('motor').onclick=sound;
window.addEventListener('keydown',e=>{if(!arenaActive||e.target.matches('input,select,textarea'))return;const k=e.key.toLowerCase();if(e.repeat)return;if(k==='m')sound();if(k==='c')$('camera').click();if(k==='f')$('fullscreen').click();if(k==='e')startMove('wheelie');if(k==='a')changePace(1);if(k==='s')changePace(-1);if(k==='r')startMove('rev');if(k==='p')capture()});
const visual=document.querySelector('.visual'),overlay=document.createElement('div'),menu=document.createElement('div'),toggle=document.createElement('button');
overlay.id='ride-actions';menu.id='ride-menu';menu.hidden=true;toggle.id='ride-menu-toggle';toggle.textContent='☰';toggle.setAttribute('aria-label','Opções do rolê');toggle.onclick=()=>{const opening=menu.hidden;setActionMenu(false);menu.hidden=!opening;if(opening)renderOnline();toggle.setAttribute('aria-expanded',String(opening))};visual.append(toggle,menu,overlay);overlay.append(document.querySelector('.arena-actions'));const grid=overlay.querySelector('.action-grid');grid.id='ride-action-list';
const actionToggle=document.createElement('button');actionToggle.id='ride-action-toggle';actionToggle.type='button';actionToggle.setAttribute('aria-controls',grid.id);visual.append(actionToggle);
function setActionMenu(open){grid.hidden=!open;actionToggle.setAttribute('aria-expanded',String(open));actionToggle.setAttribute('aria-label',open?'Recolher ações da moto':'Mostrar ações da moto');actionToggle.title=open?'Recolher ações':'Mostrar ações';actionToggle.textContent=open?'⌃':'⌄';if(open){menu.hidden=true;toggle.setAttribute('aria-expanded','false')}}
actionToggle.onclick=()=>setActionMenu(grid.hidden);setActionMenu(false);toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','ride-menu');
function extra(id,label,handler){let b=document.createElement('button');b.id=id;b.textContent=label;b.type='button';b.onclick=handler;return b}const slow=extra('slow','Reduzir',()=>changePace(-1)),first=extra('first-person','1ª pessoa',()=>{if(fallbackMode)return;shot=shot===4?0:4;auto=false;orbitYaw=orbitPitch=0;zoom=1;cameraUI()}),closer=extra('zoom-in','Zoom +',()=>{zoom=Math.max(.16,zoom*.72)}),farther=extra('zoom-out','Zoom −',()=>{zoom=Math.min(3,zoom/.72)});const rideStop=extra('ride-stop','Posto',visitStop),moveStatus=$('convoy-move-status');$('free-spot').hidden=true;grid.replaceChildren($('boost'),$('wheelie'),$('rev'),$('burnout'),$('front-spot'),$('free-spot'),$('return-spot'),rideStop,$('selfie'),$('photo'),first,$('camera'),closer,farther,$('fullscreen'));visual.append($('motor'),moveStatus);
const gamepad=document.createElement('div');gamepad.id='gamepad';
const leftPad=document.createElement('div'),rightPad=document.createElement('div');leftPad.className='gamepad-left';rightPad.className='gamepad-right';
const steer=(d)=>{if(!movingNow()||!own||stopState||currentConvoyMove(guestSlot))return;if(focusSlot!==guestSlot)setFocus(guestSlot);pace.steer(d);};
leftPad.append(extra('steer-left','◀',()=>steer(-1)),extra('steer-right','▶',()=>steer(1)));
for(const [id,label] of [['boost','Acelerar'],['wheelie','Empinar'],['rev','Cortar giro'],['burnout','Borrachão']])$(id).textContent=label;
slow.textContent='Frear';rightPad.append($('boost'),slow,$('wheelie'),$('rev'),$('burnout'));gamepad.append(leftPad,rightPad);visual.append(gamepad);
window.addEventListener('keydown',e=>{if(!arenaActive||e.target.matches('input,select,textarea'))return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();steer(e.key==='ArrowLeft'?-1:1)}});
motorUI();$('boost').onclick=()=>changePace(1);$('burnout').onclick=()=>startMove('burnout');$('motor').textContent=motoAudio.enabled?'Silenciar motores':'Ativar motores';for(const el of [document.querySelector('.graphics-control'),document.querySelector('.guest-entry'),document.querySelector('.route-chooser'),document.querySelector('.tour')])menu.append(el);const dock=document.querySelector('.stop-panel');dock.id='pit-dock';dock.hidden=true;visual.append(dock);$('controls').hidden=true;
let onlineRows=[],onlineTest=true;
function renderOnline(){const query=$('rider-search').value.trim().toLowerCase(),root=$('online-list');const n=onlineRows.filter(p=>p.online===true).length;$('online-count').textContent=onlineTest?n+' online agora':onlineRows.length+' participantes';const matches=onlineRows.filter(p=>p.online===true&&(!query||p.handle.toLowerCase().includes(query.replace(/^@/,'')))).sort((a,b)=>Number(b.online)-Number(a.online)||a.slot-b.slot);root.replaceChildren();if(!matches.length){const empty=document.createElement('small');empty.textContent=query?'Nenhum participante encontrado.':'Aguardando participantes.';root.append(empty)}if(matches.length>100){const hint=document.createElement('small');hint.textContent='Mostrando 100 de '+matches.length+' · busque um @ para localizar os demais.';root.append(hint)}for(const p of matches.slice(0,100)){const b=document.createElement('button');b.type='button';b.textContent=p.handle+(onlineTest?(p.online?' · online':' · offline'):'');b.onclick=()=>{setFocus(p.slot);menu.hidden=true};root.append(b)}}
$('rider-search').addEventListener('input',renderOnline);
$('director-front').onclick=()=>droneSeek(activeSlots()[0]??guestSlot);$('director-end').onclick=()=>droneSeek(activeSlots().at(-1)??guestSlot);$('director-range').oninput=e=>droneSeek(Number(e.target.value));$('director-zoom-in').onclick=()=>{activateDrone();zoom=Math.max(.16,zoom*.75)};$('director-zoom-out').onclick=()=>{activateDrone();zoom=Math.min(4,zoom/ .75)};$('director-tilt').onclick=()=>{activateDrone();droneTilt=droneTilt>=12?-2:droneTilt+3.5};$('director-fullscreen').onclick=()=>$('fullscreen').click();$('director-hide').onclick=()=>{$('director-controls').hidden=true;$('director-activity').hidden=true;$('director-show').hidden=false;$('director-own-float').hidden=false};$('director-show').onclick=()=>{$('director-controls').hidden=false;$('director-show').hidden=true;$('director-own-float').hidden=true};
function directorCamera(mode){if(!organizer||fallbackMode)return;directorAuto=false;auto=false;$('director-auto').setAttribute('aria-pressed','false');if(mode===5)activateDrone();else shot=mode;orbitYaw=orbitPitch=droneTilt=droneYaw=0;zoom=1;lastLOD=0;cameraUI();for(const b of document.querySelectorAll('[data-director-shot]'))b.setAttribute('aria-pressed',String(Number(b.dataset.directorShot)===mode));}
function followOwn(){if(!organizer)return;setFocus(guestSlot);$('director-target').value='own';directorCamera(6);lastFocus=-1;$('director-status').textContent='Acompanhando '+(own?.handle||'sua moto')+' · câmera independente da gravação automática.';}
$('director-own').onclick=followOwn;$('director-own-float').onclick=followOwn;
for(const b of document.querySelectorAll('[data-director-shot]'))b.onclick=()=>directorCamera(Number(b.dataset.directorShot));
$('director-target').onchange=()=>{if(!organizer)return;if($('director-target').value==='own'){followOwn();return}setFocus(Number($('director-target').value));directorAuto=false;$('director-auto').setAttribute('aria-pressed','false');};
$('director-drone').onclick=()=>{if(!organizer||fallbackMode)return;activateDrone();orbitYaw=orbitPitch=droneTilt=droneYaw=0;zoom=1;cameraUI();$('director-status').textContent='Drone · arraste para percorrer e girar.'};
$('director-auto').onclick=()=>{directorAuto=!directorAuto;$('director-auto').setAttribute('aria-pressed',String(directorAuto));$('director-status').textContent=directorAuto?'Seguindo manobras em sequência.':'Drone manual.'};
setInterval(()=>{if(arenaActive){updateGateUI();updateMovementUI()}},250);
$('front-spot').onclick=()=>convoyCommand('front');$('free-spot').onclick=()=>convoyCommand('free');$('return-spot').onclick=()=>convoyCommand('return');
window.addEventListener('beforeunload',e=>{if(autoFilm.active||autoFilm.finishing){e.preventDefault();e.returnValue='';}});
initPanel({onMovement:receiveMovement,onGate:acceptGate,onActivity:a=>{if(Date.now()+clockOffset-Date.parse(a.created_at)<12000){activityQueue.push(a);if(activityQueue.length>200)activityQueue.shift()}},onFollow:a=>{setFocus(mapLeader(a).slot);droneTarget=droneCursor=focusSlot;droneYaw=orbitYaw;shot=5;auto=false;directorAuto=false;$('director-auto').setAttribute('aria-pressed','false')},onPreview:o=>garage.show(compatibleLook(o)),onGesture:()=>enableMotor(),onEnter(o,asAdmin){
 garage.stop();setActionMenu(false);menu.hidden=true;toggle.setAttribute('aria-expanded','false');organizer=asAdmin;localPractice=!!o.practice;$('director-show').hidden=true;$('director-own-float').hidden=true;gateReady=false;gateStart=0;gateRevision=-1;$('landmark-select').disabled=!asAdmin&&!localPractice;document.body.classList.add('ride-mode');arenaActive=true;paceUI();if(asAdmin&&obs)document.body.classList.add('obs');eventEpoch=Date.parse(o.event_started_at)||0;rehearsalMode=!!o.rehearsal;clockOffset=o.clock_offset||0;pace.reset();roster.clear();remoteStates.clear();convoyMoves.clear();lastSend=0;wasMoving=false;lastKind='';o=mapLeader(o);guestLook=compatibleLook(o);guestModel=eventNprModel(guestLook.model);guestLook.model=guestModel;own=o.handle?o:null;if(Number.isInteger(o.slot)){guestSlot=o.slot;localPreview=null;$('landmark-select').value='';$('preview-note').textContent=localPractice?'Teste local · independente do evento.':'Percurso sincronizado pelo relógio do ensaio.'}else if(!sceneStarting)localPreview=obs?null:{distance:Math.floor(guestSlot/LANES)*SPACING,offset:Math.floor(guestSlot/LANES)*SPACING,start:performance.now()};
 if(![...$('guest-bike').options].some(o=>o.value===guestModel))$('guest-bike').add(new Option(MODELS[guestModel]||'Moto reservada',guestModel));$('guest-bike').value=guestModel;$('guest-bike').disabled=!!own;refreshRiderHandles();focusSlot=guestSlot;shot=asAdmin?6:0;auto=false;droneVelocity=0;orbitYaw=orbitPitch=droneTilt=0;zoom=1;if(asAdmin){droneTarget=droneCursor=focusSlot;droneYaw=0;$('director-target').value='own';$('director-identity').textContent='Administrador · '+o.handle;directorCamera(6);void autoFilm.refresh();}lastLOD=0;lastFocus=-1;syncTour();updateUI();
 motorUI();if(!sceneStarting){sceneStarting=true;sceneInit().catch(e=>{console.error(e);renderer?.domElement.remove();fallback(e)})}else if(ready){detailWindow(focusSlot);setFocus(focusSlot)}
 },onRemoteState:remoteEvent,onClose(){clearStop();setActionMenu(false);recorder.stop();autoFilm.stop();releaseFilmScene();arenaActive=false;document.body.classList.remove('ride-mode');menu.hidden=true;motoAudio.pause();motorUI();if(document.fullscreenElement)document.exitFullscreen?.()},onRoster(rows,isTest){roster.clear();const remapped=rows.map(mapLeader);for(let o of remapped)roster.set(o.slot,o);onlineRows=remapped.filter(p=>p.online===true);onlineTest=isTest;refreshRiderHandles();if(!visibleSlot(focusSlot))setFocus(guestSlot);lastLOD=0;syncTour();$('online-count').textContent=onlineRows.filter(p=>p.online===true).length+' online agora';if(!menu.hidden)renderOnline()},onRosterError(){ $('online-count').textContent='Reconectando participantes…';}},catalog,obs).then(()=>window.roleBootReady?.()).catch(e=>window.roleBootFailed?.(e));
