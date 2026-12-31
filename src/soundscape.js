import {nprInfo} from './npr-original-info.js';
const legacySound=id=>nprInfo[id]?.fallback||id;
import {clips64} from './moto-clips.js?v=burn1';
const recordings=['real-single-loop','real-single-accel','real-twin-loop','real-twin-accel','real-four-loop','real-ducati-loop','real-sport-pass','real-single-rev'];
const familyOf=id=>['s1000','hayabusa','cbr650','z1000','zh2','sport3d','repsol93'].includes(id)?'four':id==='panigale'?'ducati':['africa','mt25','cf400','cb500x','touring3d'].includes(id)?'twin':'single';
const smallOf=id=>['pop','biz','ybr','titan','bros','crosser','cg125','delivery','moped','titan150','titanclassic','ml125','z50','scooter3d'].includes(id);
const largeOf=id=>['s1000','cbr650','cf400','cb500x','africa','hayabusa','sport3d','touring3d','panigale','z1000','zh2'].includes(id);
const family=id=>familyOf(legacySound(id)),small=id=>smallOf(legacySound(id)),large=id=>largeOf(legacySound(id));
const type=id=>large(id)?'hornet-rev':small(id)?'titan-rev':'titan-boca';
export function createMotoAudio(){
 let driveSource,driveLevel,driveFamily,driveSpeed=0,driveModel='titan',driveMode=0,lastDriveUpdate=0;
 let ctx,master,recording,tunnelWet,tunnelLevel=0,ambient,ambientLevel,enabled=false,loading,clips={},action,analyser,meters,lastKind='',serial=0,requested=false,fallback,playingFallback=false,fallbackAction,coreLoading;
 function fallbackStart(){
  if(!fallback){fallback=new Audio('./assets/audio/comboio.mp3');fallback.loop=true;fallback.preload='auto';fallback.volume=.86}
  return fallback.play().then(()=>{if(requested){if(ambient&&ctx?.state==='running'){fallback.pause();playingFallback=false;}else playingFallback=true;enabled=true;return true}fallback.pause();return false}).catch(()=>false)
 }
 async function loadClip(id){
  try{let buffer;if(id==='comboio'||recordings.includes(id)){const r=await fetch('./assets/audio/'+id+'.mp3');if(!r.ok)throw Error('Áudio '+id);buffer=await r.arrayBuffer()}else buffer=Uint8Array.from(atob(clips64[id]),c=>c.charCodeAt(0)).buffer;
   clips[id]=await ctx.decodeAudioData(buffer);return true
  }catch(e){console.warn('Áudio individual indisponível',id,e);return false}
 }
 async function start(){
  requested=true;
  if(enabled&&ctx?.state==='running'&&ambient)return true;
  const direct=fallbackStart();
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return direct;
  try{
  if(!ctx){ctx=new AC();master=ctx.createGain();master.gain.value=.78;const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-3;limiter.ratio.value=8;master.connect(limiter).connect(ctx.destination);recording=ctx.createMediaStreamDestination();limiter.connect(recording);
   const reverb=ctx.createConvolver(),len=Math.floor(ctx.sampleRate*2.4),ir=ctx.createBuffer(2,len,ctx.sampleRate);
   for(let ch=0;ch<2;ch++){const data=ir.getChannelData(ch);let prev=0;for(let i=0;i<len;i++){const n=(Math.random()*2-1),t=i/len;prev=prev*.75+n*.25;data[i]=prev*Math.pow(1-t,3.2)*.85}for(const [delay,gain] of [[.08,.65],[.15,.45],[.27,.28],[.43,.16]]){let i=Math.floor(delay*ctx.sampleRate)+ch*13;data[i]+=gain}}
   reverb.buffer=ir;tunnelWet=ctx.createGain();tunnelWet.gain.value=tunnelLevel*.72;master.connect(reverb).connect(tunnelWet).connect(limiter)}

   const resume=ctx.resume();
   if(!loading){coreLoading=loadClip('comboio');loading=Promise.all([coreLoading,...Object.keys(clips64).map(loadClip),...recordings.map(loadClip)])}
   // Let HTML audio play immediately; a broken effect must not stop the core engine.
   const unlocked=await Promise.race([resume.then(()=>true).catch(()=>false),new Promise(r=>setTimeout(()=>r(false),1000))]);
   if(!unlocked)return direct;
   await coreLoading;if(!requested)return false;
   if(!ambient&&clips.comboio){ambient=ctx.createBufferSource();ambient.buffer=clips.comboio;ambient.loop=true;ambientLevel=ctx.createGain();ambientLevel.gain.value=.96;ambient.connect(ambientLevel).connect(master);ambient.start()}
   if(ambient&&ctx.state==='running'){if(!requested)return false;fallback.pause();playingFallback=false;enabled=true;updateDrive();return true}
   return direct;
  }catch(e){console.warn('Som WebAudio',e);return direct}
 }
 function updateDrive(){
  if(playingFallback&&fallback)fallback.playbackRate=Math.max(.8,Math.min(1.3,.87+driveSpeed/160));if(!enabled||!ctx||!master||ctx.state!=='running')return;const now=ctx.currentTime;if(driveSource&&now-lastDriveUpdate<.08)return;lastDriveUpdate=now;const f=family(driveModel),clip=clips['real-'+f+'-loop'];if(!clip)return;
  if(driveFamily!==f||!driveSource){try{driveSource?.stop()}catch{}driveSource=ctx.createBufferSource();driveSource.buffer=clip;driveSource.loop=true;driveLevel=ctx.createGain();driveLevel.gain.value=0;const low=ctx.createBiquadFilter();low.type='lowpass';low.frequency.value=5700;driveSource.connect(low).connect(driveLevel).connect(master);driveSource.start();driveFamily=f}
  const speed=Math.min(1.5,Math.max(0,driveSpeed/85)),bias=driveModel==='scooter3d'?1.14:driveModel==='z50'||driveModel==='moped'?1.27:1;
  driveSource.playbackRate.setTargetAtTime(bias*(.78+speed*.88+(driveMode>0?.13:driveMode<0?-.08:0)),ctx.currentTime,.12);
  driveLevel.gain.setTargetAtTime(lastKind?.055:.15+speed*.055,ctx.currentTime,.16);
 }
 function setDrive(id,speed,mode=0){driveModel=id||driveModel;driveSpeed=speed||0;driveMode=mode||0;updateDrive()}
 function chooseClip(kind,id){const f=family(id),largeBike=large(id);if(kind==='rev'){if(!small(id)&&f==='single'&&clips['real-single-rev'])return 'real-single-rev';return type(id)}
  if(kind==='burnout')return largeBike?'hornet-rev':'burn-titan';
  if(kind==='wheelie')return largeBike?'wheelie-hornet':'wheelie-titan';
  if(f==='twin'&&clips['real-twin-accel'])return 'real-twin-accel';
  if(f==='single'&&!small(id)&&clips['real-single-accel'])return 'real-single-accel';
  return largeBike?'throttle-hornet':'throttle-titan';
 }
 function pause(){requested=false;enabled=false;playingFallback=false;fallback?.pause();fallbackAction?.pause();serial++;try{action?.stop()}catch{}action=null;lastKind='';if(ambientLevel)ambientLevel.gain.setTargetAtTime(.96,ctx.currentTime,.12);ctx?.suspend().catch(()=>{})}
 async function play(kind,id){
  if(!enabled)return;const request=++serial;
  if(!ambient||ctx?.state!=='running'||!clips[chooseClip(kind,id)]){try{fallbackAction?.pause();fallbackAction=new Audio('./assets/audio/'+(kind==='rev'?(large(id)?'giro-esportivo':'giro-leve'):'acelerar')+'.mp3');fallbackAction.volume=kind==='rev'?1:.85;await fallbackAction.play()}catch{}return;}
  try{await start();if(!enabled||request!==serial)return;try{action?.stop()}catch{}
   const source=ctx.createBufferSource();action=source;lastKind=kind;const clip=chooseClip(kind,id);source.buffer=clips[clip];const at=ctx.currentTime;
   const bias=id==='scooter3d'?1.15:id==='z50'||id==='moped'?1.22:family(id)==='twin'?.92:1;source.playbackRate.value=(kind==='wheelie'?.86:kind==='burnout'?1.03:1)*bias;
   if(kind==='wheelie'||kind==='throttle'||kind==='boost'){source.playbackRate.setValueAtTime(.86*bias,at);source.playbackRate.linearRampToValueAtTime(1.16*bias,at+.85);source.playbackRate.linearRampToValueAtTime(.98*bias,at+2.25)}
   const gain=ctx.createGain();gain.gain.value=kind==='rev'?.767:kind==='wheelie'?.64:kind==='burnout'?.58:.65;analyser=ctx.createAnalyser();analyser.fftSize=256;meters=new Float32Array(analyser.fftSize);source.connect(analyser).connect(gain).connect(master);
   ambientLevel.gain.setTargetAtTime(kind==='rev'?.79:.74,ctx.currentTime,.065);
   source.onended=()=>{if(action!==source)return;lastKind='';action=null;ambientLevel.gain.setTargetAtTime(.96,ctx.currentTime,.18)};
   source.start();try{source.stop(at+(kind==='wheelie'?2.7:kind==='burnout'?3.4:kind==='rev'?3.1:3.6))}catch{}
  }catch(e){console.warn(e)}
 }
 function revPulse(){if(!enabled||lastKind!=='rev'||!analyser||!meters)return 0;analyser.getFloatTimeDomainData(meters);let rms=0,peak=0;for(const v of meters){rms+=v*v;peak=Math.max(peak,Math.abs(v))}return Math.min(1,Math.sqrt(rms/meters.length)*2.3+peak*.85)}
 function horn(){if(!enabled||!ctx||!master||ctx.state!=='running')return;for(let i=0;i<2;i++){const at=ctx.currentTime+i*.23,osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='triangle';osc.frequency.value= i?430:380;gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.055,at+.025);gain.gain.setValueAtTime(.045,at+.12);gain.gain.exponentialRampToValueAtTime(.001,at+.18);osc.connect(gain).connect(master);osc.start(at);osc.stop(at+.19)}}
 function setTunnel(value){const next=Math.max(0,Math.min(1,value));if(Math.abs(next-tunnelLevel)<.035)return;tunnelLevel=next;if(tunnelWet)tunnelWet.gain.setTargetAtTime(tunnelLevel*.78,ctx.currentTime,.16)}
 let lastNearby=0;async function nearby(kind,id){if(!enabled||!ctx||ctx.state!=='running'||Date.now()-lastNearby<900)return;lastNearby=Date.now();try{await loading;if(!enabled)return;const key=kind==='boost'&&family(id)==='four'&&clips['real-sport-pass']?'real-sport-pass':chooseClip(kind,id);const src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=clips[key];g.gain.value=kind==='rev'?.208:.16;src.connect(g).connect(master);src.start()}catch{}}
 return {start,pause,play,setDrive,recordingStream:()=>recording?.stream,revPulse,horn,setTunnel,nearby,get enabled(){return enabled}}
}
