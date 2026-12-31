import {serverNprLook} from './npr-original.js';
import {compatibleLook} from './v42-compat.js';
// Entry flow for the open rehearsal and the later official one-time admission.
const adminRequested=new URLSearchParams(location.search).has('organizador')||new URLSearchParams(location.search).get('admin')==='1';
const privateMode=adminRequested||new URLSearchParams(location.search).get('obs')==='1';
const practiceRequested=!privateMode&&new URLSearchParams(location.search).get('teste')==='1';
const keyName='role-director-private-access-v1';
let privateAccess='',privateAuthorized=false,hostSetup=false,hostToken=null;
if(privateMode){try{const candidate=new URLSearchParams(location.hash.slice(1)).get('acesso');
 if(candidate!==null){if(/^[A-Za-z0-9_-]{43}$/.test(candidate)){privateAccess=candidate;sessionStorage.setItem(keyName,candidate)}else sessionStorage.removeItem(keyName);history.replaceState(null,'',location.pathname+location.search)}
 else privateAccess=sessionStorage.getItem(keyName)||'';
}catch{}}
import {createLive} from './live-sync.js?v=host2';
import {SUPABASE_URL,SUPABASE_KEY} from './config.js';
import {defaultRiderHandles} from './follower-handles.js';
const leaderHandles=defaultRiderHandles.slice(0,4).map(h=>h.toLowerCase()),assignedSlots=new Map(defaultRiderHandles.map((h,i)=>[h.toLowerCase(),i]));
const leaderModels=['npr10','npr08','npr09','npr07'];
function normalizedHandle(raw){raw=raw.trim().toLowerCase();return raw.startsWith('@')?raw:'@'+raw;}
function updateReservation(){const raw=$('entry-handle').value.trim(),slot=assignedSlots.get(normalizedHandle(raw));$('reservation-note').textContent=!raw?'Digite seu @: a posição será atribuída automaticamente.':slot!==undefined&&slot<4?'Liderança · acesso pelo painel exclusivo.':slot!==undefined?'Sua moto no comboio: '+('ABCDEFGH'[slot%8])+(Math.floor(slot/8)+1)+'.':'Novo participante · você receberá uma vaga livre automaticamente.';}

const $=id=>document.getElementById(id),KEY=practiceRequested?'role-virada-practice-look':'role-virada-panel-v2-test',TOKEN='role-virada-panel-v2-token',DURATION=40*60*1000;
function storageGet(key){try{return localStorage.getItem(key)}catch{return null}}
function storageSet(key,v){try{localStorage.setItem(key,v)}catch{}}
let client,serverMode='checking',admin=false,active=false,adminSession=false,deadline=0,serverOffset=0,settings=null,officialToken=storageGet(TOKEN),eventStart=null,hooks;
let live=null,chatRows=new Map(),chatOpen=false;
export function publishRide(data){live?.sendState(data)}
let movementChannel=null,movementTimer=null,movementOwn=null,movementConnected=false,movementBusy=false,movementPollAt=0,movementPingAt=0,movementRows=new Map(),movementGeneration=0,movementMutation=0;
export async function requestConvoyMove(op){
 if(!active||practiceRequested||!(adminSession?hostToken:officialToken)||!client)throw Error('Entre como participante online.');
 const {data,error}=await client.rpc('role_convoy_movement_v38',{op,args:{token:adminSession?hostToken:officialToken,...(adminSession?{access:privateAccess}:{})}});
 if(error||!data?.ok)throw Error(data?.error||'Movimento indisponível. Tente novamente.');
 movementMutation++;serverClock(data.now);if(data.row){movementOwn=data.row;movementRows.set(data.row.slot,data.row);hooks.onMovement?.([...movementRows.values()],serverOffset);}else if(op==='return'&&movementOwn){movementRows.delete(movementOwn.slot);movementOwn=null;hooks.onMovement?.([...movementRows.values()],serverOffset);}
 return data;
}
async function pollMovements(){
 if(!active||movementBusy||!client)return;movementBusy=true;const gen=movementGeneration,mutation=movementMutation;movementPollAt=Date.now();
 try{const {data,error}=await client.from('role_convoy_movement_v38').select('*').limit(100);if(error)throw error;if(!active||gen!==movementGeneration||mutation!==movementMutation)return;movementRows=new Map((data||[]).map(r=>[r.slot,r]));movementOwn=movementRows.get(settings?.slot)||null;hooks.onMovement?.([...movementRows.values()],serverOffset);
 }catch(e){console.warn('Vagas em movimento',e)}finally{movementBusy=false}
}
function startMovement(){
 if(practiceRequested||!client)return;movementRows.clear();movementOwn=null;movementConnected=false;
 movementChannel=client.channel('role-convoy-movement-v38').on('postgres_changes',{event:'*',schema:'public',table:'role_convoy_movement_v38'},p=>{
  if(!active)return;movementMutation++;if(p.eventType==='DELETE'){movementRows.delete(p.old.slot);if(movementOwn?.slot===p.old.slot)movementOwn=null;}
  else if(p.new?.slot!=null){movementRows.set(p.new.slot,p.new);if(settings?.slot===p.new.slot)movementOwn=p.new;}
  hooks.onMovement?.([...movementRows.values()],serverOffset)
 }).subscribe(status=>{movementConnected=status==='SUBSCRIBED';if(movementConnected)void pollMovements()});
 void pollMovements();
 movementTimer=setInterval(()=>{
  if(!active)return;
  if(Date.now()-movementPollAt>(movementConnected?18000:4500))void pollMovements();
  if(movementOwn&&Date.now()+serverOffset<Date.parse(movementOwn.ends_at)&&Date.now()-movementPingAt>15000){movementPingAt=Date.now();void requestConvoyMove('ping').catch(()=>{});}
 },1000)
}
function stopMovement(){movementGeneration++;clearInterval(movementTimer);if(movementChannel)client.removeChannel(movementChannel);movementChannel=null;movementRows.clear();movementOwn=null;hooks?.onMovement?.([],serverOffset);}
function leaveMovement(){if(!client||practiceRequested||!(adminSession?hostToken:officialToken))return;void client.rpc('role_convoy_movement_v38',{op:'leave',args:{token:adminSession?hostToken:officialToken,...(adminSession?{access:privateAccess}:{})}});}

