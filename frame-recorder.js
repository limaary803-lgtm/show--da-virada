// VP8 frames with an explicit 30 fps timeline. No dependence on wall-clock gaps.
const FPS=30,STEP=1e6/FPS,MAX_FRAMES=FPS*60*5,MAX_BYTES=180*1024*1024;
const hex=s=>Uint8Array.from(s.match(/../g).map(x=>parseInt(x,16)));
const bytes=(...a)=>Uint8Array.from(a);
function uint(n){const a=[];do{a.unshift(n%256);n=Math.floor(n/256)}while(n);return bytes(...a)}
function size(n){for(let w=1;w<=7;w++)if(n<2**(7*w)-1){const a=new Uint8Array(w);for(let j=w-1;j>=0;j--){a[j]=n%256;n=Math.floor(n/256)}a[0]|=1<<(8-w);return a}throw Error('Vídeo grande demais')}
function concat(parts){const a=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let i=0;for(const p of parts){a.set(p,i);i+=p.length}return a}
const el=(id,data)=>concat([hex(id),size(data.length),data]);
const U=(id,n)=>el(id,uint(n)),S=(id,s)=>el(id,new TextEncoder().encode(s)),M=(id,...a)=>el(id,concat(a));
function float(n){const a=new Uint8Array(8);new DataView(a.buffer).setFloat64(0,n);return a}
export function muxWebM(chunks,width,height){
 const header=M('1a45dfa3',U('4286',1),U('42f7',1),U('42f2',4),U('42f3',8),S('4282','webm'),U('4287',4),U('4285',2));
 const info=M('1549a966',U('2ad7b1',1000000),S('4d80','Role da Virada'),S('5741','Role da Virada'),el('4489',float(chunks.length*1000/FPS)));
 const tracks=M('1654ae6b',M('ae',U('d7',1),U('73c5',1),U('83',1),S('86','V_VP8'),U('23e383',Math.round(1e9/FPS)),M('e0',U('b0',width),U('ba',height))));
 let clusters=[],base=0,blocks=[];
 function flush(){if(blocks.length){clusters.push(M('1f43b675',U('e7',base),...blocks));blocks=[]}}
 for(const c of chunks){let t=Math.round(c.timestamp/1000);if(!blocks.length||t-base>=2000&&c.key||t-base>30000){flush();base=t}const delta=t-base;blocks.push(el('a3',concat([bytes(0x81,(delta>>8)&255,delta&255,c.key?0x80:0),c.data])))}
 flush();
 const parts=[info,tracks,...clusters],total=parts.reduce((n,p)=>n+p.length,0);
 return new Blob([header,hex('18538067'),size(total),...parts],{type:'video/webm'})
}
export function createFrameRecorder({button,indicator,stopButton,status,canvas}){
 let state=null,starting=false,lastURL=null;
 function say(s){status.textContent=s}
 function ui(on){button.textContent=on?'Parar gravação':'Gravar quadro a quadro';button.setAttribute('aria-pressed',String(on));indicator.hidden=!on}
 function save(blob){if(!blob.size){say('Nenhum quadro gravado.');return}if(lastURL)URL.revokeObjectURL(lastURL);lastURL=URL.createObjectURL(blob);let a=document.createElement('a');a.href=lastURL;a.download='role-da-virada-'+new Date().toISOString().replace(/[:.]/g,'-')+'.webm';a.textContent='Baixar vídeo';status.replaceChildren(document.createTextNode('Vídeo salvo · '),a);a.click()}
 async function stop(){const r=state;if(!r)return;state=null;ui(false);say('Preparando vídeo…');try{
  if(r.encoder){if(r.encoder.state==='configured')await r.encoder.flush();r.encoder.close();if(!r.chunks.length)throw Error('Nenhum quadro gravado');save(muxWebM(r.chunks,r.width,r.height))}
  else if(r.media.state!=='inactive'){r.media.stop()}
 }catch(e){say('Não foi possível concluir: '+e.message)}finally{if(r.encoder)r.stream?.getTracks().forEach(t=>t.stop())}}
 async function start(){if(starting||state)return;const src=canvas();if(!src){say('Aguarde o cenário 3D carregar.');return}starting=true;button.disabled=true;try{
  const scale=Math.min(1,1280/Math.max(src.width,src.height)),w=Math.max(2,Math.floor(src.width*scale/2)*2),h=Math.max(2,Math.floor(src.height*scale/2)*2);
  const capture=document.createElement('canvas');capture.width=w;capture.height=h;const ctx=capture.getContext('2d',{alpha:false});
  const r={width:w,height:h,capture,ctx,count:0,chunks:[],bytes:0,lastFrame:0};
  if(typeof VideoEncoder!=='undefined'&&typeof VideoFrame!=='undefined'){
   try{const config={codec:'vp8',width:w,height:h,bitrate:Math.min(6000000,Math.round(w*h*3.4)),framerate:FPS,latencyMode:'realtime'};const supported=await VideoEncoder.isConfigSupported(config);if(!supported.supported)throw Error('VP8 indisponível');r.encoder=new VideoEncoder({output(chunk){const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);r.chunks.push({timestamp:chunk.timestamp,key:chunk.type==='key',data});r.bytes+=data.length},error(e){if(state===r){state=null;ui(false);say('Falha na codificação: '+e.message)}}});r.encoder.configure(supported.config)}catch(e){r.encoder=null}
  }
  if(!r.encoder){if(!capture.captureStream||typeof MediaRecorder==='undefined')throw Error('Gravação não suportada neste navegador');r.stream=capture.captureStream(30);const mime=['video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));if(!mime)throw Error('WebM indisponível neste navegador');r.media=new MediaRecorder(r.stream,{mimeType:mime,videoBitsPerSecond:2500000});r.media.ondataavailable=e=>{if(e.data.size){r.chunks.push(e.data);r.bytes+=e.data.size}};r.media.onstop=()=>{r.stream.getTracks().forEach(t=>t.stop());save(new Blob(r.chunks,{type:'video/webm'}))};r.media.onerror=()=>{state=null;ui(false);say('Erro de gravação.');r.stream.getTracks().forEach(t=>t.stop())};r.media.start(1000)}
  state=r;ui(true);say(r.encoder?'Quadro a quadro · 30 fps · vídeo sem áudio · até 5 min por clipe':'Modo compatível · tempo real · vídeo sem áudio · até 5 min');
 }catch(e){say(e.message)}finally{starting=false;button.disabled=false}}
 function frame(){const r=state,src=canvas();if(!r||!src)return;const now=performance.now();if(now-r.lastFrame<24)return;if(r.encoder&&r.encoder.encodeQueueSize>4)return;r.lastFrame=now;
  try{r.ctx.drawImage(src,0,0,r.width,r.height);if(r.encoder){const v=new VideoFrame(r.capture,{timestamp:Math.round(r.count*STEP),duration:Math.round(STEP)});try{r.encoder.encode(v,{keyFrame:r.count%60===0})}finally{v.close()}}r.count++;if(r.count%30===0){const secs=Math.floor(r.count/FPS);indicator.querySelector('span').textContent='● REC '+Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0')}if(r.count>=MAX_FRAMES||r.bytes>MAX_BYTES)void stop()}catch(e){void stop()}}
 button.onclick=()=>state?stop():start();stopButton.onclick=stop;return {frame,stop,get active(){return !!state}}
}
