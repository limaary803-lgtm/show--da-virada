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
const $=id=>document.getElementById(id),KEY=practiceRequested?'role-virada-practice-look':'role-virada-panel-v2-test',TOKEN='role-virada-panel-v2-token',DURATION=40*60*1000;
function storageGet(key){try{return localStorage.getItem(key)}catch{return null}}
function storageSet(key,v){try{localStorage.setItem(key,v)}catch{}}
let client,serverMode='checking',admin=false,active=false,adminSession=false,deadline=0,serverOffset=0,settings=null,officialToken=storageGet(TOKEN),eventStart=null,hooks;
let live=null,chatRows=new Map(),chatOpen=false;
export function publishRide(data){live?.sendState(data)}
function stopLive(){stopDirector();live?.stop();live=null;$('chat-toggle').hidden=true;$('live-chat').hidden=true;chatOpen=false;chatRows.clear();$('chat-log').replaceChildren()}
function addChat(row){if(!row||chatRows.has(row.id))return;chatRows.set(row.id,row);const rows=[...chatRows.values()].sort((a,b)=>Number(a.id)-Number(b.id)).slice(-50);chatRows=new Map(rows.map(r=>[r.id,r]));const root=$('chat-log');root.replaceChildren();for(const r of rows){const line=document.createElement('p'),name=document.createElement('strong');name.textContent=r.handle;line.append(name,document.createTextNode(' '+r.message));root.append(line)}root.scrollTop=root.scrollHeight}
function startLive(asAdmin){stopLive();if(serverMode!=='test'||!client)return;$('chat-toggle').hidden=document.body.classList.contains('obs');$('chat-send').disabled=asAdmin&&!hostToken;$('chat-message').disabled=asAdmin&&!hostToken;live=createLive(client,asAdmin?hostToken:officialToken,{onState:r=>hooks.onRemoteState?.(r),onChat:addChat,onStatus:s=>{$('chat-status').textContent=s}})}
let directorChannel=null,gate=null,gateTimer=null,activityTimer=null,activityCursor=0,activityBusy=false;
async function directorRpc(op,args={}){const {data,error}=await client.rpc('role_ride_director_v1',{op,args:{...args,mode:serverMode,...(privateAccess&&op!=='status'?{access:privateAccess}:{})}});if(error)throw error;if(!data?.ok)throw Error(data?.error||'Controle indisponível');return data}
function acceptGate(row){if(!row||row.mode!==serverMode||gate&&row.revision<gate.revision)return;gate=row;hooks.onGate?.(row);$('director-start').disabled=!!row.started_at;$('director-status').textContent=row.started_at?'Largada liberada':'Pronto para dar a largada';$('director-reset').hidden=serverMode!=='test'||!row.started_at}
async function readGate(){try{const d=await directorRpc('status');serverClock(d.now);acceptGate(d.gate)}catch(e){console.warn('Largada',e);$('director-status').textContent='Reconectando controle da largada…'}}
function stopDirector(){if(directorChannel)client.removeChannel(directorChannel);directorChannel=null;clearInterval(gateTimer);clearInterval(activityTimer);gate=null;activityCursor=0;$('director-controls').hidden=true;$('director-activity').hidden=true}
function startDirector(asAdmin){stopDirector();$('director-controls').hidden=!asAdmin;$('director-start').disabled=true;$('director-status').textContent='Conectando largada…';$('director-activity').hidden=true;directorChannel=client.channel('role-ride-gate-'+serverMode).on('postgres_changes',{event:'UPDATE',schema:'public',table:'role_ride_gate_v1'},p=>acceptGate(p.new)).subscribe();void readGate();gateTimer=setInterval(readGate,5000);if(asAdmin&&serverMode==='test'){activityTimer=setInterval(readActivity,1400);void readActivity()}}
const activityRows=new Map();
async function readActivity(){if(activityBusy||!adminSession||!active)return;activityBusy=true;try{for(let page=0;page<10;page++){const r=await directorRpc('activity',{after:activityCursor});for(const a of r.rows){activityCursor=Math.max(activityCursor,Number(a.id));activityRows.set(a.id,a);hooks.onActivity?.(a)}if(r.rows.length<200)break;}while(activityRows.size>200)activityRows.delete(activityRows.keys().next().value);const root=$('activity-list');root.replaceChildren();for(const a of [...activityRows.values()].reverse()){const b=document.createElement('button');b.type='button';b.textContent=a.handle+' · '+({wheelie:'empinou',rev:'cortou giro',throttle:'acelerou parado',burnout:'queimou pneu',boost:'acelerou',slow:'reduziu',normal:'ritmo normal'}[a.action]||a.action);b.onclick=()=>hooks.onFollow?.(a);root.append(b)}}catch(e){console.warn('Atividade',e)}finally{activityBusy=false}}
function readTest(){try{return JSON.parse(storageGet(KEY)||'null')}catch{return null}}
function writeTest(data){storageSet(KEY,JSON.stringify(data))}
function token(){if(!officialToken){officialToken=crypto.randomUUID();storageSet(TOKEN,officialToken)}return officialToken}
async function testRpc(op,args={}){const {data,error}=await client.rpc('role_virada_rehearsal_v1',{op,args});if(error)throw error;return data}
async function rpc(op,args={}){const {data,error}=await client.rpc('role_virada_panel_v2',{op,args});if(error)throw error;return data}
function serverClock(now){let n=Date.parse(now);if(Number.isFinite(n))serverOffset=n-Date.now()}
const fields=["bike_color","top","top_color","bottom","shoes","helmet_design","passenger_color","passenger_top","passenger_top_color","passenger_bottom","passenger_shoes","passenger_helmet_design","passenger_hair_style","passenger_hair_color","accessory","passenger_accessory"];
function appearance(){return Object.fromEntries(fields.map(k=>[k,$("look-"+k).value]))}
function options(){return {appearance:appearance(),model:$('entry-bike').value,gender:$('entry-gender').value,helmet:$('entry-helmet').value,color:$('entry-color').value,passenger:$('entry-passenger').value,passenger_helmet:$('passenger-helmet').value,bike_trim:($('strip-exhaust').checked?1:0)|($('strip-fairing').checked?2:0)|($('strip-headlamp').checked?4:0)}}
function setOptions(o){if(!o)return;for(let [field,id] of [['model','entry-bike'],['gender','entry-gender'],['helmet','entry-helmet'],['color','entry-color'],['passenger','entry-passenger'],['passenger_helmet','passenger-helmet']])if(o[field])$(id).value=o[field];$('strip-exhaust').checked=!!(o.bike_trim&1);$('strip-fairing').checked=!!(o.bike_trim&2);$('strip-headlamp').checked=!!(o.bike_trim&4);for(let k of fields)if(o.appearance?.[k])$('look-'+k).value=o.appearance[k];toggleOptions();hooks?.onPreview?.(options())}
function toggleOptions(){const delivery=$('entry-bike').value==='delivery';$('entry-passenger').disabled=delivery;if(delivery)$('entry-passenger').value='none';const imported=['moped','touring3d','sport3d','cross3d','scooter3d'].includes($('entry-bike').value);for(const id of ['strip-exhaust','strip-fairing','strip-headlamp']){const el=$(id);el.disabled=imported;if(imported)el.checked=false}$('passenger-options').hidden=$('entry-passenger').value==='none';$('entry-color').disabled=['none','force2'].includes($('entry-helmet').value);$('look-helmet_design').disabled=$('entry-helmet').value==='force2';const bare=$('passenger-helmet').value==='none';$('pilot-accessories').hidden=$('entry-helmet').value!=='none';$('passenger-accessories').hidden=!bare||$('entry-passenger').value==='none';$('passenger-hair-options').hidden=$('entry-passenger').value!=='female'||!bare;$('look-passenger_color').disabled=bare||$('passenger-helmet').value==='force2';$('look-passenger_helmet_design').disabled=bare||$('passenger-helmet').value==='force2'}
function closed(text){
 active=false;stopLive();hooks?.onClose?.();$('arena').hidden=true;$('registration').hidden=false;$('join-form').hidden=true;$('entry-closed').hidden=false;$('entry-closed').querySelector('h2').textContent=text||'Seu tempo de passeio acabou.';
}
function displayForm(message){for(const id of ['entry-bike','entry-helmet','passenger-helmet']){let el=$(id);for(const o of el.options)if(['moped','touring3d','sport3d','cross3d','scooter3d','integral3d','cg125','hayabusa','delivery'].includes(o.value)){o.disabled=serverMode==='official';if(o.disabled&&o.selected)el.selectedIndex=0}}
 $('arena').hidden=true;$('registration').hidden=false;$('join-form').hidden=false;$('entry-closed').hidden=true;
 $('entry-handle-wrap').hidden=false;$('entry-handle').required=true;$('join-status').textContent=message|| (serverMode==='official'?'40 minutos a partir da sua entrada. Uma vaga por arroba.':'Teste livre · informe seu @ para aparecer no comboio. Seu @ e visual serão vistos pelos participantes.');
 $('join-button').disabled=serverMode==='checking';hooks?.onPreview?.(options());
}
async function hostRpc(op,args={}){const {data,error}=await client.rpc(op==='join'?'role_host_join_v2':'role_host_access_v1',op==='join'?{args:{...args,access:privateAccess}}:{op,args:{...args,access:privateAccess}});if(error)throw error;if(!data?.ok)throw Error(data?.error||'Acesso indisponível');return data}
function showOrganizerLogin(message){document.body.classList.remove('obs');document.body.classList.add('organizer-login-mode');$('registration').hidden=false;$('entry-closed').hidden=true;$('join-form').hidden=true;document.querySelector('.registration-card h1').textContent='Painel do organizador';document.querySelector('.registration-card > p').textContent='Use a senha do anfitrião para controlar o START, o drone e gravar.';$('host-login').hidden=false;document.querySelector('.admin-login').hidden=true;$('host-status').textContent=message||'Digite sua senha.'}
function hostForm(){document.body.classList.remove('organizer-login-mode','obs');$('host-login').hidden=true;document.querySelector('.registration-card h1').textContent='Escolha sua moto';document.querySelector('.registration-card > p').textContent='Personalize sua moto e entre como anfitrião.';displayForm('Anfitrião · os controles exclusivos aparecem dentro do rolê.');let saved;try{saved=JSON.parse(storageGet('role-host-look')||'null')}catch{};if(saved)setOptions(saved);else $('entry-bike').value='cf400';$('entry-handle').value='@a_rysousa';$('entry-handle').readOnly=true;hooks.onPreview?.(options())}
function launch(o,end,asAdmin=false){
 settings=o;deadline=end||0;active=true;adminSession=asAdmin;document.body.classList.toggle('organizer-active',asAdmin);$('organizer-access').hidden=true;$('registration').hidden=true;$('arena').hidden=false;$('edit-look').hidden=serverMode==='official'&&!asAdmin;
 $('guest-config-label').textContent=(o.gender==='female'?'Piloto mulher':'Piloto homem')+' · '+(o.passenger==='none'?'sem garupa':'com garupa')+(o.bike_trim?' · depenada':'');
 $('session-timer').textContent=practiceRequested?'Teste local':asAdmin?'Organizador':deadline?'40:00':'Teste livre';hooks.onEnter({...o,event_started_at:serverMode==='test'?(o.epoch||new Date().toISOString()):eventStart,rehearsal:serverMode==='test'||practiceRequested,practice:practiceRequested,clock_offset:serverOffset},asAdmin);tick();
 if(practiceRequested){hooks.onGate?.({mode:'practice',revision:0,started_at:new Date().toISOString()});return}startLive(asAdmin);startDirector(asAdmin);refreshRoster();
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
 const data=await rpc('status',{token:officialToken});serverClock(data.now);serverMode=data.mode;$('status').textContent=serverMode==='test'?'● Teste aberto':'● Evento';eventStart=data.activated_at;privateAuthorized=false;if(privateAccess){try{await directorRpc('authorize');privateAuthorized=true}catch{}}admin=!!data.admin||privateAuthorized;
 $('admin-enter').hidden=!admin;$('admin-activate').hidden=!(data.admin&&serverMode==='test');
 if(admin)$('admin-status').textContent=privateAuthorized?'Acesso direto do organizador.':'Organizador autenticado.';
 return data
}
export async function initPanel(callbacks,models,obs){
 hooks=callbacks;$('host-submit').onclick=async()=>{const button=$('host-submit'),input=$('host-password'),password=input.value;button.disabled=true;try{const r=await hostRpc(hostSetup?'setup':'login',{password});input.value='';privateAccess=r.access;try{sessionStorage.setItem(keyName,privateAccess)}catch{};await status();if(!admin)throw Error('Acesso indisponível');if(obs)launch(options(),0,true);else hostForm()}catch(e){$('host-status').textContent=e.message}finally{button.disabled=false}};$('host-password').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('host-submit').click()}};$('director-start').onclick=async()=>{if(!adminSession)return;const b=$('director-start');b.disabled=true;try{const d=await directorRpc('start');acceptGate(d.gate)}catch(e){$('director-status').textContent=e.message;b.disabled=false}};$('director-reset').onclick=async()=>{if(!adminSession||!confirm('Recolocar o ensaio na largada?'))return;try{const d=await directorRpc('reset');acceptGate(d.gate)}catch(e){$('director-status').textContent=e.message}};$('director-activity-toggle').onclick=()=>{$('director-activity').hidden=!$('director-activity').hidden};$('chat-toggle').onclick=()=>{chatOpen=!chatOpen;$('live-chat').hidden=!chatOpen;$('chat-toggle').setAttribute('aria-expanded',String(chatOpen));if(chatOpen)$('chat-log').scrollTop=$('chat-log').scrollHeight};$('chat-close').onclick=()=>{$('chat-toggle').click()};$('chat-form').onsubmit=async e=>{e.preventDefault();const input=$('chat-message'),button=$('chat-send'),message=input.value.trim();if(!message||!live)return;button.disabled=true;try{await live.sendChat(message);input.value='';$('chat-error').textContent=''}catch(e){$('chat-error').textContent=e.message}finally{button.disabled=false}};for(let [id,name] of Object.entries(models))$('entry-bike').add(new Option(name,id));$('entry-bike').value='titan';
 $('entry-passenger').onchange=()=>{toggleOptions();$('look-passenger_bottom').value=$('entry-passenger').value==='female'?'legging':'jeans'};$('entry-helmet').onchange=toggleOptions;$('passenger-helmet').onchange=toggleOptions;$('entry-bike').onchange=toggleOptions;$('join-form').addEventListener('change',()=>hooks?.onPreview?.(options()));toggleOptions();$('join-button').disabled=true;
 $('edit-look').onclick=()=>{if(serverMode==='official'&&!admin)return;active=false;stopLive();hooks.onClose();displayForm(serverMode==='test'?'Ajuste seu visual e volte quando quiser.':'Ajuste seu visual. O seu contador não reinicia.');setOptions(settings);if(settings?.handle)$('entry-handle').value=settings.handle;if(practiceRequested){$('entry-handle-wrap').hidden=true;$('entry-handle').required=false;$('join-status').textContent='Teste livre · sem cadastro.';}if(adminSession&&privateMode)hostForm()};
 $('join-form').onsubmit=async e=>{
  e.preventDefault();hooks?.onGesture?.();$('join-button').disabled=true;
  try{
   const o=options();if(practiceRequested){writeTest({settings:o});launch({...o,slot:8,handle:'@teste',epoch:new Date().toISOString()},0);return}if(serverMode==='test')await directorRpc('status');if(privateMode&&admin){if(serverMode==='test'){const r=await hostRpc('join',{...o,handle:'@a_rysousa'});hostToken=r.token;serverClock(r.now);storageSet('role-host-look',JSON.stringify(o));launch({...r.entry,epoch:r.epoch},0,true)}else{storageSet('role-host-look',JSON.stringify(o));launch({...o,handle:'@a_rysousa',slot:0},0,true)}return}const raw=$('entry-handle').value.trim().toLowerCase(),handle=raw.startsWith('@')?raw:'@'+raw;if(!/^@[a-z0-9_.]{1,30}$/.test(handle))throw Error('Informe seu arroba do Instagram.');$('entry-handle').value=handle;
   if(serverMode==='test'){
    const r=await testRpc('join',{...o,token:token(),handle});if(!r.ok)throw Error(r.error);serverClock(r.now);writeTest({settings:o,handle});launch({...r.entry,epoch:r.epoch},0)
   }else if(serverMode==='official'){
    const result=await rpc('join',{...o,token:token(),handle});if(!result.ok)throw Error(result.error);serverClock(result.now);launch(result.entry,Date.parse(result.entry.entered_at)+DURATION)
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
   const saved=readTest();if(saved?.settings)setOptions(saved.settings);
   $('entry-handle-wrap').hidden=true;$('entry-handle').required=false;
   document.querySelector('.registration-card h1').textContent='Painel de teste';
   document.querySelector('.registration-card > p').textContent='Escolha uma moto e experimente o percurso sem alterar o evento.';
   return
  }
  try{
   const {createClient}=await import('@supabase/supabase-js');client=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,detectSessionInUrl:true}});
   const s=await status();let saved=readTest();
   if(obs||adminRequested){const h=await hostRpc('status');hostSetup=!!h.setup;
    if(h.configured&&admin&&privateAuthorized){if(obs)launch(options(),0,true);else hostForm();return}
    showOrganizerLogin(hostSetup?'Defina sua senha do anfitrião (mínimo 6 caracteres).':h.configured?'Digite sua senha do anfitrião.':'Use o link de configuração privado para definir sua senha.');
    $('host-submit').textContent=hostSetup?'Definir senha e entrar':'Entrar';$('host-password').autocomplete=hostSetup?'new-password':'current-password';$('host-submit').disabled=!h.configured&&!hostSetup;return
   }
   if(adminRequested){showOrganizerLogin();return}
   if(obs&&!admin){showOrganizerLogin('A saída OBS é exclusiva do organizador.');return}
   if(serverMode==='official'&&s.state==='active'){setOptions(s.entry);launch(s.entry,Date.parse(s.entry.entered_at)+DURATION)}
   else if(serverMode==='official'&&s.state==='expired')closed('Seus 40 minutos terminaram.')
   else if(serverMode==='test'&&saved?.settings){setOptions(saved.settings);if(saved.handle)$('entry-handle').value=saved.handle;displayForm('Personalize sua moto e entre no teste livre.')}
   else displayForm()
  }catch(e){console.warn('Entrada',e);if(adminRequested||obs)showOrganizerLogin('Não foi possível conectar. Recarregue a página.');else displayForm('Não foi possível verificar a entrada. Recarregue a página para tentar novamente.');$('join-button').disabled=true}
 };
 if(adminRequested)showOrganizerLogin('Verificando o acesso…');await boot();
 setInterval(tick,250);
 setInterval(async()=>{if(!client)return;try{const before=serverMode,s=await status();if(adminSession&&!admin){active=false;adminSession=false;stopLive();hooks.onClose();showOrganizerLogin('Acesso direto expirado ou revogado.');return}if(before==='test'&&serverMode==='official'&&!adminSession){if(active){active=false;stopLive();hooks.onClose()}displayForm('O evento oficial começou. Escolha sua vaga.')}if(active&&serverMode==='official'&&deadline&&s.state!=='active')closed('Seu acesso terminou.');}catch(e){console.warn('Relógio',e)}},30000);
 setInterval(refreshRoster,20000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshRoster()});
}
