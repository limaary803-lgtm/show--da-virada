"""Extract authentic opaque motorcycle geometry from Ary's supplied game archive.
Source has a baked pilot plus machine; ordered triangle spans audited for each rig.
Axes converted to Three.js; dimensions normalized to the existing multiplayer units.
"""
import zipfile, gzip, struct, json, numpy as np, base64, pathlib
src=pathlib.Path('/workspace/scratch/96bea2a4d877/upload/role-virtual-brasil-v2-projeto jogo.zip')
with zipfile.ZipFile(src) as z: d=gzip.decompress(z.read('assets.gz'))
a,b,c=struct.unpack_from('<III',d); meta=json.loads(d[12:12+a]);blob=memoryview(d)[12+a:12+a+b]
palette=np.asarray(meta['colors'],dtype=np.float32)
starts=[16865,16284,17465,16312,17465,17717,16382,18181,16376,16141,8750]
hands=[14585,14004,15185,14032,15185,15437,14102,15901,14096,13861,10162]
bags=[26288,25003,26204,23899,25432,24188,22917,25313,26468,24237,23754]
fallback=['titan','titan150','lander','hayabusa','xre','tenere250','mt25','crossnew','cbr650','africa','cf400']
names=[f'Moto original NPR {i+1:02d}' for i in range(11)];names[8]='Moto do Júnior · NPR original';names[10]='CFMOTO 450MT · NPR original'
def get(p):
 m=meta['meshes'][p['mesh']]
 return np.frombuffer(blob[m['offset']:m['offset']+m['bytes']],dtype='<f4').reshape(-1,9).copy()
info={}
for i in range(11):
 id=f'npr{i:02d}';ps=meta['models'][str(i)]
 part=next(p for p in ps if p['kind']=='body' and not meta['meshes'][p['mesh']]['transparent'])
 orig=get(part)
 # Exact material-run boundaries: remove baked rider, hand clusters and original helmet.
 segs=[(starts[i],bags[i])] if i!=10 else [(8750,10122),(12442,17490),(23308,bags[i])]
 body=np.concatenate([orig[x*3:y*3] for x,y in segs])
 # Keep the source alforges out: the event uses a clear passenger saddle and varied bike trims.
 # Source tyres remain complete and independent so all wheel animations continue.
 wp=[next(p for p in ps if p['kind']==k) for k in ['rear','front']]
 wheelraw=[get(p) for p in wp]
 scale=1.43/abs(wp[1]['pivot'][0]-wp[0]['pivot'][0])
 floor=min(float(w[:,2].min()+p['pivot'][2]) for w,p in zip(wheelraw,wp))
 def conv(pos): return np.stack([-pos[...,1],pos[...,2],-pos[...,0]],axis=-1)
 def transform(v,local=False):
  p=conv(v[:,:3])*scale
  if not local:p[:,1]-=floor*scale
  n=conv(v[:,3:6]);m=np.rint(v[:,8]).astype(np.uint8)
  return p,n,m
 # Original source materials selected from actual motorcycle shell colours, not rider colours.
 mats=body[:,8].astype(int); counts=np.bincount(mats,minlength=len(palette))
 candidates=[k for k in [22,31,32,33,35,40,41,42,43,54,57,11] if counts[k]>40]
 paint=max(candidates,key=lambda k:counts[k]) if candidates else 31
 # The original CFMOTO and Junior are blue, not their white/black details.
 if i in (8,10):paint=22
 if i==0:paint=31
 def pack(v,local=False):
  p,n,m=transform(v,local)
  # Indexed per exact quantized position, normal and material (no triangle decimation).
  rows=np.column_stack([np.rint(p*10000),np.rint(n*10000),m]).astype('<i2')
  uni,inv=np.unique(rows,axis=0,return_inverse=True)
  assert len(uni)<=65535
  return struct.pack('<II',len(uni),len(inv))+uni.tobytes()+inv.astype('<u2').tobytes()
 # Preserve the genuine pilot, helmet and luggage as additional original geometry.
 headend=[11705,11936,12305,11964,12305,13369,12034,13833,11964,11793,6658][i]
 if i==10:
  pilot=np.concatenate([orig[:1368*3],orig[headend*3:8750*3],orig[10162*3:12442*3]])
  head=np.concatenate([orig[1368*3:headend*3],orig[17490*3:23308*3]])
 else:
  pilot=np.concatenate([orig[:1368*3],orig[headend*3:starts[i]*3]])
  head=orig[1368*3:headend*3]
 luggage=orig[bags[i]*3:]
 payload=pack(body)+b''.join(pack(w,True) for w in wheelraw)+pack(pilot)+pack(head)+pack(luggage)
 data=base64.b64encode(gzip.compress(payload,6)).decode()
 pathlib.Path(f'src/mesh-{id}-new.js').write_text('export default '+json.dumps(data)+';\n')
 wheels=[]
 for w,p in zip(wheelraw,wp):
  pivot=conv(np.array(p['pivot']))*scale;pivot[1]-=floor*scale
  radius=float(np.max(np.abs(w[:,2]))*scale);half=float(np.max(np.abs(w[:,1]))*scale)
  wheels.append([*np.round(pivot,5),round(radius,5),round(half,5)])
 # Use the original rider's grip and shoe contacts to fit the editable avatar.
 h=orig[hands[i]*3:(hands[i]+2144)*3,:3]
 grip=[float(np.mean(np.abs(h[:,1]))*scale),float((np.mean(h[:,2])-floor)*scale),float(-np.mean(h[:,0])*scale)]
 # Exact known seat surface locations measured from the source seat/pelvis spacing.
 pelvis=orig[:1216*3,:3];seat=float((pelvis[:,2].max()-.17-floor)*scale)
 # Source boot soles near y=.16-.47, below hip. Reserve a distinct pillion footrest.
 shoes=orig[1216*3:1368*3,:3];foot=[float(np.mean(np.abs(shoes[:,1]))*scale),float((shoes[:,2].max()-floor)*scale-.06),float(-np.mean(shoes[:,0])*scale)]
 info[id]=dict(name=names[i],fallback=fallback[i],wheels=wheels,seat=[round(seat,4),round(seat+.025,4),.04],seatZ=[.24,.72],grip=[round(x,4) for x in grip],foot=[list(map(lambda x:round(x,4),foot)),[.27,round(foot[1]+.09,4),.60]],paint=paint,triangles=len(body)//3+sum(len(w)//3 for w in wheelraw),source=i)
 print(id,info[id]['triangles'],'seat',info[id]['seat'],'grip', info[id]['grip'],'paint',paint,'compressed',len(data))
pathlib.Path('src/npr-original-info.js').write_text('export const nprInfo='+json.dumps(info,separators=(',',':'))+';\nexport const nprPalette='+json.dumps(meta['colors'],separators=(',',':'))+';\n')
# Save the unaltered original shader source as provenance for the WebGL port.
pathlib.Path('src/npr-source-shaders.json').write_text(json.dumps(meta['shaders'],indent=2))