function stopLive(){stopMovement();stopDirector();live?.stop();live=null;$('chat-toggle').hidden=true;$('live-chat').hidden=true;chatOpen=false;chatRows.clear();$('chat-log').replaceChildren()}
function addChat(row){if(!row||chatRows.has(row.id))return;chatRows.set(row.id,row);const rows=[...chatRows.values()].sort((a,b)=>Number(a.id)-Number(b.id)).slice(-50);chatRows=new Map(rows.map(r=>[r.id,r]));const root=$('chat-log');root.replaceChildren();for(const r of rows){const line=document.createElement('p'),name=document.createElement('strong');name.textContent=r.handle;line.append(name,document.createTextNode(' '+r.message));root.append(line)}root.scrollTop=root.scrollHeight}
function startLive(asAdmin){stopLive();if(serverMode!=='test'||!client)return;$('chat-toggle').hidden=document.body.classList.contains('obs');$('chat-send').disabled=asAdmin&&!hostToken;$('chat-message').disabled=asAdmin&&!hostToken;live=createLive(client,asAdmin?hostToken:officialToken,{access:asAdmin?privateAccess:undefined,onState:r=>hooks.onRemoteState?.(r),onChat:addChat,onStatus:s=>{$('chat-status').textContent=s}})}
let directorChannel=null,gate=null,gateTimer=null,activityTimer=null,activityCursor=0,activityBusy=false;
async function directorRpc(op,args={}){const {data,error}=await client.rpc('role_ride_director_v1',{op,args:{...args,mode:serverMode,...(privateAccess&&op!=='status'?{access:privateAccess}:{})}});if(error)throw error;if(!data?.ok)throw Error(data?.error||'Controle indisponível');return data}
function acceptGate(row){if(!row||row.mode!==serverMode||gate&&row.revision<gate.revision)return;gate=row;hooks.onGate?.(row);$('director-start').disabled=!!row.started_at;$('director-status').textContent=row.started_at?'Largada liberada':'Pronto para dar a largada';$('director-reset').hidden=true}
async function readGate(){try{const d=await directorRpc('status');serverClock(d.now);acceptGate(d.gate)}catch(e){console.warn('Largada',e);$('director-status').textContent='Reconectando controle da largada…'}}
function stopDirector(){if(directorChannel)client.removeChannel(directorChannel);directorChannel=null;clearInterval(gateTimer);clearInterval(activityTimer);gate=null;activityCursor=0;$('director-controls').hidden=true;$('director-activity').hidden=true}
function startDirector(asAdmin){stopDirector();$('director-controls').hidden=!asAdmin;$('director-start').disabled=true;$('director-status').textContent='Conectando largada…';$('director-activity').hidden=true;directorChannel=client.channel('role-ride-gate-'+serverMode).on('postgres_changes',{event:'UPDATE',schema:'public',table:'role_ride_gate_v1'},p=>acceptGate(p.new)).subscribe();void readGate();gateTimer=setInterval(readGate,5000);if(asAdmin&&serverMode==='test'){activityTimer=setInterval(readActivity,3000);void readActivity()}}
const activityRows=new Map();
async function readActivity(){if(activityBusy||!adminSession||!active)return;activityBusy=true;try{for(let page=0;page<10;page++){const r=await directorRpc('activity',{after:activityCursor});for(const a of r.rows){activityCursor=Math.max(activityCursor,Number(a.id));activityRows.set(a.id,a);hooks.onActivity?.(a)}if(r.rows.length<200)break;}while(activityRows.size>200)activityRows.delete(activityRows.keys().next().value);const root=$('activity-list');root.replaceChildren();for(const a of [...activityRows.values()].reverse()){const b=document.createElement('button');b.type='button';b.textContent=a.handle+' · '+({wheelie:'empinou',rev:'cortou giro',throttle:'acelerou parado',burnout:'queimou pneu',boost:'acelerou',slow:'reduziu',normal:'ritmo normal'}[a.action]||a.action);b.onclick=()=>hooks.onFollow?.(a);root.append(b)}}catch(e){console.warn('Atividade',e)}finally{activityBusy=false}}
function readTest(){try{return JSON.parse(storageGet(KEY)||'null')}catch{return null}}
function writeTest(data){storageSet(KEY,JSON.stringify(data))}
const TOKENS=TOKEN+'-by-handle';
function tokenMap(){try{return JSON.parse(storageGet(TOKENS)||'{}')||{}}catch{return {}}}
async function tokenForHandle(handle){
 const tokens=tokenMap();if(tokens[handle])return tokens[handle];
 const old=readTest(),legacy=storageGet(TOKEN);
 if(legacy&&normalizedHandle(old?.handle||old?.settings?.handle||'')===handle)return legacy;
 return crypto.randomUUID();
}
function rememberToken(handle,t){const all=tokenMap();all[handle]=t;storageSet(TOKENS,JSON.stringify(all));officialToken=t;storageSet(TOKEN,t);}
function verifyHandle(entry,handle){if(!entry||normalizedHandle(entry.handle||'')!==handle)throw Error('A entrada não corresponde ao @ informado. Verifique seu arroba e tente novamente.');}
async function testRpc(op,args={}){const {data,error}=await client.rpc('role_virada_rehearsal_v1',{op,args});if(error)throw error;return data}
async function rpc(op,args={}){const {data,error}=await client.rpc('role_virada_panel_v2',{op,args});if(error)throw error;return data}
function serverClock(now){let n=Date.parse(now);if(Number.isFinite(n)){const sample=n-Date.now();serverOffset=serverOffset===0?sample:serverOffset+Math.max(-500,Math.min(500,(sample-serverOffset)*.18))}}
const fields=["bike_color","top","top_color","bottom","shoes","helmet_design","passenger_color","passenger_top","passenger_top_color","passenger_bottom","passenger_shoes","passenger_helmet_design","passenger_hair_style","passenger_hair_color","accessory","passenger_accessory"];
function appearance(){return Object.fromEntries(fields.map(k=>[k,$("look-"+k).value]))}
function shirtControls(prefix,field,gender){
 const top=$(prefix+field),color=$(prefix+field+'_color'),label=document.querySelector('label[for="'+prefix+field+'_color"]'),bare=[...top.options].find(o=>o.value==='shirtless');
 if(bare)bare.textContent=gender==='female'?'Top esportivo':'Sem camisa';
 const fixed=top.value.startsWith('team_')||(top.value==='shirtless'&&gender!=='female');color.disabled=fixed;color.hidden=fixed;if(label)label.hidden=fixed;
}
function toggleShirtOptions(){shirtControls('look-','top',$('entry-gender').value);shirtControls('look-','passenger_top',$('entry-passenger').value);}
function updateClothesControls(){if(!settings)return;shirtControls('change-','top',settings.gender);shirtControls('change-','passenger_top',settings.passenger);}
function options(){return {slot:(Number($('spawn-row').value)-1)*8+Number($('spawn-lane').value),appearance:appearance(),model:$('entry-bike').value,gender:$('entry-gender').value,helmet:$('entry-helmet').value,color:$('entry-color').value,passenger:$('entry-passenger').value,passenger_helmet:$('passenger-helmet').value,bike_trim:($('strip-exhaust').checked?1:0)|($('strip-fairing').checked?2:0)|($('strip-headlamp').checked?4:0)}}
function setOptions(o){if(!o)return;o=compatibleLook(o);if(Number.isInteger(o.slot)&&o.slot>=4){$('spawn-row').value=Math.floor(o.slot/8)+1;$('spawn-lane').value=o.slot%8;}for(let [field,id] of [['model','entry-bike'],['gender','entry-gender'],['helmet','entry-helmet'],['color','entry-color'],['passenger','entry-passenger'],['passenger_helmet','passenger-helmet']])if(o[field]){const el=$(id);if(field==='model'&&![...el.options].some(x=>x.value===o[field]))el.add(new Option('Moto reservada anteriormente',o[field]));el.value=o[field];}$('strip-exhaust').checked=!!(o.bike_trim&1);$('strip-fairing').checked=!!(o.bike_trim&2);$('strip-headlamp').checked=!!(o.bike_trim&4);for(let k of fields)if(o.appearance?.[k])$('look-'+k).value=o.appearance[k];toggleOptions();hooks?.onPreview?.(options())}
function toggleOptions(){const delivery=['delivery','atv','z50'].includes($('entry-bike').value);$('entry-passenger').disabled=delivery;if(delivery)$('entry-passenger').value='none';const imported=["moped", "touring3d", "sport3d", "cross3d", "scooter3d", "titan", "xre", "s1000", "crossnew", "diavel", "lander", "mt25", "yamaharetro", "bonneville", "z1000", "africa", "tenere250", "zh2", "yamahanaked","atv","repsol93","ml125","titan150","titanclassic","panigale","z50","componente31","untitled","hayabusa"].includes($('entry-bike').value);for(const id of ['strip-exhaust','strip-fairing','strip-headlamp']){const el=$(id);el.disabled=imported;if(imported)el.checked=false}$('passenger-options').hidden=$('entry-passenger').value==='none';$('entry-color').disabled=['none','force2'].includes($('entry-helmet').value);$('look-helmet_design').disabled=$('entry-helmet').value==='force2';const bare=$('passenger-helmet').value==='none';$('pilot-accessories').hidden=$('entry-helmet').value!=='none';$('passenger-accessories').hidden=!bare||$('entry-passenger').value==='none';$('passenger-hair-options').hidden=$('entry-passenger').value!=='female'||!bare;$('look-passenger_color').disabled=bare||$('passenger-helmet').value==='force2';$('look-passenger_helmet_design').disabled=bare||$('passenger-helmet').value==='force2';toggleShirtOptions()}
function closed(text){
 $('resume-ride').hidden=true;$('edit-clothing').hidden=true;$('clothes-editor').hidden=true;$('reset-practice').hidden=!practiceRequested;active=false;stopLive();hooks?.onClose?.();$('arena').hidden=true;$('registration').hidden=false;$('join-form').hidden=true;$('entry-closed').hidden=false;$('entry-closed').querySelector('h2').textContent=text||'Seu tempo de passeio acabou.';
}
async function updateSlots(){const row=Number($('spawn-row').value);if(!Number.isInteger(row)||row<1||row>1275)return;let taken=[];if(!practiceRequested&&client&&['test','official'].includes(serverMode)){try{let r=await (serverMode==='test'?testRpc:rpc)('availability',{row});if(row!==Number($('spawn-row').value))return;taken=r.taken||[]}catch{}}for(const o of $('spawn-lane').options){const id=(row-1)*8+Number(o.value),reserved=id<4;const occupied=taken.includes(id);o.disabled=reserved||occupied;o.textContent='ABCDEFGH'[Number(o.value)]+(reserved?' · líder':occupied?' · ocupada':' · livre')}if($('spawn-lane').selectedOptions[0]?.disabled){const free=[...$('spawn-lane').options].find(o=>!o.disabled);if(free)$('spawn-lane').value=free.value;} }
function displayForm(message){
 if(practiceRequested)updateSlots(); $('arena').hidden=true;$('registration').hidden=false;$('join-form').hidden=false;$('entry-closed').hidden=true;
 $('entry-handle-wrap').hidden=false;$('entry-handle').required=true;$('join-status').textContent=message||'Informe seu @. Sua posição é atribuída automaticamente; novos participantes são bem-vindos.';
 $('join-button').disabled=serverMode==='checking';hooks?.onPreview?.(options());
}
async function hostRpc(op,args={}){const {data,error}=await client.rpc(op==='join'?'role_host_join_v2':'role_host_access_v1',op==='join'?{args:{...args,access:privateAccess}}:{op,args:{...args,access:privateAccess}});if(error)throw error;if(!data?.ok)throw Error(data?.error||'Acesso indisponível');return data}
function showOrganizerLogin(message){document.body.classList.remove('obs');document.body.classList.add('organizer-login-mode');$('registration').hidden=false;$('entry-closed').hidden=true;$('join-form').hidden=true;document.querySelector('.registration-card h1').textContent='Painel do organizador';document.querySelector('.registration-card > p').textContent='Acesso reservado a Ary, Júnior, Vinícius e Thiago. Entre com a senha do anfitrião.';$('host-login').hidden=false;document.querySelector('.admin-login').hidden=true;$('host-status').textContent=message||'Digite sua senha.'}
function hostForm(){for(const [id,label] of [['cf400','CFMoto 400 · liderança'],['cbr650','Honda CBR 650 · liderança'],['cross3d','Motocross · liderança']])if(![...$('entry-bike').options].some(o=>o.value===id))$('entry-bike').add(new Option(label,id));
 document.body.classList.remove('organizer-login-mode','obs');$('host-login').hidden=true;document.querySelector('.registration-card h1').textContent='Painel dos quatro líderes';document.querySelector('.registration-card > p').textContent='Selecione sua identidade e entre na sua posição à frente do comboio.';displayForm('Liderança · START, câmeras e gravação ficam disponíveis dentro do rolê.');
 $('host-leader-wrap').hidden=false;$('entry-handle-wrap').hidden=true;$('entry-handle').required=false;$('entry-handle').readOnly=true;
 const select=$('host-leader');const remembered=storageGet('role-convoy-leader');if(leaderHandles.includes(remembered))select.value=remembered;
 select.onchange=()=>{const handle=select.value;storageSet('role-convoy-leader',handle);$('entry-handle').value=handle;let saved;try{saved=JSON.parse(storageGet('role-host-look-'+handle)||'null')}catch{};if(saved)setOptions(saved);else{$('entry-bike').value=leaderModels[leaderHandles.indexOf(handle)];$('look-bike_color').value=leaderHandles.indexOf(handle)<2?'286cdf':'default';}hooks.onPreview?.(options());};
 select.onchange();
}
function launch(o,end,asAdmin=false){
 settings=o;$('clothes-editor').hidden=true;$('edit-clothing').hidden=true;deadline=end||0;active=true;adminSession=asAdmin;document.body.classList.toggle('organizer-active',asAdmin);$('organizer-access').hidden=true;$('registration').hidden=true;$('arena').hidden=false;$('edit-look').hidden=false;$('edit-look').textContent='×';
 $('guest-config-label').textContent=(o.gender==='female'?'Piloto mulher':'Piloto homem')+' · '+(o.passenger==='none'?'sem garupa':'com garupa')+(o.bike_trim?' · depenada':'');
 $('session-timer').textContent=practiceRequested?'Teste local':asAdmin?'Líder · '+(o.handle||''):'Vaga reservada';hooks.onEnter({...o,event_started_at:serverMode==='test'?(o.epoch||new Date().toISOString()):eventStart,rehearsal:serverMode==='test'||practiceRequested,practice:practiceRequested,clock_offset:serverOffset},asAdmin);tick();
 if(practiceRequested){hooks.onGate?.({mode:'practice',revision:0,started_at:new Date().toISOString()});return}startLive(asAdmin);startDirector(asAdmin);startMovement();refreshRoster();
}
function tick(){
 if(!deadline)return;
 let seconds=Math.max(0,Math.ceil((deadline-(Date.now()+serverOffset))/1000));
 $('session-timer').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
 if(seconds<=0&&active){closed('Seus 40 minutos terminaram.');$('admin-enter').hidden=!admin}
}
let rosterBusy=false;
async function refreshRoster(){
 if(!active||rosterBusy||!client)return;rosterBusy=true;
 try{if(adminSession&&hostToken&&serverMode==='test')await testRpc('roster',{token:hostToken,after:-1});let after=-1,rows=[];const fn=adminSession&&privateAuthorized?directorRpc:serverMode==='test'?testRpc:rpc;for(let page=0;page<11;page++){let r=await fn('roster',{token:officialToken,after});if(!r.ok){if(serverMode==='official'&&!admin)closed('Seu acesso terminou.');return}rows.push(...r.rows);if(r.rows.length<1000)break;after=r.rows.at(-1).slot;}if(active)hooks.onRoster(rows,serverMode==='test')}catch(e){console.warn('Comboio',e);if(active&&serverMode==='test')hooks.onRosterError?.()}finally{rosterBusy=false}
}
async function status(){
 const data=await rpc('status',{token:officialToken});serverClock(data.now);serverMode='test';$('status').textContent='● Rolê da Virada';eventStart=data.activated_at;privateAuthorized=false;if(privateAccess){try{await directorRpc('authorize');privateAuthorized=true}catch{}}admin=!!data.admin||privateAuthorized;
 $('admin-enter').hidden=true;$('admin-activate').hidden=true;
 if(admin)$('admin-status').textContent=privateAuthorized?'Acesso direto do organizador.':'Organizador autenticado.';
 return data
}
export async function initPanel(callbacks,models,obs){
 for(const id of ['entry-helmet','passenger-helmet']){$(id).add(new Option('MX · capacete importado','mxhelmet'));$(id).add(new Option('UVEX · capacete enviado','uvex'));}

 hooks=callbacks;$('manual-position').hidden=!practiceRequested;$('entry-handle').addEventListener('input',updateReservation);updateReservation();$('spawn-row').addEventListener('change',updateSlots);$('host-submit').onclick=async()=>{const button=$('host-submit'),input=$('host-password'),password=input.value;button.disabled=true;try{const r=await hostRpc(hostSetup?'setup':'login',{password});input.value='';privateAccess=r.access;try{sessionStorage.setItem(keyName,privateAccess)}catch{};await status();if(!admin)throw Error('Acesso indisponível');hostForm()}catch(e){$('host-status').textContent=e.message}finally{button.disabled=false}};$('host-password').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('host-submit').click()}};$('director-start').onclick=async()=>{if(!adminSession)return;const b=$('director-start');b.disabled=true;try{const d=await directorRpc('start');acceptGate(d.gate)}catch(e){$('director-status').textContent=e.message;b.disabled=false}};$('director-reset').onclick=async()=>{if(!adminSession||!confirm('Recolocar o ensaio na largada?'))return;try{const d=await directorRpc('reset');acceptGate(d.gate)}catch(e){$('director-status').textContent=e.message}};$('director-activity-toggle').onclick=()=>{$('director-activity').hidden=!$('director-activity').hidden};$('chat-toggle').onclick=()=>{chatOpen=!chatOpen;$('live-chat').hidden=!chatOpen;$('chat-toggle').setAttribute('aria-expanded',String(chatOpen));if(chatOpen)$('chat-log').scrollTop=$('chat-log').scrollHeight};$('chat-close').onclick=()=>{$('chat-toggle').click()};$('chat-form').onsubmit=async e=>{e.preventDefault();const input=$('chat-message'),button=$('chat-send'),message=input.value.trim();if(!message||!live)return;button.disabled=true;try{await live.sendChat(message);input.value='';$('chat-error').textContent=''}catch(e){$('chat-error').textContent=e.message}finally{button.disabled=false}};const selectedBike=$('entry-bike').value;$('entry-bike').options.length=0;for(let [id,name] of Object.entries(models))$('entry-bike').add(new Option(name,id));$('entry-bike').value=Object.prototype.hasOwnProperty.call(models,selectedBike)?selectedBike:'npr00';
 $('entry-passenger').onchange=()=>{toggleOptions();$('look-passenger_bottom').value=$('entry-passenger').value==='female'?'legging':'jeans'};$('entry-helmet').onchange=toggleOptions;$('passenger-helmet').onchange=toggleOptions;$('entry-bike').onchange=toggleOptions;$('entry-gender').onchange=toggleShirtOptions;$('look-top').onchange=toggleShirtOptions;$('look-passenger_top').onchange=toggleShirtOptions;$('join-form').addEventListener('change',()=>hooks?.onPreview?.(options()));toggleOptions();$('join-button').disabled=true;
 const switchHandle=document.createElement('button');switchHandle.type='button';switchHandle.textContent='Entrar com outro @';switchHandle.hidden=true;$('resume-ride').after(switchHandle);switchHandle.onclick=()=>{switchHandle.hidden=true;settings=null;$('entry-handle').value='';updateReservation();displayForm();};
 $('edit-look').onclick=()=>{switchHandle.hidden=practiceRequested||adminSession;leaveMovement();active=false;stopLive();hooks.onClose();$('arena').hidden=true;$('registration').hidden=false;$('join-form').hidden=true;$('entry-closed').hidden=false;$('entry-closed').querySelector('h2').textContent='Você saiu do rolê';$('resume-ride').hidden=false;$('edit-clothing').hidden=!settings;$('clothes-editor').hidden=true;$('reset-practice').hidden=!practiceRequested;};
 $('edit-clothing').onclick=()=>{if(!settings)return;for(const k of ['top','top_color','passenger_top','passenger_top_color'])$('change-'+k).value=settings.appearance?.[k]||((k.endsWith('_color'))?'default':'jacket');$('change-passenger-wrap').hidden=!settings.passenger||settings.passenger==='none';$('clothes-editor').hidden=false;$('clothes-status').textContent='';updateClothesControls();};
 $('change-top').onchange=updateClothesControls;$('change-passenger_top').onchange=updateClothesControls;
 $('cancel-clothes').onclick=()=>{$('clothes-editor').hidden=true;};
 $('save-clothes').onclick=async()=>{if(!settings)return;const button=$('save-clothes');button.disabled=true;try{const look=Object.fromEntries(['top','top_color','passenger_top','passenger_top_color'].map(k=>[k,$('change-'+k).value]));const old=settings;
 if(practiceRequested){const entry={...old,appearance:{...old.appearance,...look}};writeTest({settings:entry,end:deadline});setOptions(entry);launch(entry,deadline,false);return;}
 const r=await testRpc('update_clothes',{token:adminSession?hostToken:officialToken,appearance:look,...(adminSession?{access:privateAccess}:{})});if(!r.ok)throw Error(r.error||'Não foi possível salvar a roupa.');serverClock(r.now);const entry={...r.entry,epoch:r.epoch||old.epoch};if(adminSession)storageSet('role-host-look-'+old.handle.toLowerCase(),JSON.stringify(entry));else writeTest({settings:entry,handle:entry.handle});setOptions(entry);launch(entry,0,adminSession);
 }catch(e){$('clothes-status').textContent=e.message||'Não foi possível salvar.'}finally{button.disabled=false}};
 $('resume-ride').onclick=()=>{hooks?.onGesture?.();if(deadline&&Date.now()+serverOffset>=deadline){$('resume-ride').hidden=true;closed('Seu tempo terminou.');return}if(settings)launch(settings,deadline,adminSession);};
 $('reset-practice').onclick=()=>{if(!practiceRequested)return;writeTest({});deadline=0;$('edit-clothing').hidden=true;$('clothes-editor').hidden=true;$('resume-ride').hidden=true;$('reset-practice').hidden=true;displayForm('Novo teste local · escolha outra moto.');$('entry-handle-wrap').hidden=true;$('entry-handle').required=false;};

 $('join-form').onsubmit=async e=>{
  e.preventDefault();hooks?.onGesture?.();$('join-button').disabled=true;
  try{
   const o=options();if(practiceRequested){if(o.slot<4||o.slot>=10200||!Number.isInteger(o.slot))throw Error('Escolha uma posição válida; A1–D1 são dos líderes.');const end=Date.now()+DURATION,entry={...o,handle:'@teste',epoch:new Date().toISOString()};writeTest({settings:entry,end});launch(entry,end);return}if(serverMode==='test')await directorRpc('status');if(privateMode&&admin){const handle=$('host-leader').value;if(!leaderHandles.includes(handle))throw Error('Escolha seu @ de líder.');const r=await hostRpc('join',{...serverNprLook(o),slot:undefined,handle});hostToken=r.token;serverClock(r.now);storageSet('role-host-look-'+handle,JSON.stringify(o));launch({...r.entry,epoch:r.epoch},0,true);return}const raw=$('entry-handle').value.trim().toLowerCase(),handle=raw.startsWith('@')?raw:'@'+raw;if(!/^@[a-z0-9_.]{1,30}$/.test(handle))throw Error('Informe seu arroba do Instagram.');$('entry-handle').value=handle;
   if(serverMode==='test'){
    const t=await tokenForHandle(handle),r=await testRpc('join',{...serverNprLook(o),token:t,handle});if(!r.ok)throw Error(r.error);verifyHandle(r.entry,handle);rememberToken(handle,t);serverClock(r.now);writeTest({settings:r.entry,handle});launch({...r.entry,epoch:r.epoch},0)
   }else if(serverMode==='official'){
    const t=await tokenForHandle(handle),result=await rpc('join',{...serverNprLook(o),token:t,handle});if(!result.ok)throw Error(result.error);verifyHandle(result.entry,handle);rememberToken(handle,t);serverClock(result.now);launch(result.entry,Date.parse(result.entry.entered_at)+DURATION)
   }else throw Error('Aguarde a conexão.');
  }catch(e){$('join-status').textContent=e.message||'Não foi possível entrar. Tente novamente.'}finally{$('join-button').disabled=false}
 };
 $('admin-send').onclick=async()=>{try{
   if(!client)throw Error('Aguarde a conexão.');const email=$('admin-email').value.trim();if(!email)throw Error('Digite seu e-mail.');$('admin-send').disabled=true;
   const {error}=await client.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:location.href.split('#')[0]}});if(error)throw error;$('admin-status').textContent='Confira o e-mail e abra o link de acesso.'
 }catch(e){$('admin-status').textContent=e.message||'Não foi possível enviar.'}finally{$('admin-send').disabled=false}};
 $('admin-password-login').onclick=async()=>{try{if(!client)throw Error('Aguarde a conexão.');const {error}=await client.auth.signInWithPassword({email:$('admin-email').value.trim(),password:$('admin-password').value});$('admin-password').value='';if(error)throw error;await status();if(!admin)throw Error('Conta sem acesso administrativo.');$('admin-status').textContent='Organizador autenticado.';if(adminRequested)hostForm()}catch(e){$('admin-status').textContent=e.message}};
 $('admin-enter').onclick=async()=>{try{await status();if(!admin)throw Error('Acesso de administrador necessário.');launch(settings||options(),0,true)}catch(e){$('admin-status').textContent=e.message}};
 $('admin-activate').onclick=async()=>{if(!confirm('Liberar o evento oficial para os participantes? Cada um terá 40 minutos desde a entrada.'))return;try{const r=await rpc('activate');if(!r.ok)throw Error(r.error);await status();$('admin-status').textContent='Evento oficial liberado.'}catch(e){$('admin-status').textContent=e.message}};
 const boot=async()=>{
  if(practiceRequested){
   serverMode='practice';$('status').textContent='● Teste local';displayForm('Teste livre · sem cadastro, independente dos visitantes e da largada oficial.');
   const saved=readTest();if(saved?.settings)setOptions(saved.settings);if(saved?.end>Date.now()){settings=saved.settings;deadline=saved.end;$('join-form').hidden=true;$('entry-closed').hidden=false;$('entry-closed').querySelector('h2').textContent='Seu teste está salvo';$('resume-ride').hidden=false;$('edit-clothing').hidden=false;$('reset-practice').hidden=false;}
   $('entry-handle-wrap').hidden=true;$('entry-handle').required=false;
   document.querySelector('.registration-card h1').textContent='Painel de teste';
   document.querySelector('.registration-card > p').textContent='Escolha uma moto e experimente o percurso sem alterar o evento.';
   return
  }
  try{
   const {createClient}=await import('@supabase/supabase-js');client=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,detectSessionInUrl:true}});
   const s=await status();let saved=readTest();
   if(obs||adminRequested){const h=await hostRpc('status');hostSetup=!!h.setup;
    if(h.configured&&admin&&privateAuthorized){hostForm();return}
    showOrganizerLogin(hostSetup?'Defina sua senha do anfitrião (mínimo 6 caracteres).':h.configured?'Digite sua senha do anfitrião.':'Use o link de configuração privado para definir sua senha.');
    $('host-submit').textContent=hostSetup?'Definir senha e entrar':'Entrar';$('host-password').autocomplete=hostSetup?'new-password':'current-password';$('host-submit').disabled=!h.configured&&!hostSetup;return
   }
   if(adminRequested){showOrganizerLogin();return}
   if(obs&&!admin){showOrganizerLogin('A saída OBS é exclusiva do organizador.');return}
   if(saved?.settings)setOptions(saved.settings);
   if(saved?.handle||saved?.settings?.handle)$('entry-handle').value=saved.handle||saved.settings.handle;
   updateReservation();displayForm('Confirme seu @ ou digite outro para entrar na sua própria moto.');
  }catch(e){console.warn('Entrada',e);if(adminRequested||obs)showOrganizerLogin('Não foi possível conectar. Recarregue a página.');else displayForm('Não foi possível verificar a entrada. Recarregue a página para tentar novamente.');$('join-button').disabled=true}
 };
 if(adminRequested||obs)showOrganizerLogin('Verificando o acesso…');await boot();
 setInterval(tick,250);
 setInterval(async()=>{if(!client)return;try{const before=serverMode,s=await status();if(adminSession&&!admin){active=false;adminSession=false;stopLive();hooks.onClose();showOrganizerLogin('Acesso direto expirado ou revogado.');return}if(before==='test'&&serverMode==='official'&&!adminSession){if(active){active=false;stopLive();hooks.onClose()}displayForm('O evento oficial começou. Escolha sua vaga.')}if(active&&serverMode==='official'&&deadline&&s.state!=='active')closed('Seu acesso terminou.');}catch(e){console.warn('Relógio',e)}},30000);
 setInterval(refreshRoster,8000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshRoster()});
}
