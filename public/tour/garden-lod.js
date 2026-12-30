import * as THREE from 'three';
import {trimRange,distantShell,crownRange} from './scene-detail.js?v=2506';
const cache=new WeakMap();
export async function loadGardenLevels(){
  const [meta,raw]=await Promise.all(['garden-indices.json','garden-indices.bin'].map(url=>fetch('./'+url+'?v=20')));
  if(!meta.ok||!raw.ok)throw Error('园林远近景资源未载入');
  const [manifest,array]=await Promise.all([meta.json(),raw.arrayBuffer()]);
  return (fine,key)=>{
    if(cache.has(fine))return cache.get(fine);
    const entry=manifest[key];
    if(!entry||entry.vertices!==fine.attributes.position.count)throw Error('园林分级网格未对应 '+key);
    fine.computeBoundingBox();fine.computeBoundingSphere();
    const levels=[fine,...entry.layers.map(({offset,n})=>{
      const g=new THREE.BufferGeometry();
      const ids=new Uint32Array(array,offset*4,n)
      if(n<12000&&Object.values(fine.attributes).every(a=>!a.isInterleavedBufferAttribute))compact(g,fine,ids)
      else{
        for(const [k,v] of Object.entries(fine.attributes))g.setAttribute(k,v);
        g.setIndex(new THREE.BufferAttribute(ids,1))
      }
      g.boundingBox=fine.boundingBox;g.boundingSphere=fine.boundingSphere;return g;
    })];cache.set(fine,levels);return levels;
  };
}

// Compact only the levels whose indices touch a small fraction of the atlas.
// Preserve the source representation of the normalized UV and normal arrays.
function compact(g,fine,indices){
  const lookup=new Map(),short=new Uint16Array(indices.length)
  for(let i=0;i<indices.length;i++){
    const id=indices[i]
    if(!lookup.has(id))lookup.set(id,lookup.size)
    short[i]=lookup.get(id)
  }
  for(const [name,a] of Object.entries(fine.attributes)){
    const n=a.itemSize,arr=new a.array.constructor(lookup.size*n)
    for(const [from,to] of lookup)for(let j=0;j<n;j++)arr[to*n+j]=a.array[from*n+j]
    g.setAttribute(name,new THREE.BufferAttribute(arr,n,a.normalized))
  }
  g.setIndex(new THREE.BufferAttribute(short,1))
}

// Select by plant, not by the nearest edge of a large square. There is at
// most one draw per material and active level, even while crossing tiles.
// Source matrices stay immutable. Only compact a batch after a crossing.
function foliage(root,tiles){
  const groups=new Map()
  const frustum=new THREE.Frustum(),clip=new THREE.Matrix4(),bound=new THREE.Sphere()
  const transform=new THREE.Matrix4()
  for(const {b,levels,small,asset} of tiles){
    const key=levels[4].uuid+'/'+b.material.uuid
    if(!groups.has(key))groups.set(key,{levels,small,asset,parts:[],count:0})
    const g=groups.get(key)
    g.parts.push(b);g.count+=b.count;b.removeFromParent()
  }
  for(const g of groups.values()){
    const {parts,count,small,levels,asset}=g,source=parts[0]
    g.data=new Float32Array(count*16)
    g.total=g.visible=0
    g.ids=new Int8Array(count).fill(-1)
    let offset=0
    for(const b of parts){g.data.set(b.instanceMatrix.array,offset);offset+=b.count*16}
    g.parts=null
    // Bounds follow the scaled and rotated crown, including off-centre trunks.
    if(!levels[0].boundingSphere)levels[0].computeBoundingSphere()
    g.bounds=new Float32Array(count*4)
    for(let i=0;i<count;i++){
      bound.copy(levels[0].boundingSphere).applyMatrix4(transform.fromArray(g.data,16*i))
      bound.center.toArray(g.bounds,i*4);g.bounds[i*4+3]=bound.radius
    }
    g.edges=(small?[3.2,8.5,23,52]:[9,25,54,116]).map(d=>d*d)
    g.draws=levels.map((level,j)=>{
       const b=new THREE.InstancedMesh(level,source.material,count)
       b.name='园林 · '+asset+' · '+j
       b.userData.solarCanopy=source.userData.solarCanopy
       b.castShadow=source.castShadow;b.receiveShadow=source.receiveShadow
       b.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
       b.visible=false;b.count=0;root.add(b)
       return b
    })
  }
  // The water target is only 896x544. Reuse the main pass instances and
  // switch just their index buffers during an actual reflection capture.
  plants.reflection=on=>{
    for(const {draws,levels} of groups.values()){
      for(let i=0;i<4;i++)draws[i].geometry=levels[on?Math.min(4,i+2):i]
    }
  }
  // Off-screen plants share the cheapest buffer with the far view. They
  // occupy the tail so shadows and mirrors can include them without a copy.
  plants.mainPass=on=>{
    for(const {draws,total,visible} of groups.values()){
      draws[4].count=on?visible:total
      draws[4].visible=draws[4].count>0
    }
  }
  return plants
  function plants(camera,ratio){
    const eye=camera.position
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const group of groups.values()){
      const {edges,ids,draws,data,small,bounds}=group
      let dirty=0
      for(let i=0;i<ids.length;i++){
        const a=i*16
        const d=((data[a+12]-eye.x)**2+(data[a+13]+(small?.3:3)-eye.y)**2+(data[a+14]-eye.z)**2)*ratio
        let n=d<edges[0]?0:d<edges[1]?1:d<edges[2]?2:d<edges[3]?3:4
        const old=ids[i]
        if(old>=0&&n>old&&d<edges[old]*1.12)n=old
        bound.center.fromArray(bounds,i*4)
        bound.radius=bounds[i*4+3]+1.3+.09*Math.sqrt(d/ratio)
        if(!frustum.intersectsSphere(bound))n=5
        if(old===n)continue
        dirty|=1<<Math.min(n,4)
        if(old>=0)dirty|=1<<Math.min(old,4)
        ids[i]=n
      }
      if(dirty){
        for(let i=0;i<5;i++)if(dirty&(1<<i))draws[i].count=0
        for(let i=0;i<ids.length;i++){
          const id=ids[i]
          if(id===5||!(dirty&(1<<id)))continue
          const m=draws[id],array=m.instanceMatrix.array,to=m.count++*16
          for(let j=0;j<16;j++)array[to+j]=data[16*i+j]
        }
        if(dirty&16){
          const back=draws[4]
          group.visible=back.count
          for(let i=0;i<ids.length;i++)if(ids[i]===5){
            const to=back.count++*16
            for(let j=0;j<16;j++)back.instanceMatrix.array[to+j]=data[16*i+j]
          }
          group.total=back.count
        }
        for(let i=0;i<5;i++)if((dirty&(1<<i))&&draws[i].count){
          const b=draws[i]
          b.instanceMatrix.clearUpdateRanges()
          b.instanceMatrix.addUpdateRange(0,b.count*16)
          b.instanceMatrix.needsUpdate=true;b.computeBoundingSphere()
        }
      }
      for(const m of draws)m.visible=m.count>0
    }
  }
}

