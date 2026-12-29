import {clips64} from './moto-clips.js?v=burn1';
const small=id=>['pop','biz','ybr','titan','bros','crosser','cg125','delivery','moped'].includes(id);
const large=id=>['s1000','cbr650','cf400','cb500x','africa','hayabusa','sport3d','touring3d'].includes(id);
const type=id=>large(id)?'hornet-rev':small(id)?'titan-rev':'titan-boca';
export function createMotoAudio(){
 let ctx,master,recording,tunnelWet,tunnelLevel=0,ambient,ambientLevel,enabled=false,loading,clips={},action,analyser,meters,lastKind='',serial=0;
 async function start(){
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
  if(!ctx){ctx=new AC();master=ctx.createGain();master.gain.value=.78;const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-3;limiter.ratio.value=8;master.connect(limiter).connect(ctx.destination);recording=ctx.createMediaStreamDestination();limiter.connect(recording);
   const reverb=ctx.createConvolver(),len=Math.floor(ctx.sampleRate*2.4),ir=ctx.createBuffer(2,len,ctx.sampleRate);
   for(let ch=0;ch<2;ch++){const data=ir.getChannelData(ch);let prev=0;for(let i=0;i<len;i++){const n=(Math.random()*2-1),t=i/len;prev=prev*.75+n*.25;data[i]=prev*Math.pow(1-t,3.2)*.85}for(const [delay,gain] of [[.08,.65],[.15,.45],[.27,.28],[.43,.16]]){let i=Math.floor(delay*ctx.sampleRate)+ch*13;data[i]+=gain}}
   reverb.buffer=ir;tunnelWet=ctx.createGain();tunnelWet.gain.value=tunnelLevel*.72;master.connect(reverb).connect(tunnelWet).connect(limiter)}
  await ctx.resume();enabled=true;
  if(!loading)loading=Promise.all(['comboio',...Object.keys(clips64)].map(async id=>{let buffer;if(id==='comboio'){const r=await fetch('./assets/audio/comboio.mp3');if(!r.ok)throw Error('Áudio '+id);buffer=await r.arrayBuffer()}else{buffer=Uint8Array.from(atob(clips64[id]),c=>c.charCodeAt(0)).buffer}clips[id]=await ctx.decodeAudioData(buffer)})).catch(e=>{loading=null;throw e});
  await loading;if(!enabled)return false;
  if(!ambient){ambient=ctx.createBufferSource();ambient.buffer=clips.comboio;ambient.loop=true;ambientLevel=ctx.createGain();ambientLevel.gain.value=.86;ambient.connect(ambientLevel).connect(master);ambient.start()}
  return true
 }
 function pause(){enabled=false;serial++;try{action?.stop()}catch{}action=null;lastKind='';if(ambientLevel)ambientLevel.gain.setTargetAtTime(.86,ctx.currentTime,.12);ctx?.suspend().catch(()=>{})}
 async function play(kind,id){
  if(!enabled)return;const request=++serial;
  try{await start();if(!enabled||request!==serial)return;try{action?.stop()}catch{}
   const source=ctx.createBufferSource();action=source;lastKind=kind;const clip=kind==='rev'?type(id):kind==='wheelie'?(large(id)?'wheelie-hornet':'wheelie-titan'):kind==='burnout'?(large(id)?'hornet-rev':'burn-titan'):(large(id)?'throttle-hornet':'throttle-titan');source.buffer=clips[clip];const at=ctx.currentTime;
   source.playbackRate.value=kind==='wheelie'?.86:kind==='burnout'?1.03:1;
   if(kind==='wheelie'||kind==='throttle'||kind==='boost'){source.playbackRate.setValueAtTime(.86,at);source.playbackRate.linearRampToValueAtTime(1.16,at+.85);source.playbackRate.linearRampToValueAtTime(.98,at+2.25)}
   const gain=ctx.createGain();gain.gain.value=kind==='rev'?.48:kind==='wheelie'?.64:kind==='burnout'?.58:.57;analyser=ctx.createAnalyser();analyser.fftSize=256;meters=new Float32Array(analyser.fftSize);source.connect(analyser).connect(gain).connect(master);
   ambientLevel.gain.setTargetAtTime(kind==='rev'?.79:.74,ctx.currentTime,.065);
   source.onended=()=>{if(action!==source)return;lastKind='';action=null;ambientLevel.gain.setTargetAtTime(.86,ctx.currentTime,.18)};
   source.start();if(kind==='wheelie'||kind==='burnout'){try{source.stop(at+(kind==='wheelie'?2.7:3.4))}catch{}}
  }catch(e){console.warn(e)}
 }
 function revPulse(){if(!enabled||lastKind!=='rev'||!analyser||!meters)return 0;analyser.getFloatTimeDomainData(meters);let rms=0,peak=0;for(const v of meters){rms+=v*v;peak=Math.max(peak,Math.abs(v))}return Math.min(1,Math.sqrt(rms/meters.length)*2.3+peak*.85)}
 function horn(){if(!enabled||!ctx||!master)return;for(let i=0;i<2;i++){const at=ctx.currentTime+i*.23,osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='triangle';osc.frequency.value= i?430:380;gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.055,at+.025);gain.gain.setValueAtTime(.045,at+.12);gain.gain.exponentialRampToValueAtTime(.001,at+.18);osc.connect(gain).connect(master);osc.start(at);osc.stop(at+.19)}}
 function setTunnel(value){const next=Math.max(0,Math.min(1,value));if(Math.abs(next-tunnelLevel)<.035)return;tunnelLevel=next;if(tunnelWet)tunnelWet.gain.setTargetAtTime(tunnelLevel*.78,ctx.currentTime,.16)}
 let lastNearby=0;async function nearby(kind,id){if(!enabled||!ctx||Date.now()-lastNearby<900)return;lastNearby=Date.now();try{await loading;if(!enabled)return;const key=kind==='rev'?type(id):kind==='wheelie'?(large(id)?'wheelie-hornet':'wheelie-titan'):kind==='burnout'?'burn-titan':large(id)?'throttle-hornet':'throttle-titan';const src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=clips[key];g.gain.value=.16;src.connect(g).connect(master);src.start()}catch{}}
 return {start,pause,play,recordingStream:()=>recording?.stream,revPulse,horn,setTunnel,nearby,get enabled(){return enabled}}
}
