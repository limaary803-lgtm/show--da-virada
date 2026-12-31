// Continuous motion in the same road coordinates as every rendered LOD.
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function segmentClear(a,b,blocked){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(a.behind-b.behind),Math.abs(a.side-b.side))/.095));
 for(let i=1;i<=n;i++)if(blocked(a.behind+(b.behind-a.behind)*i/n,a.side+(b.side-a.side)*i/n))return false;
 return true;
}
// The search finds real gaps, never relocates a rider through another bike.
export function findPassage(start,goal,blocked,min=-1.25,max=1e9){
 const db=.35,dx=.24,lo=Math.max(min,start.behind-12,goal.behind-12),hi=Math.min(max,Math.max(start.behind,goal.behind)+12);
 const nx=49,nb=Math.ceil((hi-lo)/db)+1,gridB=j=>Math.min(hi,lo+j*db),gridX=j=>-5.72+j*11.44/(nx-1);
 const inRange=(b,x)=>b>=0&&b<nb&&x>=0&&x<nx,at=(b,x)=>({behind:gridB(b),side:gridX(x)});
 const startB=Math.round((start.behind-lo)/db),startX=Math.round((start.side+5.72)/11.44*(nx-1));
 const queue=[],parents=new Int32Array(nb*nx);parents.fill(-2);
 for(let b=startB-2;b<=startB+2;b++)for(let x=startX-2;x<=startX+2;x++)if(inRange(b,x)){let p=at(b,x),id=b*nx+x;if(segmentClear(start,p,blocked)){parents[id]=-1;queue.push(id)}}
 for(let k=0;k<queue.length;k++){
  const id=queue[k],b=Math.floor(id/nx),x=id%nx,p=at(b,x);
  if(Math.abs(p.behind-goal.behind)<.55&&Math.abs(p.side-goal.side)<.5&&segmentClear(p,goal,blocked)){
   const path=[goal];for(let i=id;i>=0;i=parents[i])path.push(at(Math.floor(i/nx),i%nx));path.reverse();
   // Remove unnecessary little turns when a straight segment is clear.
   const result=[];let from=start;for(let i=0;i<path.length;){let j=Math.min(path.length-1,i+14);while(j>i&&!segmentClear(from,path[j],blocked))j--;result.push(path[j]);from=path[j];i=j+1}return result;
  }
  for(const [u,v] of [[0,-1],[0,1],[1,0],[-1,0],[1,-1],[-1,-1],[1,1],[-1,1]]){let q=b+u,w=x+v;if(!inRange(q,w))continue;const key=q*nx+w;if(parents[key]!==-2)continue;let p2=at(q,w);if(!segmentClear(p,p2,blocked))continue;parents[key]=id;queue.push(key)}
 }
 return [];
}
export function advancePose(p,goal,dt,blocked,speed=4){
 const db=goal.behind-p.behind,dx=goal.side-p.side,l=Math.hypot(db,dx);if(l<.0001)return true;
 let f=Math.min(1,dt*speed/l),q={behind:p.behind+db*f,side:p.side+dx*f};
 if(!segmentClear(p,q,blocked))return false;p.behind=q.behind;p.side=q.side;return f===1;
}
// Local flood search for the closest natural opening along the left shoulder.
// Only used by Reduce/Return; manual riding never invokes automatic steering.
export function findEdge(start,blocked,min=-1.25,max=1e9){
 const db=.38,nx=49,dx=11.44/(nx-1),lo=Math.max(min,start.behind-19),hi=Math.min(max,start.behind+19);
 const nb=Math.ceil((hi-lo)/db)+1,at=(b,x)=>({behind:Math.min(hi,lo+b*db),side:-5.72+x*dx});
 const range=(b,x)=>b>=0&&b<nb&&x>=0&&x<nx,queue=[],parent=new Int32Array(nb*nx);parent.fill(-2);
 const sb=Math.round((start.behind-lo)/db),sx=Math.round((start.side+5.72)/dx);
 for(let b=sb-2;b<=sb+2;b++)for(let x=sx-2;x<=sx+2;x++)if(range(b,x)){let p=at(b,x),id=b*nx+x;if(segmentClear(start,p,blocked)){parent[id]=-1;queue.push(id)}}
 for(let k=0;k<queue.length;k++){const id=queue[k],b=Math.floor(id/nx),x=id%nx,p=at(b,x);
  if(x===0){const path=[];for(let i=id;i>=0;i=parent[i])path.push(at(Math.floor(i/nx),i%nx));path.reverse();const out=[];let from=start;for(let i=0;i<path.length;){let j=Math.min(path.length-1,i+12);while(j>i&&!segmentClear(from,path[j],blocked))j--;out.push(path[j]);from=path[j];i=j+1;}return out}
  for(let [u,v] of [[0,-1],[-1,-1],[1,-1],[-1,0],[1,0],[0,1],[-1,1],[1,1]]){const q=b+u,w=x+v;if(!range(q,w))continue;let key=q*nx+w;if(parent[key]!==-2)continue;let p2=at(q,w);if(!segmentClear(p,p2,blocked))continue;parent[key]=id;queue.push(key)}
 }
 return [];
}