// Lions and the pruned pines are unusually dense and visible from the
// opposite end of the site. Clone the index only, never touch shared UVs.
export function featureDetail(root,raw){
  if(!raw)return []
  const header=new DataView(raw).getUint32(0,true)
  const directory=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,header-4)))
  const cache=new Map(),out=[]
  root.traverse(o=>{
    if(!o.isMesh||!/实拍石雕|造型黑松|山松盆景.*松针/.test(o.name))return
    const fine=o.geometry,entry=directory[fine.attributes.position.count]
    if(!entry)return
    if(!cache.has(fine)){
      const coarse=new THREE.BufferGeometry()
      for(const [k,v] of Object.entries(fine.attributes))coarse.setAttribute(k,v)
      coarse.setIndex(new THREE.BufferAttribute(new Uint32Array(raw,header+entry.offset*4,entry.n),1))
      if(!fine.boundingSphere)fine.computeBoundingSphere()
      coarse.boundingSphere=fine.boundingSphere
      cache.set(fine,coarse)
    }
    const sphere=fine.boundingSphere.clone().applyMatrix4(o.matrixWorld)
    out.push({o,sphere,fine,coarse:cache.get(fine),r:entry.range})
  })
  return out
}

export function distanceDetail(root,tiles,buildings,features=[]){
  const plants=foliage(root,tiles),beds=root.children.filter(o=>o.name.startsWith('花境 · '))
  const layers=[]
  for(const b of buildings.values()){
    const box=new THREE.Box3().setFromObject(b),group=new Map()
    b.traverse(o=>{
      if(!o.isMesh)return
      const proxy=o.name==='远景 · 冠檐',r=proxy?crownRange:trimRange(o)
      if(!r)return
      if(!group.has(r))group.set(r,{box,r,near:[],far:[],on:true})
      group.get(r)[proxy?'far':'near'].push(o)
    })
    layers.push(...group.values())
    const shell=distantShell(b,box)
    if(shell)layers.push(shell)
  }
  const last=new THREE.Vector3(Infinity,Infinity,Infinity)
  const orientation=new THREE.Quaternion()
  let lastInspection,lastFov,lastAspect
  update.mainPass=plants.mainPass
  update.reset=()=>last.setScalar(Infinity)
  const hidden=[]
  update.reflection=on=>{
    plants.reflection(on)
    for(const layer of layers)if(layer.on){
      for(const o of layer.near)o.visible=!on
      for(const o of layer.far)o.visible=on
    }
    if(on){
      for(const bed of beds)if(bed.visible){hidden.push(bed);bed.visible=false}
    }else{
      for(const bed of hidden)bed.visible=true
      hidden.length=0
    }
  }
  return update
  function update(camera,inspection){
    const eye=camera.position
    if(lastInspection===inspection&&lastFov===camera.fov&&lastAspect===camera.aspect&&
       eye.distanceToSquared(last)<.04&&Math.abs(orientation.dot(camera.quaternion))>.99955)return
    orientation.copy(camera.quaternion);lastAspect=camera.aspect
    last.copy(eye);lastInspection=inspection;lastFov=camera.fov
    const ratio=Math.min(1.45,Math.tan(camera.fov*Math.PI/360)/.44523)
    for(const t of layers){
      const on=!!inspection||t.box.distanceToPoint(eye)*ratio<t.r*(t.on?1.055:1)
      if(on!==t.on){
        for(const o of t.near)o.visible=on
        for(const o of t.far)o.visible=!on
        t.on=on
      }
    }
    if(inspection)return
    for(const {o,sphere,fine,coarse,r} of features)
      o.geometry=sphere.distanceToPoint(eye)*ratio<r*(o.geometry===fine?1.075:1)?fine:coarse
    for(const bed of beds)bed.visible=bed.boundingSphere.distanceToPoint(eye)*ratio<37
    plants(camera,ratio*ratio)
  }
}
