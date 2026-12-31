// The automatic film camera writes independent four-minute playable clips.
// IndexedDB keeps the clips on the device, so no memory pile-up or permission
// to download multiple files is needed. If storage fails, download immediately.
const DB='role-convoy-auto-film-v36',STORE='clips',PART_MS=240000,MAX_BYTES=90*1024*1024;
const openDB=()=>new Promise((resolve,reject)=>{if(!globalThis.indexedDB)return reject(Error('Armazenamento local indisponível'));const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||Error('Não foi possível abrir o armazenamento'));});
async function dbOp(mode,fn){const db=await openDB();try{return await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,mode);const req=fn(tx.objectStore(STORE));tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error||req.error);tx.onabort=()=>reject(tx.error||Error('Operação cancelada'));})}finally{db.close()}}
const getKeys=()=>dbOp('readonly',s=>s.getAllKeys());
const putClip=(name,blob)=>dbOp('readwrite',s=>s.put(blob,name));
const getClip=name=>dbOp('readonly',s=>s.get(name));
const stamp=()=>new Date().toISOString().replace(/[:.]/g,'-');
export function createAutomaticRecorder({button,status,indicator,files,canvas,audioStream,onActive,lowPower=false}){
 let wanted=false,session=null,clip=null,ending=false,part=0,run='',started=0,lastClock=-1,storageFailed=false;
 const temporary=new Map(),known=new Set();
 const say=label=>status.textContent=label;
 function ui(){button.setAttribute('aria-pressed',String(wanted));button.textContent=wanted?'Parar gravação automática':'Gravar automático';indicator.hidden=!wanted;onActive?.(wanted)}
 function download(name,blob){
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.textContent='Baixar '+name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 }
 function showFiles(){
  files.replaceChildren();const names=[...new Set([...known,...temporary.keys()])].sort().reverse();if(!names.length){const small=document.createElement('small');small.textContent='Os clipes gravados aparecerão aqui.';files.append(small);return}
  for(const name of names.slice(0,30)){const b=document.createElement('button');b.type='button';b.textContent='Baixar '+name.replace('role-auto-','');b.onclick=async()=>{try{const blob=temporary.get(name)||await getClip(name);if(!blob)throw Error('Clipe não encontrado');download(name,blob)}catch(e){say(e.message||'Não foi possível recuperar o vídeo.')}};files.append(b)}
 }
 async function refresh(){try{for(const key of await getKeys())known.add(key);showFiles()}catch{}}
 function release(){if(session){session.stream.getTracks().forEach(t=>t.stop());session=null}ending=false;}
 function stop(reason='Gravação automática encerrada.'){wanted=false;ui();ending=true;if(clip){clip.reason=reason;if(clip.media.state==='recording')clip.media.stop();say('Salvando o último clipe…')}else{release();say(reason)}}
 async function savePart(r){
  if(!r.chunks.length)return;
  const blob=new Blob(r.chunks,{type:r.mime});if(!blob.size)return;
  const name='role-auto-'+r.run+'-parte-'+String(r.part).padStart(2,'0')+(r.mime.includes('mp4')?'.mp4':'.webm');
  try{await putClip(name,blob);known.add(name);showFiles();if(wanted&&!storageFailed)say('Gravando automaticamente · parte '+part+' · clipes salvos neste aparelho');else if(!wanted&&!storageFailed)say('Gravação salva neste aparelho. Baixe em “Clipes gravados”.')}
  catch(e){storageFailed=true;temporary.set(name,blob);showFiles();download(name,blob);if(!wanted)say('Armazenamento cheio ou indisponível. Último clipe disponível para baixar.');else stop('Armazenamento cheio ou indisponível. Baixe os clipes e libere espaço.');}
 }
 function beginPart(){
  if(!session||!wanted)return;
  const mime=['video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(x=>MediaRecorder.isTypeSupported(x));
  const media=new MediaRecorder(session.stream,{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:lowPower?1800000:3000000});
  const r={media,mime:media.mimeType||mime||'video/webm',part:++part,run,owner:session,chunks:[],bytes:0,at:performance.now(),reason:''};
  clip=r;media.ondataavailable=e=>{if(e.data?.size){r.chunks.push(e.data);r.bytes+=e.data.size}};
  media.onerror=()=>{if(clip===r)stop('Falha durante a gravação. Os clipes anteriores permanecem salvos.')};
  media.onstop=()=>{if(clip===r)clip=null;const next=wanted&&!ending&&session===r.owner;if(next){try{beginPart()}catch(e){stop(e.message)}}else if(session===r.owner)release();void savePart(r);if(!next&&!r.chunks.length)say(r.reason||'Gravação encerrada.');};
  media.start(1000);
  say('Gravando automaticamente · parte '+part+(session.stream.getAudioTracks().length?' · com som':' · sem som'));
 }
 function startIfReady(){
  if(!wanted||session||ending)return;
  const src=canvas();if(!src)return;
  try{
   if(!src.captureStream||typeof MediaRecorder==='undefined')throw Error('Este navegador não suporta gravação automática.');
   const stream=src.captureStream(lowPower?15:24);
   for(const t of audioStream?.()?.getAudioTracks()||[])stream.addTrack(t.clone());
   session={stream};started=performance.now();part=0;run=stamp();lastClock=-1;storageFailed=false;beginPart();
  }catch(e){stop(e.message||'Falha ao iniciar a gravação.')}
 }
 function arm(){if(wanted){stop();return}if(ending)return;wanted=true;ui();say('Câmera automática pronta · iniciando ao carregar o 3D');void refresh();}
 function frame(now){if(!wanted)return;startIfReady();if(!clip)return;const sec=Math.max(0,Math.floor((now-started)/1000));if(sec!==lastClock){lastClock=sec;indicator.textContent='● AUTO REC '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+' · P'+part}
  if(clip.media.state==='recording'&&(now-clip.at>=PART_MS||clip.bytes>=MAX_BYTES)){clip.media.stop()}
 }
 button.onclick=arm;ui();showFiles();
 return {frame,stop,refresh,get active(){return wanted},get finishing(){return ending}};
}
