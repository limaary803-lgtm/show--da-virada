const type=id=>['pop','biz','ybr','titan','bros','crosser'].includes(id)?'giro-leve':['s1000','cbr650','cf400','cb500x','africa'].includes(id)?'giro-esportivo':'giro-medio';
export function createMotoAudio(){
 let ctx,master,ambient,ambientLevel,enabled=false,loading,clips={},action,analyser,meters,lastKind='',serial=0;
 async function start(){
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
  if(!ctx){ctx=new AC();master=ctx.createGain();master.gain.value=.85;const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-3;limiter.ratio.value=8;master.connect(limiter).connect(ctx.destination)}
  await ctx.resume();enabled=true;
  if(!loading)loading=Promise.all(['comboio','acelerar','giro-leve','giro-medio','giro-esportivo'].map(async id=>{const r=await fetch('./assets/audio/'+id+'.mp3');if(!r.ok)throw Error('Áudio '+id);clips[id]=await ctx.decodeAudioData(await r.arrayBuffer())})).catch(e=>{loading=null;throw e});
  await loading;if(!enabled)return false;
  if(!ambient){ambient=ctx.createBufferSource();ambient.buffer=clips.comboio;ambient.loop=true;ambientLevel=ctx.createGain();ambientLevel.gain.value=.38;ambient.connect(ambientLevel).connect(master);ambient.start()}
  return true
 }
 function pause(){enabled=false;serial++;try{action?.stop()}catch{}action=null;lastKind='';if(ambientLevel)ambientLevel.gain.setTargetAtTime(.38,ctx.currentTime,.12);ctx?.suspend().catch(()=>{})}
 async function play(kind,id){
  if(!enabled)return;const request=++serial;
  try{await start();if(!enabled||request!==serial)return;try{action?.stop()}catch{}
   const source=ctx.createBufferSource();action=source;lastKind=kind;source.buffer=clips[kind==='rev'?type(id):'acelerar'];source.playbackRate.value=kind==='rev'?1:['pop','biz','ybr','titan'].includes(id)?1.08:1;
   const gain=ctx.createGain();gain.gain.value=kind==='rev'?(type(id)==='giro-esportivo'?1.46:type(id)==='giro-medio'?.90:1.20):.8;analyser=ctx.createAnalyser();analyser.fftSize=256;meters=new Float32Array(analyser.fftSize);source.connect(analyser).connect(gain).connect(master);
   ambientLevel.gain.setTargetAtTime(kind==='rev'?.09:.21,ctx.currentTime,.065);
   source.onended=()=>{if(action!==source)return;lastKind='';action=null;ambientLevel.gain.setTargetAtTime(.38,ctx.currentTime,.18)};
   source.start()
  }catch(e){console.warn(e)}
 }
 function revPulse(){if(!enabled||lastKind!=='rev'||!analyser||!meters)return 0;analyser.getFloatTimeDomainData(meters);let rms=0,peak=0;for(const v of meters){rms+=v*v;peak=Math.max(peak,Math.abs(v))}return Math.min(1,Math.sqrt(rms/meters.length)*2.3+peak*.85)}
 return {start,pause,play,revPulse,get enabled(){return enabled}}
}
