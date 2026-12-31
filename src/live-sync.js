// Persistent rehearsal state with Realtime updates and an HTTP fallback.
export function createLive(client,token,{onState,onChat,onStatus,access}){
 let stopped=false,connected=false,busy=false,pending=null,lastSent=0,pollBusy=false,lastPoll=0;
 async function rpc(op,args){const {data,error}=await client.rpc(args.action==='pit'?'role_pit_state_v2':'role_ride_live_v1',args.action==='pit'?{args:{token,distance:args.offset_m,lateral:args.side}}:{op,args:{...args,token,...(access&&args.action==="free"?{access}:{})}});if(error)throw error;if(!data?.ok)throw Error(data?.error||'Conexão indisponível');return data}
 async function flush(){if(stopped||busy||!pending)return;busy=true;const data=pending;pending=null;try{await rpc('state',data)}catch(e){console.warn('Manobra online',e)}finally{busy=false;lastSent=Date.now()}}
 const sendState=data=>{if(stopped||!token)return;pending=data;if(Date.now()-lastSent>=400)void flush()};
 async function sendChat(message){if(!token)throw Error('Entre para conversar.');const data=await rpc('chat',{message});if(!stopped)onChat(data.row)}
 const channel=client.channel('role-ride-live-v1')
 .on('postgres_changes',{event:'*',schema:'public',table:'role_ride_state_v1'},p=>{if(!stopped&&p.new?.slot!=null)onState(p.new)})
 .on('postgres_changes',{event:'INSERT',schema:'public',table:'role_ride_chat_v1'},p=>{if(!stopped)onChat(p.new)})
 .subscribe(status=>{if(stopped)return;connected=status==='SUBSCRIBED';onStatus(connected?'Ao vivo':'Reconectando…');if(connected)void poll()});
 async function poll(){if(stopped||pollBusy)return;pollBusy=true;lastPoll=Date.now();try{const [states,chat]=await Promise.all([
 client.from('role_ride_state_v1').select('*').order('updated_at',{ascending:false}).limit(1000),
 client.from('role_ride_chat_v1').select('*').order('id',{ascending:false}).limit(50)]);
 if(stopped)return;if(states.error||chat.error)throw Error('Falha de conexão');
 for(const row of states.data||[])onState(row);for(const row of (chat.data||[]).reverse())onChat(row);if(!connected)onStatus('Online · atualização periódica');
 }catch(e){if(!stopped)onStatus('Reconectando…')}finally{pollBusy=false}}
 const timer=setInterval(()=>{if(pending&&Date.now()-lastSent>=400)void flush()},150);
 const fallback=setInterval(()=>{if(!connected||Date.now()-lastPoll>15000)void poll()},2000);
 void poll();
 return {sendState,sendChat,stop(){stopped=true;clearInterval(timer);clearInterval(fallback);client.removeChannel(channel)}};
}
