// Real-time recording: browser timestamps follow elapsed time even on slow GPUs.
export function createFrameRecorder({button,indicator,stopButton,status,canvas,audioStream}){
 let state=null,lastURL=null;
 const say=s=>status.textContent=s;
 function ui(on){button.textContent=on?'Parar gravação':'Gravar vídeo';button.setAttribute('aria-pressed',String(on));indicator.hidden=!on}
 function stop(){const r=state;if(!r||r.media.state==='inactive')return;ui(false);button.disabled=true;say('Preparando vídeo…');r.media.stop()}
 function start(){
  const src=canvas();if(!src){say('Aguarde o cenário 3D carregar.');return}
  let stream;try{
   if(!src.captureStream||typeof MediaRecorder==='undefined')throw Error('Gravação indisponível neste navegador.');
   const scale=Math.min(1,1280/Math.max(src.width,src.height)),capture=document.createElement('canvas');capture.width=Math.max(2,Math.floor(src.width*scale/2)*2);capture.height=Math.max(2,Math.floor(src.height*scale/2)*2);
   const ctx=capture.getContext('2d',{alpha:false});ctx.drawImage(src,0,0,capture.width,capture.height);
   stream=capture.captureStream(30);for(const t of audioStream?.()?.getAudioTracks()||[])stream.addTrack(t.clone());
   const mime=['video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));const media=new MediaRecorder(stream,{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:4000000});
   const r={capture,ctx,stream,media,chunks:[],bytes:0,start:performance.now(),last:0};state=r;
   media.ondataavailable=e=>{if(e.data.size){r.chunks.push(e.data);r.bytes+=e.data.size}};
   media.onstop=()=>{if(state===r)state=null;stream.getTracks().forEach(t=>t.stop());button.disabled=false;ui(false);const blob=new Blob(r.chunks,{type:media.mimeType||'video/webm'});if(!blob.size){say('Nenhum quadro gravado.');return}if(lastURL)URL.revokeObjectURL(lastURL);lastURL=URL.createObjectURL(blob);const a=document.createElement('a');a.href=lastURL;a.download='role-da-virada-'+Date.now()+'.'+(blob.type.includes('mp4')?'mp4':'webm');a.textContent='Baixar vídeo';status.replaceChildren(document.createTextNode('Gravação pronta · '),a);a.click()};
   media.onerror=()=>{say('Erro durante a gravação.');stop()};media.start(1000);ui(true);say('Gravando em tempo real · até 5 minutos por clipe'+(stream.getAudioTracks().length?' · com som':' · sem som (ative os motores antes de gravar)'));
  }catch(e){stream?.getTracks().forEach(t=>t.stop());state=null;ui(false);say(e.message)}
 }
 function frame(){const r=state,src=canvas();if(!r||!src||r.media.state!=='recording')return;const now=performance.now(),sec=Math.floor((now-r.start)/1000);if(now-r.last>=30){r.last=now;r.ctx.drawImage(src,0,0,r.capture.width,r.capture.height)}indicator.querySelector('span').textContent='● REC '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');if(sec>=300||r.bytes>=180*1024*1024)stop()}
 button.onclick=()=>state?stop():start();stopButton.onclick=stop;return {frame,stop,get active(){return !!state}}
}
