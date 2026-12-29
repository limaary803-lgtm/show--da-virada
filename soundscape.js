const type=id=>['pop','biz','ybr','titan','bros','crosser'].includes(id)?'giro-leve':['s1000','cbr650','cf400','cb500x','africa'].includes(id)?'giro-esportivo':'giro-medio';
export function createMotoAudio(){
 let ctx,master,ambient,ambientLevel,enabled=false,loading,clips={},action,analyser,meters,lastKind='',serial=0;
 async function start(){
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
  if(!ctx){ctx=new AC();master=ctx.createGain();master.gain.value=.78;const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-3;limiter.ratio.value=8;master.connect(limiter).connect(ctx.destination)}
  await ctx.resume();enabled=true;
  if(!loading)loading=Promise.all(['comboio','acelerar','giro-leve','giro-medio','giro-esportivo'].map(async id=>{const r=await fetch('./assets/audio/'+id+'.mp3');if(!r.ok)throw Error('Áudio '+id);clips[id]=await ctx.decodeAudioData(await r.arrayBuffer())})).catch(e=>{loading=null;throw e});
  await loading;if(!enabled)return false;
  if(!ambient){ambient=ctx.createBufferSource();ambient.buffer=clips.comboio;ambient.loop=true;ambientLevel=ctx.createGain();ambientLevel.gain.value=.86;ambient.connect(ambientLevel).connect(master);ambient.start()}
  return true
 }
 function pause(){enabled=false;serial++;try{action?.stop()}catch{}action=null;lastKind='';if(ambientLevel)ambientLevel.gain.setTargetAtTime(.86,ctx.currentTime,.12);ctx?.suspend().catch(()=>{})}
 async function play(kind,id){
  if(!enabled)return;const request=++serial;
  try{await start();if(!enabled||request!==serial)return;try{action?.stop()}catch{}
   const source=ctx.createBufferSource();action=source;lastKind=kind;source.buffer=clips[kind==='rev'?type(id):'acelerar'];source.playbackRate.value=kind==='rev'?1:['pop','biz','ybr','titan'].includes(id)?1.08:1;
   const gain=ctx.createGain();gain.gain.value=kind==='rev'?(type(id)==='giro-esportivo'?.64:type(id)==='giro-medio'?.28:.46):.57;analyser=ctx.createAnalyser();analyser.fftSize=256;meters=new Float32Array(analyser.fftSize);source.connect(analyser).connect(gain).connect(master);
   ambientLevel.gain.setTargetAtTime(kind==='rev'?.79:.74,ctx.currentTime,.065);
   source.onended=()=>{if(action!==source)return;lastKind='';action=null;ambientLevel.gain.setTargetAtTime(.86,ctx.currentTime,.18)};
   source.start()
  }catch(e){console.warn(e)}
 }
 function revPulse(){if(!enabled||lastKind!=='rev'||!analyser||!meters)return 0;analyser.getFloatTimeDomainData(meters);let rms=0,peak=0;for(const v of meters){rms+=v*v;peak=Math.max(peak,Math.abs(v))}return Math.min(1,Math.sqrt(rms/meters.length)*2.3+peak*.85)}
 function horn(){if(!enabled||!ctx||!master)return;for(let i=0;i<2;i++){const at=ctx.currentTime+i*.23,osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='triangle';osc.frequency.value= i?430:380;gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.055,at+.025);gain.gain.setValueAtTime(.045,at+.12);gain.gain.exponentialRampToValueAtTime(.001,at+.18);osc.connect(gain).connect(master);osc.start(at);osc.stop(at+.19)}}
 return {start,pause,play,revPulse,horn,get enabled(){return enabled}}
}
