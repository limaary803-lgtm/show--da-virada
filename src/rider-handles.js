import {defaultRiderHandles} from './follower-handles.js';
const valid=/^@[a-z0-9_.]{1,30}$/i;
const key=s=>s.toLowerCase();
const BASE=defaultRiderHandles;
// Real registered riders override decorative labels, without duplicating a handle
// or changing anyone's assigned bike, original roster, or online status.
export function assignRiderHandles(roster=new Map(), own=null, guestSlot=-1){
  const result=Array(BASE.length).fill(null),used=new Set();
  function put(i,handle){
    if(!Number.isInteger(i)||i<0||i>=result.length||result[i]||!valid.test(handle||'')||used.has(key(handle)))return false;
    result[i]=handle;used.add(key(handle));return true;
  }
  for(let i=0;i<4;i++)put(i,BASE[i]);
  if(own)put(guestSlot,own.handle);
  for(const [i,row] of [...roster.entries()].sort((a,b)=>a[0]-b[0]))put(i,row?.handle);
  for(let i=4;i<BASE.length;i++)put(i,BASE[i]);
  let cursor=4;
  for(let i=4;i<BASE.length;i++)if(!result[i]){
    while(cursor<BASE.length&&used.has(key(BASE[cursor])))cursor++;
    if(cursor<BASE.length)put(i,BASE[cursor++]);
  }
  return result;
}
