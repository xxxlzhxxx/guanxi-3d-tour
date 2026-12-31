import {inGateApron,sections} from '../public/district/property-lines.mjs'
import {districtGrid,stops,southRoad} from '../public/district/navigation.mjs'
import {readWalkGrid} from '../public/tour/walk.js'
import {flightSpace} from '../public/tour/flight.js'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import towers from '../public/tour/buildings.json' with {type:'json'}
import {solarPosition} from '../public/tour/solar.js'
import {ground,deck,frontage,threshold} from '../public/district/grade.mjs'
import {hit,blocks,winterEnvelope,areas} from '../public/district/blocks.mjs'
registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../public/tour/vendor/three.module.min.js',import.meta.url).href}:next(id,context)
}})
const T=await import('three')
const {district}=await import('../public/district/scene.js')
const read=name=>readFileSync(new URL('../public/tour/'+name,import.meta.url))
{
 const raw=gunzipSync(read('sky-f16.bin'))
 assert.equal(raw.length,1024*512*8)
 let peak=0
 for(let i=0;i<raw.length;i+=8*107){
    const red=T.DataUtils.fromHalfFloat(raw.readUInt16LE(i))
    assert.ok(Number.isFinite(red)&&red>=0)
    peak=Math.max(peak,red)
 }
 assert.ok(peak>1)
}
const packed=JSON.parse(read('packed.js').toString().split('const assets=')[1].split(';')[0])
function unpack(key,header=false){
 const chunks=[]
 let size=0
 for(const [file,offset] of packed[key][1]){
   assert.equal(size,offset)
   const b=gunzipSync(read('assets/'+file))
   chunks.push(b);size+=b.length
   if(header&&size>=20+chunks[0].readUInt32LE(12))break
 }
 return Buffer.concat(chunks)
}
const glb=unpack('guanxi.glb',true)
const trunks=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12))).nodes
 .filter(n=>n.extras?.planting_zone==='行道树'&&n.translation[2]>=-136)
 .map(n=>[n.translation[0],n.translation[2],.22+1.32*(n.extras.navigation_trunk_radius||.2)])
 .filter(([x,z])=>!inGateApron(x,z))
const scene=new T.Scene(),ctx=district(scene,{},null,trunks)
const report={buildings:{},count:0,rays:0,examples:[],winter:0}
for(const [key,n] of [['west',12],['one',16],['moon',18]]){
 const ids=new Set(ctx.list.filter(b=>b.area===key&&b.f>1&&/^[AB]?\d+$/.test(b.id)).map(b=>b.id))
 assert.equal(ids.size,n)
 report.buildings[key]=ids.size
}
const {landmarks,outlook,outlookFov,lawnStart}=await import('../public/district/skyline.js')
const {creek,crossings,halfWidth,bridgePoint,bendBridge,bridgeHeight,gatehouse,northTrail}=await import('../public/district/park.mjs')
const solids=ctx.batches.horizon.children.filter(mesh=>mesh.material.depthWrite)
assert.equal(solids.length,2)
assert.equal(ctx.batches.horizon.children.length,2)
const lawn=ctx.root.getObjectByName('东小口公园以南 · 远景绿地')
lawn.geometry.computeBoundingBox()
assert.ok(lawn.geometry.boundingBox.min.z< -1500)
assert.ok(lawn.renderOrder<ctx.root.getObjectByName('周边 · 连续地面与道路').renderOrder)
const backgroundRay=new T.Raycaster()
for(const [x,z] of [[4500,345],[2600,1030],[-4500,-400],[280,6000],[0,-5600],[0,1050],[0,0]]){
 backgroundRay.set(new T.Vector3(x,70,z),new T.Vector3(0,-1,0))
 assert.equal(backgroundRay.intersectObject(lawn).length>0,x!==0||z!==0)
}
assert.ok(lawn.geometry.boundingBox.max.z>Math.max(...landmarks.map(p=>p.z)))
assert.equal(lawn.material.color.getHex(),0x91a186)
assert.ok(!lawn.castShadow&&!lawn.material.depthWrite)
const lawnVertices=lawn.geometry.attributes.position
for(let i=0;i<lawnVertices.count;i++)if(lawnVertices.getZ(i)===lawnStart)
 assert.ok(Math.abs(lawnVertices.getY(i)-ground(lawnVertices.getX(i),lawnStart))<1e-5)
const [outlookEye,focus]=outlook()
for(const [w,h] of [[390,760],[860,640],[1366,690],[2327,1095]]){
 const cam=new T.PerspectiveCamera(outlookFov(w,w/h),w/h,6,11500)
 cam.position.fromArray(outlookEye)
 cam.lookAt(...focus);cam.updateMatrixWorld()
 for(const {x,z,top} of landmarks){
   const head=new T.Vector3(x,top,z).project(cam)
   const foot=new T.Vector3(x,0,z).project(cam)
   assert.ok((1-Math.abs(head.x))*w/2>76 && Math.abs(head.z)<1 && Math.abs(foot.z)<1)
   assert.ok(head.y<.88 && foot.y>-.94 && head.y>foot.y)
   if(w>1300)assert.ok(head.y-foot.y>.38)
 }
}
report.horizon=[]
for(const [i,b] of landmarks.entries()){
 const obj=solids[i]
 assert.ok(!obj.material.transparent&&obj.material.depthTest)
 assert.ok(obj.geometry.attributes.position.array.every(Number.isFinite))
 const [x,,z]=obj.position.toArray()
 const km=Math.hypot(x,z)/1000
 const bearing=(Math.atan2(x,-z)*180/Math.PI-5.9873+360)%360
 assert.ok(Math.abs(km-[5.8,7.6][i])<.07)
 assert.ok(Math.abs(bearing-[165.2,173.6][i])<.4)
 obj.geometry.computeBoundingBox()
 assert.ok(Math.abs(obj.geometry.boundingBox.min.y)<.01)
 assert.ok(Math.abs(obj.geometry.boundingBox.max.y-b.top)<.1)
 assert.ok(!obj.castShadow)
 report.horizon.push([b.name,km.toFixed(2),bearing.toFixed(1)])
}
ctx.change('horizon',false)
assert.ok(!ctx.batches.horizon.visible&&lawn.visible)
ctx.change('horizon',true)
const ks=ctx.buildings.filter(b=>b.area==='keshi')
assert.equal(ks.length,14)
report.buildings.keshi=ks.length
for(const b of ks){
 assert.ok(b.x+b.w/2 < -176 && b.z-b.d/2 > -381 && b.z+b.d/2 < -160)
 assert.ok(b.x-b.w/2 > -502.2+(397+b.z+b.d/2)*152.2/896+12)
 for(const a of ks)if(a!==b)
    assert.ok(Math.abs(a.x-b.x)>(a.w+b.w)/2||Math.abs(a.z-b.z)>(a.d+b.d)/2)
}
const hh=ctx.buildings.filter(b=>b.area==='huahong')
assert.equal(new Set(hh.map(b=>b.id)).size,8)
report.buildings.huahong=hh.length
for(const a of hh){
 assert.equal(a.f,6)
 for(const b of ctx.buildings.filter(b=>(b.area==='huahong'||b.area==='moon')&&b!==a)){
   assert.ok(Math.abs(a.x-b.x)>(a.w+b.w)/2||Math.abs(a.z-b.z)>(a.d+b.d)/2)
 }
}
for(const key of ['west','moon','huahong']){
 const batch=ctx.batches[key]
 assert.equal(batch.children.length,key==='west'?3:key==='huahong'?2:1)
 for(const detail of batch.children){
    assert.ok(detail.isInstancedMesh&&detail.receiveShadow)
    if(detail.userData.rows){assert.ok(detail.castShadow&&detail.geometry.attributes.color);continue}
    assert.ok(!detail.castShadow)
    assert.ok(detail.instanceMatrix.array.every(Number.isFinite))
    assert.ok(detail.instanceColor.array.every(Number.isFinite))
 }
}
for(const [key,top] of Object.entries({keshi:14,huahong:18.6,west:54.75,one:78.95,moon:53.7,mall:45,school:18,icbc:32})){
 const arr=ctx.buildings.filter(b=>b.area===key)
 assert.ok(Math.abs(Math.max(...arr.map(b=>b.h))-top)<1e-5)
 for(const b of arr){
   assert.ok(b.h>0&&b.d>0&&b.w>0&&b.f>0)
   assert.ok(ctx.batches[key].castShadow&&ctx.batches[key].receiveShadow)
   for(const i of [-1,1])for(const j of [-1,1]){
     const x=b.x+(b.w*i*b.c+b.d*j*b.s)*.5,z=b.z+(-b.w*i*b.s+b.d*j*b.c)*.5
     if(key==='icbc')assert.ok(x>=-155&&x<172&&z<=-144&&z>-316)
     if(key==='west')assert.ok(x<=-175&&z<106)
     if(key==='one')assert.ok(x>202&&z>136&&z<486)
     if(key==='huahong')assert.ok(x>202&&x<465&&z>-381.5&&z<-264)
     if(key==='moon')assert.ok(x>202&&z<106&&(z<=-160||z>=-134))
     if(key==='school')assert.ok(x<13&&x>-156&&z>=202&&z<486)
     if(key==='mall')assert.ok(x>13&&x<149&&z>=202&&z<486)
   }
   report.count++
 }
}
// Verify the compacted balcony and eave buffers survive a trip back
// from the district view. Roof mass and toggle state must be unaffected.
const districts={one:1,luxin:2,taoyuan:3,silicon:5,forest:6}
report.facades={}
for(const [key,code] of Object.entries(districts)){
 const m=ctx.batches[key],types=m.geometry.attributes.homeType
 assert.equal(types.count,m.userData.rows.length)
 for(const [i,b] of m.userData.rows.entries()){
   assert.equal(types.getX(i),key==='taoyuan'&&b.id.startsWith('幼儿园')?7:key==='taoyuan'&&b.id.startsWith('A')?8:key==='taoyuan'&&b.id.startsWith('C')?4:code)
   assert.equal(types.getZ(i),b.f-(key==='forest'?1:0))
   if(key==='one')assert.equal(types.getY(i),Math.max(2,Math.round(Math.max(b.w,b.d)/8.35)))
   if(key==='forest')assert.ok(Math.abs(b.h+b.rise-18.44)<1e-8)
 }
 assert.ok(m.children.some(c=>c.userData.lod))
 assert.ok(m.children.length<=6)
 for(const a of m.children){
   assert.ok(a.isInstancedMesh&&a.receiveShadow)
   assert.equal(a.castShadow,!!a.userData.rows)
   assert.ok(a.instanceMatrix.array.every(Number.isFinite))
   for(const attr of Object.values(a.geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
   if(a.geometry.attributes.homeType)assert.equal(a.count,a.geometry.attributes.homeType.count)
 }
 const near=m.children.find(c=>c.userData.lod)
 near.userData.lod(new T.Vector3(0,1100,0))
 assert.ok(!near.visible)
 const b=m.userData.rows[0]
 near.userData.lod(new T.Vector3(b.x,b.top,b.z+5))
 assert.ok(near.visible)
 report.facades[key]=m.children.map(c=>c.count)
}
const trims=ctx.batches.west.children.slice(1)
const init=trims.map(m=>({count:m.count,matrices:m.instanceMatrix.array.slice(),colors:m.instanceColor.array.slice()}))
ctx.facadeDetail(new T.Vector3(20,790,518))
assert.ok(trims.every(m=>m.count===0&&!m.visible))
ctx.facadeDetail(new T.Vector3(-93,22,-5))
assert.ok(trims.every((m,i)=>m.count>0&&m.count<init[i].count))
ctx.facadeDetail(new T.Vector3(-287,18,23))
trims.forEach((m,i)=>{
 assert.equal(m.count,init[i].count)
 assert.deepEqual(m.instanceMatrix.array,init[i].matrices)
 assert.deepEqual(m.instanceColor.array,init[i].colors)
})
scene.updateMatrixWorld(true)
const ray=new T.Raycaster(),dir=new T.Vector3(),orig=new T.Vector3()
function check(p,v){
 const model=hit(ctx.list,p,v,ctx.enabled)
 ray.set(orig.fromArray(p),dir.fromArray(v))
 const drawn=ctx.pick(ray)??null
 if(drawn?.wall&&model?.wall)assert.ok(Math.hypot(model.x-drawn.x,model.z-drawn.z)<5.7)
 else assert.equal(drawn,model,JSON.stringify({p,v,model,drawn}))
 report.rays++
 return model
}
function eye(id,i,level){
 const b=towers[id-1],s=b.floor_bays[i].south_balcony,c=Math.cos(b.angle),k=Math.sin(b.angle)
 return [b.position[0]+s.x*c-s.eyeY*k,b.base+(level-1)*b.floor_height+1.76,-b.position[1]-s.x*k-s.eyeY*c]
}
for(const [id,i,minute,key,expected] of [[10,1,940,'west',6],[6,2,490,'moon','B9'],[18,3,520,'one',8],[21,3,490,'mall','西北楼']]){
 const p=eye(id,i,4),v=solarPosition('2026-12-22',minute).vector
 const b=check(p,v)
 assert.equal(b?.area,key);assert.equal(b?.id,expected)
 ctx.change(key,false)
 const after=check(p,v)
 assert.notEqual(after?.area,key)
 if(id===10)assert.equal(after,null)
 report.examples.push([id,minute,b.area,b.id,after?.id])
 ctx.change(key,true)
}
for(const [key,x,z] of [['school',-76,224],['mall',50,220]]){
 const p=[x,9,100],v=[0,.16,1]
 ctx.change(key,areas[key].min);assert.equal(check(p,v),null)
 ctx.change(key,areas[key].max);assert.equal(check(p,v)?.area,key)
 ctx.change(key,areas[key].height)
}
for(const date of ['2026-03-20','2026-06-21','2026-12-22']){
 for(let m=280;m<1220;m+=17){
  const v=solarPosition(date,m).vector
  if(v[1]<=0)continue
  for(const t of towers)for(const f of [2,5])check(eye(t.id,0,f),v)
 }
}
const s=solarPosition('2026-12-20',795).vector
const envelope=winterEnvelope(blocks(),{}),len=Math.hypot(s[0],s[2])
for(let j=0;j<2048;j+=2){
 const lateral=((j+.5)/2048-.5)*544
 for(let z=-133;z<=106;z+=10){
   const x=(lateral*len+s[0]*z)/s[2]
   if(x<-155||x>153)continue
   const y=3,p=[x,y,z],e=y*len-s[1]*(x*s[0]+z*s[2])/len
   assert.equal(envelope[j]>e,!!hit(ctx.list,p,s),JSON.stringify({p,e,h:envelope[j]}))
   if(envelope[j]>e)report.winter++
 }
}
// Test against the actual released surface and street furniture.
const core=readWalkGrid(new Uint8Array(unpack('walk-grid.bin')).buffer)
const grid=districtGrid(core,ctx,trunks),air=flightSpace(grid,towers)
// Xisanqi. Check collision, occlusion and rendering against the actual
// oriented solids. Attached wings on one complex intentionally interlock.
{
 const {westAreas,westRoads,westDrives}=await import('../public/district/xisanqi.mjs')
 const group=ctx.buildings.filter(b=>westAreas[b.area])
 const offices=group.filter(b=>b.area==='jinyu')
 for(const phase of ['一期','二期'])assert.equal(offices.filter(b=>b.id.startsWith(phase)).length,6)
 assert.ok(group.some(b=>b.id==='万象汇转角'&&b.x>-990&&b.z< -424&&b.yaw<-.4))
 assert.ok(group.some(b=>b.id==='新都购物广场'&&b.x>-990&&b.z> -424))
 assert.ok(group.some(b=>b.id==='程远大厦'&&b.x< -990&&b.z> -424))
 for(const key of Object.keys(westAreas)){
   const m=ctx.batches[key]
   assert.ok(m.castShadow&&m.receiveShadow&&m.children.length<=4)
   assert.equal(m.geometry.attributes.kind.count,m.count)
   assert.ok(m.geometry.attributes.kind.array.every(n=>n>=1&&n<=16))
   for(const o of m.children){
     if(o.instanceMatrix)assert.ok(o.instanceMatrix.array.every(Number.isFinite))
     else assert.ok(o.geometry.attributes.position.count>0&&o.geometry.attributes.position.array.every(Number.isFinite))
   }
   report.buildings[key]=m.count
   report.count+=m.count
 }
 const courts=group.filter(b=>b.id.startsWith('蓝爵堡'))
 assert.equal(courts.length,10)
 assert.deepEqual(courts.map(b=>b.f),[6,6,4,4,4,4,4,4,6,6])
 assert.ok(courts.every(b=>b.area==='feili'&&b.x> -650&&b.x< -470&&b.z< -755))
 assert.ok(!group.some(b=>b.id.startsWith('新都路北')))
 assert.equal(ctx.batches.feili.count,39)
 assert.deepEqual(landmarks.map(p=>p.top),[264.8,191.65])
 const {eastCourt,courtBeds,courtRails}=await import('../public/district/xisanqi.mjs')
 const club=group.filter(b=>b.area==='bailu')
 assert.equal(club.filter(b=>b.finish==='salon').length,2)
 assert.equal(club.filter(b=>b.finish==='pier').length,6)
 for(let i=-76;i<41;i+=.5){
    const [x,z]=eastCourt(0,i)
    assert.ok(grid.place(x,-z),'东门步道 '+i)
 }
 for(const side of [-1,1])for(let i=-10;i<24;i+=.5){
    const [x,z]=eastCourt(side*8,i)
    assert.ok(grid.place(x,-z),'东门两侧通道 '+i)
 }
 for(const [u,v] of [...courtRails,...courtBeds]){
    const [x,z]=eastCourt(u,v)
    assert.equal(grid.place(x,-z),null,'栏杆及花台')
 }
 const shrubs=ctx.root.getObjectByName('东门 · 造型灌木')
 assert.ok(shrubs.count>100&&shrubs.instanceMatrix.array.every(Number.isFinite))
 assert.ok(group.filter(b=>b.finish==='feili').every(b=>b.rise===3&&b.f>=3&&b.f<=6))
 for(const k of ['maple','feili','xindu'])assert.ok(ctx.batches[k].children.some(m=>m.name.includes('弧窗')))
 const planting=ctx.root.getObjectByName('周边 · 示意树冠').userData
 report.planting=planting
 assert.ok(planting.roadside>3000&&planting.newRows>2500)
 for(const b of group){
   assert.equal(grid.place(b.x,-b.z),null,b.id)
   assert.ok(grid.roof(b.x,-b.z)>=b.top)
 }
 for(const id of ['mixc','xindu','chengyuan','maple','bailu','feili','lanjue','industry','campus','jinyu','jinyuSouth']){
   const [,x,z,a]=stops[id]
   assert.ok(grid.place(x,-z),id)
   for(let j=-3;j<=3;j++){
     const vec=new T.Vector3(-Math.sin(a+j*.17),.075,-Math.cos(a+j*.17)).normalize()
     const b=check([x,ground(x,z)+1.66,z],vec.toArray())
     if(!j)assert.ok(b&&westAreas[b.area],id)
   }
 }
 for(const [x,z,u,v,w,name] of [...westRoads(southRoad.planned),...westDrives.map((r,i)=>[...r,7.4,"west drive "+i])]){
   const l=Math.hypot(u-x,v-z)
   for(let j=0;j<=l;j+=3)for(const k of [-.25,0,.25]){
     const a=x+((u-x)*j-(v-z)*w*k)/l,b=z+((v-z)*j+(u-x)*w*k)/l
     assert.ok(grid.place(a,-b),name+' '+a+' '+b)
   }
 }
 ctx.change('jinyu',false)
 assert.ok(offices.every(b=>grid.place(b.x,-b.z)))
 ctx.change('jinyu',true)
}
// Walk through the gate and over the raised, skew deck, including both landings.
{
 assert.equal(grid.place(gatehouse.x,-gatehouse.z),null)
 for(let x=718;x<=838;x+=.5){
    const z=northTrail(x)
    assert.ok(grid.place(x,-z),'jogging lane '+x)
    if(Math.abs(x-gatehouse.x)<8.7)assert.ok(z>gatehouse.z+9.4)
 }
 const start=grid.place(773,-641)
 grid.move(start,-3,-18)
 assert.ok(Math.hypot(start.x-770,start.y+659)<.001)
 const [a,b]=bridgePoint(0,-25)
 grid.move(start,a-start.x,-b-start.y)
 assert.ok(Math.hypot(start.x-a,start.y+b)<.001)
 for(let v=-24;v<=25;v++){
   const [x,z]=bridgePoint(0,v)
   grid.move(start,-bendBridge.s,-bendBridge.c)
   assert.ok(Math.hypot(start.x-x,start.y+z)<.001,'bridge approach '+v)
   assert.ok(Math.abs(start.z-ground(x,z)-bridgeHeight(x,z))<.001)
   if(!v)assert.ok(start.z-ground(x,z)>.85)
 }
 for(const u of [-5,-2.7,2.7,5]){
   const [x,z]=bridgePoint(u,0)
   assert.equal(grid.place(x,-z),null)
 }
}
for(const x of crossings){
 const z=creek(x),p=grid.place(x,19-z)
 assert.ok(p)
 grid.move(p,0,-38)
 assert.ok(Math.abs(p.y+z+19)<.001)
 assert.equal(grid.place(x+3,-z),null)
}
for(let x=-510;x<544;x+=3){
 if(crossings.some(a=>Math.abs(x-a)<4))continue
 assert.equal(grid.place(x,-creek(x)),null)
 assert.equal(grid.place(x,-creek(x)-halfWidth(x)+1),null)
}
for(const {xy} of Object.values(JSON.parse(read('walk-stops.json'))))assert.ok(grid.place(...xy))
for(const [id,[,x,z]] of Object.entries(stops)){
 const p=grid.place(x,-z)
 assert.equal(p?.z,ground(x,z),id)
 assert.deepEqual(air.landing(x,-z,40),p,id)
}
for(const b of ctx.list)if(!b.bottom)assert.equal(grid.place(b.x,-b.z),null)
const bridge=ctx.list.find(b=>b.id==='中庭云廊')
assert.ok(grid.place(bridge.x,-bridge.z))
assert.equal(grid.roof(bridge.x,-bridge.z),bridge.top)
for(const b of ctx.buildings.filter(b=>b.rise)){
 const y=b.top+1.2
 assert.equal(grid.roof(b.x,-b.z),b.top+3)
 if(b.finish){
    const t=b.d/2-b.run/2
    assert.ok(Math.abs(grid.roof(b.x+b.s*t,-b.z-b.c*t)-b.top-1.5)<1e-6)
    assert.equal(check([b.x+b.s*(b.d/2+1),y,b.z+b.c*(b.d/2+1)],[-b.s,.01,-b.c]),b)
    // Approach each attached wing from its exposed gable, never from
    // inside its neighbour (camera rays are front-face only).
    const side=b.id==='白露公馆'?1:-1
    assert.equal(check([b.x+side*b.c*(b.w/2+1),y,b.z-side*b.s*(b.w/2+1)],[-side*b.c,.01,side*b.s]),b)
    continue
 }
 assert.ok(Math.abs(grid.roof(b.x,-b.z-b.d/4)-b.top-1.5)<1e-8)
 assert.equal(check([b.x,b.top+2,b.z+9],[0,.01,-1]),b)
 assert.notEqual(check([b.x,b.top+3.3,b.z+9],[0,.01,-1]),b)
 assert.equal(check([b.x-b.w/2-1,y,b.z],[1,.01,0]),b)
}
const wall=ctx.list.filter(b=>b.wall)
for(let i=0;i<wall.length;i++){
 const a=wall[i],b=wall[(i+1)%wall.length]
 assert.ok(Math.hypot(a.x+a.c*a.w/2-b.x+b.c*b.w/2,a.z-a.s*a.w/2-b.z-b.s*b.w/2)<.06)
 assert.equal(grid.place(a.x,-a.z),null)
}
for(const b of ctx.list.filter(b=>b.area==='icbc')){
 const p=air.landing(b.x,-b.z,b.h+5)
 assert.ok(p&&grid.place(p.x,p.y)&&grid.roof(p.x,p.y)===-Infinity)
}
for(const [x,z,d] of [[-155,0,1.7],[152,0,5],[-155,121,1.8],[152,121,3.9]]){
 assert.ok(Math.abs(deck-ground(x,z)-d)<1e-6)
}
for(const [x,z,dx,dz] of [[183,-105,-1,0],[-157,-175,1,0],[22,-340,0,1],[91,-44,0,-1]]){
 const p=[x,ground(x,z)+1.66,z],v=new T.Vector3(dx,.01,dz).normalize().toArray()
 assert.ok(check(p,v)?.wall)
}
assert.ok(grid.move(grid.place(182,106),-40,0).x>171)
for(let z=118;z<=126;z+=.1){
 assert.ok(grid.move(grid.place(182,z),-40,0).x>171)
 assert.equal(grid.place(171,z),null)
}
const north=new T.Vector3(0,.075,-1).normalize().toArray()
assert.equal(check([103,1.92,-90],north)?.area,'icbc')
ctx.change('icbc',45)
assert.equal(grid.roof(-42,275),45+ground(-42,-275))
ctx.change('icbc',false)
assert.equal(grid.roof(-42,275),-Infinity)
assert.equal(check([103,1.92,-90],north)?.area,'taoyuan')
// Check the ray above B and the lower A slab in front of the middle row.
assert.equal(check([103,1.92,-90],new T.Vector3(0,.09,-1).normalize().toArray()),null)
assert.equal(check([95,17,-552],[0,.09,-1])?.z,-647)
ctx.change('taoyuan',false)
assert.equal(check([103,1.92,-90],north),null)
ctx.change('taoyuan',true)
ctx.change('icbc',true);ctx.change('icbc',32)
assert.ok(ctx.list.filter(b=>b.wall).length>200)
const surface=ctx.root.getObjectByName('周边 · 连续地面与道路')
const verts=surface.geometry.attributes.position
for(let i=0;i<verts.count;i++)assert.ok(Math.abs(verts.getY(i)-ground(verts.getX(i),verts.getZ(i)))<.0001)
// Test centres too: a single long strip across a grade break can float
// above the asphalt even when its endpoints have the correct height.
for(let i=0;i<verts.count;i+=3){
 const [x,y,z]=['getX','getY','getZ'].map(k=>(verts[k](i)+verts[k](i+1)+verts[k](i+2))/3)
 assert.ok(Math.abs(y-ground(x,z))<.0001)
}
function paving(x,z){
 ray.set(orig.set(x,5,z),dir.set(0,-1,0))
 const [last]=ray.intersectObject(surface).sort((a,b)=>b.faceIndex-a.faceIndex)
 assert.ok(last)
 return new T.Color().fromBufferAttribute(surface.geometry.attributes.color,last.face.a).getHex()
}
for(const x of [-430,0,680]){
 ray.set(orig.set(x,5,lawnStart+35),dir.set(0,-1,0))
 assert.equal(ray.intersectObject(surface).length,0,'fogged ground covers the distant lawn')
 assert.ok(ray.intersectObject(lawn).length>0)
}
assert.equal(paving(184,0),0x696f70)
assert.equal(paving(103,southRoad.planned+4),0x696f70)
assert.equal(paving(103,southRoad.planned),0x718460)
assert.equal(paving(103,southRoad.planned+19),0x947268)
assert.equal(grid.place(54,-551),null)
for(const x of [-1243,1589]){
 assert.ok(grid.place(x,-530))
 assert.equal(grid.place(x,-551),null)
}
const spans=ctx.batches.power.children.find(m=>m.isLineSegments).geometry.attributes.position
assert.ok(spans.array.every(Number.isFinite))
const cable=ctx.batches.power.children.find(m=>m.isLineSegments)
cable.geometry.computeBoundingBox()
assert.ok(cable.geometry.boundingBox.min.x< -1200&&cable.geometry.boundingBox.max.x>1500)
assert.ok(cable.material.transparent&&cable.material.opacity<=.6&&!cable.material.depthWrite)
assert.ok(spans.getY(28)<(spans.getY(0)+spans.getY(55))*.5-3)
assert.equal(ctx.batches.power.steel.userData.rows.length,ctx.batches.power.steel.count)
const mall=ctx.buildings.filter(b=>b.area==='mall')
assert.ok(new Set(mall.map(b=>b.h)).size>=8)
for(const b of mall.filter(b=>b.bottom&&b.h>25)){
   const podium=mall.find(p=>p.x===b.x&&p.z===b.z&&!p.bottom)
   assert.ok(podium.w>b.w&&podium.d>b.d&&Math.abs(podium.top-b.base)<1e-6)
}
ctx.change('power',false)
assert.ok(grid.place(54,-551))
ctx.change('power',true);ctx.change('power',42)
assert.equal(grid.roof(54,-551),ground(54,551)+42)
ctx.change('power',36)
for(let j=0;j<2;j++){
 ctx.change('currentRoad',true)
 assert.equal(paving(103,586),0x696f70)
 assert.notEqual(paving(103,southRoad.planned+4),0x696f70)
 ctx.change('currentRoad',false)
 assert.equal(paving(103,southRoad.planned+4),0x696f70)
}
const {streets}=await import('../public/district/streets.mjs')
// Fences use the same spans in both viewers. Check the complete swept
// widths, both road modes, the 7.4 m access lanes and all gate openings.
{
 const {westDrives}=await import('../public/district/xisanqi.mjs')
 const {barriers,gates,spans}=ctx.fences
 const overlaps=(a,b)=>[a,b].every(k=>[[k.c,-k.s],[k.s,k.c]].every(([u,v])=>{
    const half=t=>(t.w*Math.abs(t.c*u-t.s*v)+t.d*Math.abs(t.s*u+t.c*v))/2
    return Math.abs((a.x-b.x)*u+(a.z-b.z)*v)<half(a)+half(b)-.001
 }))
 const lanes=[...streets(false),...streets(true)].map(a=>({
    x:a.x+a.c*a.d/2,z:a.z+a.s*a.d/2,c:a.c,s:-a.s,w:a.d,d:a.w
 }))
 for(const [x,z,r,b] of westDrives){
    const w=Math.hypot(r-x,b-z)
    lanes.push({x:(x+r)/2,z:(z+b)/2,c:(r-x)/w,s:(z-b)/w,w,d:7.4})
 }
 const moonGates=gates.filter(g=>g.area==='moon'&&g.kind==='main')
 assert.deepEqual(moonGates.map(g=>[g.x,g.z]),[[422,-163],[302,101]])
 for(const g of moonGates)for(let offset=-14;offset<=10;offset++)
    assert.ok(grid.place(g.x,-g.z-offset),'奥海明月南门通道 '+g.z+' '+offset)
 const entrance=gates.find(b=>b.area==='silicon'&&b.kind==='main')
 assert.equal(entrance.x,-165.674)
 for(let z=-416;z>=-463;z--)assert.ok(grid.place(entrance.x,-z),'硅谷南门轴线')
 const court=ctx.buildings.filter(b=>/^程远(大厦|南|北)/.test(b.id))
 assert.equal(court.length,4)
 for(const b of court.slice(1))assert.ok(court.some(a=>a!==b&&overlaps(a,b)),b.id+' 脱离主体')
 const byArea=new Set(spans.map(t=>t.area))
 assert.equal(byArea.size,16)
 assert.ok(!byArea.has('mall')&&!byArea.has('icbc'))
 assert.equal(new Set(spans.map(t=>t.finish)).size,Object.keys(sections).length)
 for(const t of barriers){
    if(t.overhead)continue
    assert.equal(grid.place(t.x,-t.z),null,'wall '+t.area)
    assert.ok(!lanes.some(a=>overlaps(a,t)),'road blocked '+t.area)
    for(const a of ctx.buildings){
       if(a.bottom||a.finish==='pier'&&t.area==='maple')continue
       assert.ok(!overlaps(a,t),'building crossed '+t.area+' '+a.id)
    }
 }
 for(const {x,z,c,s,area} of gates)for(const j of [-.8,0,.8]){
    const start=grid.place(x+c*j-3*s,-z+s*j+3*c)
    assert.ok(start,area)
    grid.move(start,6*s,-6*c)
    assert.ok(Math.hypot(start.x-x-c*j-3*s,start.y+z-s*j+3*c)<.01,area+' entrance '+x+' '+z)
 }
 // Jinyu II's four garden approaches and I's open forecourt.
 for(const [x,z,u,v] of [[-1357,-210,4,0],[-1145,-224,4,0],[-1293,-282,0,4],
                         [-1241,-278,0,4],[-1280,-106,0,4],[-1165,-405,4,0]]){
    const p=grid.move(grid.place(x-u,-z+v),2*u,-2*v)
    assert.ok(Math.hypot(p.x-x-u,p.y+z+v)<.01,'open garden path '+x+' '+z)
 }
 const lobby=grid.move(grid.place(-166,-23),-35,0)
 assert.ok(Math.abs(lobby.x+201)<.001)
 assert.ok(grid.roof(-188,-23)>6)
 const batch=ctx.root.getObjectByName('街区 · 墙身与门廊')
 const bars=ctx.root.getObjectByName('街区 · 通透金属竖栏')
 const total=batch.count
 const wall=spans.find(t=>t.area==='taoyuan'&&t.w>30&&t.x>200)
 ctx.facadeDetail(new T.Vector3(wall.x,1,wall.z))
 const n=bars.count
 assert.ok(n>0&&n<bars.instanceMatrix.count)
 ctx.change(wall.area,false)
 assert.ok(grid.place(wall.x,-wall.z)&&batch.count<total&&bars.count<n)
 ctx.change(wall.area,true)
 assert.ok(!grid.place(wall.x,-wall.z)&&batch.count===total&&bars.count===n)
 ctx.facadeDetail(new T.Vector3(0,520,0))
 assert.ok(!bars.visible&&bars.count===0)
 report.boundaries={layers:byArea.size,openings:gates.length,runs:spans.length,metres:Math.round(spans.reduce((l,a)=>l+a.w,0))}
}
// The north footway in front of the short yellow slabs was missing its
// whole row. Check all four actual rows there, not just a citywide total.
{
 const planting=ctx.root.getObjectByName('周边 · 示意树冠').userData
 const avenue=streets(false).filter(a=>a.axis==='east'||a.axis==='xindu')
 const planes=[]
 let islands=0
 for(const [x,z,r] of ctx.trunks){
   for(const a of avenue){
     const u=(x-a.x)*a.c+(z-a.z)*a.s
     const off=Math.abs((z-a.z)*a.c-(x-a.x)*a.s)
     if(u<0||u>a.d||off>a.w/2)continue
     if(a.axis==='xindu'){
        assert.equal(r,.53,'新都路行道树')
        assert.ok(Math.abs(off-a.r-a.tree/2)<.001)
        planes.push([x,z,11.55])
     }else if(off<a.r){
        assert.ok(Math.abs(off-a.motor-a.island/2)<.001,'主辅路分隔带')
        islands++
     }else assert.ok(Math.abs(off-a.r-1.1)<.001,'建材城东路人行道树列')
     assert.equal(grid.place(x,-z),null)
     break
   }
 }
 assert.equal(islands,planting.separators)
 assert.equal(planes.length,planting.planes)
 assert.ok(planes.length>200&&islands>540)
 for(const offset of [-17.1,-9,9,17.1]){
   const row=ctx.trunks.filter(([x,z])=>x> -385&&x< -189&&Math.abs(z+402-offset)<.001)
     .map(([x])=>x).sort((a,b)=>a-b)
   assert.ok(row.length>23&&row[0]< -375&&row.at(-1)> -200)
   const entries=offset===-17.1?[-308,-233]:offset===17.1?[-335]:[]
   assert.ok(row.every((x,i)=>!i||x-row[i-1]<8||
     // The 11 m Keshi driveway plus its two side clearances can remove
     // two 6.65 m planting positions. Other breaks are still one tree wide.
     (entries.some(door=>row[i-1]<door&&door<x&&x-row[i-1]<(door===-335?20:14)))))
 }
 for(const x of [-165.674,187.235,475])
   for(let z=-422;z<=-382;z+=.5)assert.ok(grid.place(x,-z),'路口被树干堵住')
 const {planeAvenue}=await import('../public/district/plane-trees.js')
 const grove=new T.Group(),shift=planeAvenue(grove,planes)
 assert.equal(grove.children.length,1)
 for(const eye of [new T.Vector3(-674,2.79,-749),new T.Vector3(-523,26,-736),null]){
   shift(eye)
   const [far,mid,mc,near,nc]=grove.children
   assert.equal(far.count+mid.count+near.count,planes.length)
   assert.equal(near.count,nc.count);assert.equal(mid.count,mc.count)
   assert.equal(near.visible,!!eye)
   for(const m of grove.children){
      assert.ok(m.instanceMatrix.array.every(Number.isFinite))
      for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
      if(m.name.endsWith('树冠')){
        m.geometry.computeBoundingBox()
        assert.ok(m.geometry.boundingBox.min.y>4.5)
      }
   }
 }
}
for(const current of [true,false]){
 for(const a of streets(current)){
   // Separating-axis check on the whole right of way, including footways.
   // Elevated track spans are allowed above it, but not station staircases.
   for(const b of ctx.buildings)if(!b.bottom){
     const x=b.x-a.x-a.c*a.d/2,z=b.z-a.z-a.s*a.d/2
     const clear=[[a.c,a.s],[-a.s,a.c],[b.c,-b.s],[b.s,b.c]].some(([u,v])=>{
       const street=a.d*Math.abs(a.c*u+a.s*v)+a.w*Math.abs(a.c*v-a.s*u)
       const building=b.w*Math.abs(b.c*u-b.s*v)+b.d*Math.abs(b.s*u+b.c*v)
       return 2*Math.abs(u*x+v*z)>=street+building-.01
     })
     assert.ok(clear,'道路与建筑冲突 '+(a.axis??a.x)+' '+b.id)
   }
   assert.ok(a.walk>=2&&a.lanes.every(w=>w>=3.25&&w<=4))
   assert.equal(a.median+2*(a.motor+a.island+a.cycle+a.tree+a.walk),a.w)
   if(a.axis==='middle')assert.deepEqual([a.median,a.motor,a.lanes.length,a.w],[6,11,3,45])
   if(a.axis==='station')assert.deepEqual([a.median,a.motor,a.lanes.length,a.w],current?[0,3.5,1,16]:[0,11.5,3,45])
   if(a.axis==='east')assert.deepEqual([a.median,a.motor,a.lanes.length,a.w],[0,8,2,41])
 }
}
assert.equal(paving(783,250),0x696f70)
assert.equal(paving(783+12,250),0x718460)
ctx.change('currentRoad',true)
assert.notEqual(paving(783+12,250),0x718460)
ctx.change('currentRoad',false)
assert.equal(paving(318,-396),0x696f70)
assert.equal(paving(318,-393),0x718460)
assert.equal(paving(318,-389),0x858782)
assert.equal(paving(318,-384),0xcec9b9)
assert.equal(paving(318,-402),0x696f70)
assert.notEqual(paving(318,-350),0x696f70)
assert.equal(check([320,2,-325],[0,.05,-1])?.area,'huahong')
ctx.change('huahong',false)
assert.ok(grid.place(320,339))
assert.equal(check([320,2,-325],[0,.05,-1])?.area,'taoyuan')
ctx.change('taoyuan',false)
assert.equal(check([320,2,-325],[0,.05,-1]),null)
ctx.change('taoyuan',true)
ctx.change('huahong',true)
assert.equal(grid.place(320,339),null)
for(let x=-150;x<=170;x+=5)assert.notEqual(paving(x,-148),0x696f70)
for(const [x,y,dx,dy] of [[171,-34,0,-84],[-157,23,-80,0],[0,-107,0,-90],[187,219,0,-669],[-185,-120,470,0]]){
 const p=grid.move(grid.place(x,y),dx,dy)
 assert.ok(Math.hypot(p.x-x-dx,p.y-y-dy)<.001)
 assert.equal(p.z,ground(p.x,-p.y))
}
const blocked=grid.move(grid.place(83,80),0,113)
assert.ok(blocked.y>=185.45&&blocked.y<=185.63)
for(const [key,side,height] of [['eastGrade','东侧',5],['westGrade','西侧',1.7]]){
 const [,x,z]=stops[key]
 assert.equal(frontage(x,z),side)
 assert.ok(Math.abs(deck-grid.place(x,-z).z-height)<.001)
}
assert.equal(frontage(187,-90),'')
let prev=Infinity
for(let x=-155;x<=152;x++){
 const p=grid.place(x,-121)
 assert.equal(frontage(x,121),'南侧')
 assert.ok(p.z<=prev&&p.z>=prev-.02||x===-155)
 prev=p.z
}
const across=grid.place(-157,29)
grid.move(across,27,0);assert.ok(across.x>-130.01&&across.z>=2.69)
const main=ctx.buildings.find(b=>b.area==='icbc'&&b.id==='主楼')
assert.deepEqual([main.w,main.d,main.h],[208,28,32])
assert.equal(areas.moon.tone,0x41454b)
assert.ok(!ctx.root.getObjectByName('东门 · 前庭接步'))
// Keep each glass passage usable and the central bronze pair closed. Approach
// from the east stop, turn behind the leaf and reach the corresponding garden exit.
for(const s of [-1,1]){
 const p=grid.place(153.5,-3.0111)
 for(const [x,u] of [[153.5,3.78],[142.46,3.78],[142.46,7.78],[134.8,7.78]]){
   const y=-3.0111-u*s
   grid.move(p,x-p.x,y-p.y)
   assert.ok(Math.hypot(p.x-x,p.y-y,p.z-threshold)<.013,JSON.stringify({x,y,p}))
 }
 assert.ok(grid.place(147,-3.0111-s*3.95))
 assert.ok(grid.place(147,-3.0111-s*4.44))
 assert.equal(grid.place(147,-3.0111-s*5.43),null)
 assert.equal(grid.place(147,-3.0111-s*6.6),null)
 assert.equal(grid.place(164.1,-3.0111-s*7.25),null)
}
assert.equal(grid.place(147,-3.0111),null)
assert.equal(grid.place(142.49,-15.14),null)
{
 const {eastEntry,sideDoors}=await import('../public/tour/east-entry.js')
 const {springCenters,streetCenters,gateFountain}=await import('../public/tour/gate-fountain.js')
 const {splitSurface}=await import('../public/tour/pond-mirror.js')
 const site=new T.Group(),mat=new T.MeshStandardMaterial({name:'浅水'})
 const old=new T.Mesh(new T.PlaneGeometry(),mat)
 old.name='东主门｜迎宾前庭 · 浅水';site.add(old)
 const entry=eastEntry(site)
 assert.equal(old.parent,null)
 for(const o of entry.children){
   assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),o.name)
   assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite),o.name)
 }
 const panels=entry.children.filter(o=>o.userData.navigation_surface==='water').flatMap(splitSurface)
 assert.equal(panels.length,3)
 const front=panels.find(p=>p.obj.userData.springRow)
 const [inner,back]=panels.filter(p=>!p.obj.userData.springRow).sort((a,b)=>a.box.min.x-b.box.min.x)
 assert.ok(inner.box.max.x<160.2&&back.box.min.x>160.7&&front.h>inner.h&&inner.h>back.h)
 assert.ok(inner.box.containsBox(new T.Box3().copy(front.box).translate(new T.Vector3(0,inner.box.min.y-front.box.min.y,0))))
 const hitAt=(o,x,z)=>new T.Raycaster(new T.Vector3(x,3,z),new T.Vector3(0,-1,0)).intersectObject(o).length>0
 assert.equal(springCenters.length,5)
 assert.equal(new Set(springCenters.map(c=>c.x)).size,1)
 assert.equal(new Set(springCenters.map(c=>c.y)).size,5)
 for(const {x,y} of springCenters){
   assert.ok(hitAt(front.obj,x,y)&&!hitAt(back.obj,x,y))
   assert.equal(grid.place(x,-y),null)
 }
 assert.equal(streetCenters.length,10)
 for(const {x,y} of streetCenters){
   assert.ok(hitAt(back.obj,x,y)&&!hitAt(inner.obj,x,y))
   assert.equal(grid.place(x,-y),null)
 }
 const fountains=new T.Group()
 gateFountain(fountains,{dataset:{}},{time:{value:0},night:{value:0}})
 assert.equal(fountains.children.length,2)
 for(const o of fountains.children){
   const pos=o.geometry.attributes.position
   for(let i=0;i<pos.count;i++){
     const v=new T.Vector3().fromBufferAttribute(pos,i)
     assert.ok(o.geometry.boundingSphere.containsPoint(v))
     assert.ok(v.y>=(v.x>161?back.h:front.h)-.011)
   }
 }
 const update=sideDoors(entry),axis=3.0111
 for(const sign of [-1,1]){
    assert.ok(hitAt(back.obj,163,axis+sign*12.4))
    assert.ok(!hitAt(back.obj,163+sign*2,axis)&&hitAt(back.obj,163+sign*2,axis+4))
    for(let j=-12;j<=12;j++)assert.ok(hitAt(back.obj,163,axis+j))
    assert.ok(!hitAt(back.obj,161.32,axis+sign*12.4))
    assert.ok(hitAt(inner.obj,157.92,axis+sign*5.1))
    assert.ok(!hitAt(inner.obj,156.13,axis+sign*5.1))
    const leaves=entry.children.filter(o=>o.userData.hinge?.side===sign)
    assert.equal(new Set(leaves.map(o=>o.userData.hinge.end)).size,2)
    const pos=new T.Vector3(147.4,threshold+1.66,axis+sign*4.27)
    update(pos,.1,true)
    assert.ok(leaves.every(o=>o.rotation.y*sign*o.userData.hinge.end< -1.5))
    for(let i=0;i<15;i++)update(pos,.1,false)
    assert.ok(leaves.every(o=>!o.rotation.y))
    const walk=grid.place(152.15,-pos.z)
    grid.move(walk,-9.6,0)
    assert.ok(Math.abs(walk.x-142.55)<.01)
 }
 const {gardenCraft}=await import('../public/tour/garden-craft.js')
 const court=new T.Group(),slope=new T.InstancedMesh(new T.DodecahedronGeometry(1,1),mat,1)
 slope.setMatrixAt(0,new T.Matrix4().makeTranslation(85,-4,15));court.add(slope);site.add(court)
 const stage={dataset:{}},accents=gardenCraft(site,court,entry,stage)
 assert.ok(Number(stage.dataset.gardenAccents)>800)
 assert.ok(slope.geometry.attributes.normal.array.every(Number.isFinite))
 const eyes=new T.PerspectiveCamera(48,1,.1,1000)
 eyes.position.set(85,0,14);accents(eyes,false)
 const grass=site.children.filter(o=>o.name.startsWith('林下 · '))
 assert.ok(grass.some(o=>o.visible))
 eyes.position.set(0,320,0);accents(eyes,false)
 assert.ok(grass.every(o=>!o.visible))
 report.eastEntry={jets:springCenters.length,streetJets:streetCenters.length,waterLevels:panels.map(p=>p.h),sideDoors:2,leaves:4}
}
// The sloping plan of the forecourt wraps around the fountain on flat stone.
const approach=grid.place(174,-32)
for(const [tx,ty] of [[172.2,-32],[153.5,-20],[153.5,4.77],[134.8,4.77]]){
 const dx=tx-approach.x,dy=ty-approach.y,n=Math.ceil(Math.hypot(dx,dy)/.12)
 for(let i=0;i<n;i++){
    grid.move(approach,dx/n,dy/n)
    assert.ok(Math.abs(approach.z-threshold)<.012,JSON.stringify(approach))
 }
 assert.ok(Math.hypot(approach.x-tx,approach.y-ty)<.001)
}
for(const y of [4.77,-10.79]){
 const feet=grid.place(153.5,y)
 for(let i=0;i<96;i++){
    grid.move(feet,-.2,0)
    assert.ok(Math.abs(feet.z-threshold)<.012,JSON.stringify(feet))
 }
 assert.ok(Math.abs(feet.x-134.3)<.001,JSON.stringify(feet))
}
// Follow the same collision rules as a pedestrian from the portal, over
// the pond bridge and up the flower steps. Exclude any route outside the court.
const passage=grid.place(134.8,4.77)
const queueGate=[passage],visited=new Set([passage.k])
for(let i=0;i<queueGate.length;i++){
 const curr=queueGate[i]
 for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){
    const next=grid.move({...curr},dx*core.spacing,dy*core.spacing)
    if(next.x<109||next.x>136||next.y< -7||next.y>12||visited.has(next.k))continue
    if(Math.abs(next.x-curr.x-dx*core.spacing)+Math.abs(next.y-curr.y-dy*core.spacing)>.001)continue
    visited.add(next.k);queueGate.push(next)
 }
}
const stopsInGate=JSON.parse(read('walk-stops.json'))
for(const id of ['flowerFoot','flowerTop'])assert.ok(visited.has(grid.place(...stopsInGate[id].xy).k),id)
assert.ok(Math.abs(grid.place(...stopsInGate.flowerTop.xy).z-threshold-5)<.07)
const layout=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)))
// Check the geometry independently of the walking surface.
for(const name of ['东门外｜入口广场','东门外｜门前平铺石','东主门｜门廊铺装','下沉水庭｜入庭石坪']){
 const slabs=layout.nodes.filter(o=>o.mesh!=null&&o.name.startsWith(name+' · '))
 assert.ok(slabs.length,name)
 for(const o of slabs)for(const prim of layout.meshes[o.mesh].primitives){
    const top=layout.accessors[prim.attributes.POSITION].max[1]
    assert.ok(Math.abs(top-threshold)<.01,name+' '+top)
 }
}
const maple=layout.nodes.find(o=>o.extras?.planting_zone==='下沉水庭｜层叠乔木'&&o.translation[2]>24&&o.translation[0]>110)
assert.ok(Math.abs(maple.translation[1]-2.70)<.025)
const canopy=layout.nodes.find(o=>o.extras?.planting_zone==='下沉水庭｜叠水亭')
assert.ok(Math.abs(canopy.translation[1]-threshold-2.9)<.01)
// Validate the shared bank against both packed meshes. Read only positions
// and indices, without decoding the estate's images or plant texture atlases.
const {finishCourt}=await import('../public/district/court.js')
// Run the cut list against the release, including the original double-sided
// topology. Check that partial quads retain UV coordinates and AO precision.
const {cutGeometry}=await import('../public/tour/facade-seams.js')
function checkSeams(doc,attr){
 const plans=JSON.parse(gunzipSync(read('facade-seams.bin')))
 const ids=new Set(),seen=new Set()
 let clipped=0,returns=0
 for(const [mesh,prim,len,rows] of plans){
    const key=mesh+'/'+prim
    assert.ok(!seen.has(key))
    seen.add(key)
    const m=doc.meshes[mesh],p=m.primitives[prim],mat=doc.materials[p.material]
    assert.ok(mat.doubleSided&&(!mat.alphaMode||mat.alphaMode==='OPAQUE'))
    ids.add(+m.name.slice(1,3))
    const g=new T.BufferGeometry().setAttribute('position',attr(p.attributes.POSITION)).setIndex(attr(p.indices))
    assert.equal(g.index.count,len)
    const cleaned=cutGeometry(g,rows)
    let cursor=0,expected=len
    for(const [off,...parts] of rows){
       assert.ok(off%6===0&&off>=cursor&&off+6<=len&&parts.length%4===0)
       cursor=off+6
       let area=0
       for(let j=0;j<parts.length;j+=4){
          const [x,y,u,v]=parts.slice(j,j+4)
          assert.ok(0<=x&&x<u&&u<=1&&0<=y&&y<v&&v<=1)
          area+=(u-x)*(v-y)
       }
       assert.ok(area<1)
       clipped++
       if(m.name.includes('核心筒|窗洞墙面')&&mat.name.includes('窗洞内折')&&parts.length)returns++
       expected+=6*(parts.length/4-1)
    }
    assert.equal(cleaned?.index.count||0,expected)
    if(cleaned){
       const n=cleaned.attributes.position.count
       for(const i of cleaned.index.array)if(i>=n)assert.fail('立面网格越界 '+key)
    }
 }
 assert.equal(ids.size,21)
 assert.ok(returns>=530)
 report.seams={towers:ids.size,clipped,returns}
}
{
 const g=new T.BufferGeometry()
 g.setIndex([0,1,2,0,2,3])
 g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,4,0,0,4,2,0,0,2,0],3))
 g.setAttribute('surfaceUV',new T.Uint16BufferAttribute([0,0,65535,0,65535,65535,0,65535],2,true))
 g.setAttribute('surfaceVisibility',new T.Uint8BufferAttribute([0,255,255,0],1,true))
 const cut=cutGeometry(g,[[0,0,0,.25,1,.75,0,1,1]])
 assert.equal(cut.index.count,12)
 assert.equal(cut.attributes.position.getX(5),1)
 assert.equal(cut.attributes.position.getX(8),3)
 assert.ok(cut.attributes.surfaceUV.normalized&&cut.attributes.surfaceVisibility.normalized)
 assert.equal(cut.attributes.surfaceUV.array[10],16384)
 assert.equal(cut.attributes.surfaceVisibility.array[8],191)
 assert.equal(g.attributes.position.count,4)
 assert.equal(cutGeometry(g,[[0]]),null)
 assert.throws(()=>cutGeometry(g,[[3]]))
}

// No visibility leak into picking or shadows. A distant box that projects
// even partially above, below or beside the wall must not be rejected.
{
 const {towerVisibility}=await import('../public/tour/tower-visibility.js')
 for(const angle of [0,.22]){
    const camera=new T.PerspectiveCamera(72,2,.1,500)
    const rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle)
    const wall={id:1,position:[0,0],angle,base:3,floor_height:3,floor_bays:[{width:24,x:0,north:5,south:-5,floors:6}]}
    const roots=new Map()
    for(const [id,x,y,z] of [[1,0,12,0],[2,0,12,-18],[3,21,12,-18],[4,0,29,-18],[5,0,1,-18],[6,0,12,8]]){
       const m=new T.Mesh(new T.BoxGeometry(3,4,2))
       m.position.set(x,y,z).applyQuaternion(rot);m.quaternion.copy(rot)
       m.updateMatrixWorld()
       roots.set(id,m)
    }
    const pass=towerVisibility(roots,[wall])
    camera.position.set(0,12,20).applyQuaternion(rot);camera.lookAt(0,12,0)
    pass.cull(camera)
    for(const [id,r] of roots)assert.equal(r.visible,id!==2,'遮挡 '+id+' '+angle)
    pass.restore()
    for(const r of roots.values())assert.ok(r.visible)
 }
}

function checkBank(blob,merged){
 const end=20+blob.readUInt32LE(12),doc=JSON.parse(blob.subarray(20,end))
 function attr(id){
    const a=doc.accessors[id],v=doc.bufferViews[a.bufferView]
    const C=({5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType]
    const n=a.type==='VEC3'?3:1
    const u=new C(blob.buffer,blob.byteOffset+end+8+(v.byteOffset||0)+(a.byteOffset||0),a.count*n)
    return new T.BufferAttribute(u,n)
 }
 if(!merged)checkSeams(doc,attr)
 const root=new T.Group()
 let path,pool
 for(const o of doc.nodes){
    if(o.mesh===undefined||o.translation||o.extras?.block||o.extras?.proto)continue
    for(const p of doc.meshes[o.mesh].primitives){
       const material=doc.materials[p.material].name
       const a=doc.accessors[p.attributes.POSITION]
       if(!['浅石基座','园径错缝花岗石','园路浅色石板','庭墙｜暖灰荔面石','水庭池面细波'].includes(material)||a.min[1]>.2)continue
       const g=new T.BufferGeometry().setAttribute('position',attr(p.attributes.POSITION)).setIndex(attr(p.indices))
       g.computeBoundingBox()
       const obj=new T.Mesh(g,new T.MeshStandardMaterial())
       obj.name=o.name||'';obj.material.name=material
       root.add(obj)
       if(material==='园径错缝花岗石'&&a.count===25&&a.min[1]<-4)path=obj
       if(material==='水庭池面细波'&&Math.abs(a.min[0]-79.26)<.01)pool=obj
    }
 }
 const details=finishCourt(root,merged)
 assert.ok(details.children.some(m=>m.isInstancedMesh&&m.count>150))
 assert.ok(root.children.filter(o=>o.material.name==='抬板 · 白石分缝').length>=3)
 assert.equal(path.material.name,'南岸 · 石桥与拼石平台')
 for(const [x,z,decking] of [[89,20.4,false],[96,20.6,false],[94,16.9,false],[94,18,true],[81,15,true],[103,15,true],[103,17,true],[87,13.6,true],[98,15.2,true]]){
   ray.set(orig.set(x,1,z),dir.set(0,-1,0))
   const [hit]=ray.intersectObject(path)
   assert.equal(!!hit,decking,[x,z])
   if(!decking||x===94)assert.ok(ray.intersectObject(pool).some(h=>Math.abs(h.point.y+4.455)<.002))
 }
}
checkBank(unpack('guanxi.glb'),false)
// Exercise the exact packed apartment geometry shipped with the tour.
function apartmentPark(){
 const data=gunzipSync(read('../a3/park.bin')),end=4+data.readUInt32LE(0)
 const {size,chunks,own}=JSON.parse(data.subarray(4,end))
 const out=Buffer.alloc(size)
 function copy(blob,spans){
   for(const [src,dst,n] of spans){
     assert.ok(src>=0&&dst>=0&&n>0&&src+n<=blob.length&&dst+n<=out.length)
     blob.copy(out,dst,src,src+n)
   }
 }
 copy(data.subarray(end),own)
 for(const [file,spans] of Object.entries(chunks))copy(gunzipSync(read('assets/'+file)),spans)
 assert.equal(out.readUInt32LE(8),size)
 return out
}
checkBank(apartmentPark(),true)
const startBank=grid.place(103.1,-18.05)
assert.ok(startBank.z< -4.1)
grid.move(startBank,-22,0)
assert.ok(Math.abs(startBank.x-81.1)<.001&&startBank.z< -4.1)
// From the bridge, turn into each glazed wing and trace the return route
// from the pavilion stairs without dropping onto either water plane.
for(const [x,y] of [[80.6,-18.05],[80.6,-15.72],[75.50,-15.72],[80.6,-15.72],[80.6,-23.15],[80.6,-18.05],[103.1,-18.05],[103.1,-20.4],[107.9,-20.4],[107.9,-22.2],[117.9,-22.2]]){
 grid.move(startBank,x-startBank.x,y-startBank.y)
 assert.ok(Math.abs(startBank.x-x)+Math.abs(startBank.y-y)<.002,JSON.stringify(startBank))
}
assert.ok(startBank.z>-3.0)
for(const y of [30,-28,-56])assert.equal(grid.place(152.82,y,0)?.z<2.5,false)
const lookout=grid.place(103.1,-18.05)
grid.move(lookout,0,7)
assert.ok(Math.abs(lookout.y+14.72)<.05)
for(const [x,z] of [[89,20.4],[96,20.6],[94,16.9],[94,18.74],[87,14.5],[98,16],[85,20],[99,20]])assert.equal(grid.place(x,-z,-4.15),null)
for(const [area,count] of [['forest',24],['luxin',20],['taoyuan',15],['silicon',28]]){
  const list=ctx.buildings.filter(b=>b.area===area&&b.f>=5)
  assert.equal(list.length,count,area)
  for(const b of list){
    assert.equal(check([b.x,ground(b.x,b.z)+2,b.z+b.d/2+2],[0,.09,-1]),b)
    assert.ok(b.x>485||b.z< -420)
  }
  ctx.change(area,false)
  const b=list[0]
  assert.ok(grid.place(b.x,-b.z))
  ctx.change(area,true)
  report.buildings[area]=count;report.count+=count
}
const heights=letter=>ctx.buildings.filter(b=>b.area==='taoyuan'&&b.id.startsWith(letter+' 区')).map(b=>b.f).sort((a,b)=>a-b)
assert.deepEqual(heights('A'),[6,9,11,20,20])
const taoSlabs=ctx.buildings.filter(b=>b.area==='taoyuan'&&b.id.startsWith('A 区 · 板楼')).sort((a,b)=>b.z-a.z)
assert.deepEqual(taoSlabs.map(b=>b.f),[6,11,9])
for(const b of taoSlabs)assert.ok(Math.abs(b.top-ground(b.x,b.z)-(b.f*2.94+.8))<.001)
assert.deepEqual(heights('C'),[18,18,18,20,20,20,21,21])
assert.ok(grid.place(336,453))
const cFront=ctx.buildings.filter(b=>b.area==='taoyuan'&&b.id.startsWith('C 区')&&b.z> -480)
assert.deepEqual(cFront.map(b=>b.x),[254,415])
assert.equal(check([336,9,-431],[0,.05,-1])?.z,-505)
const taoB=ctx.buildings.filter(b=>b.area==='taoyuan'&&b.id.startsWith('B 区'))
assert.equal(taoB.length,2)
assert.ok(taoB.every(b=>b.w>105&&b.w<120&&b.f>=11&&b.f<=12))
assert.ok(Math.abs(taoB[0].z-taoB[1].z)>60)
assert.equal(ctx.buildings.filter(b=>b.area==='taoyuan'&&b.id.startsWith('幼儿园')).length,3)
assert.ok(ctx.buildings.filter(b=>b.area==='silicon'&&b.x> -180).length>=16)
const hall=ctx.buildings.find(b=>b.area==='metro'&&b.id==='站厅')
assert.ok(grid.place(hall.x,-hall.z)&&hall.bottom>5)
assert.ok(grid.place(774,510))
assert.equal(grid.roof(hall.x,-hall.z),hall.top)
assert.equal(check([hall.x,hall.base-1,hall.z],[0,1,0]),hall)
ctx.change('metro',false)
assert.equal(grid.roof(hall.x,-hall.z),-Infinity)
ctx.change('metro',true)
report.gate={court:passage.z,deck,connected:visited.size}
// Check connectivity from the east gate, including building and tree collisions.
let p=grid.place(153.5,-3)
grid.move(p,0,-27);grid.move(p,33.5,0);assert.ok(Math.hypot(p.x-187,p.y+30)<.001)
const [left,low,right,high]=grid.bounds
const w=right-left+1,h=high-low+1,N=w*h,seen=new Uint8Array(N),queue=new Uint32Array(N)
const index=(x,y)=>Math.round(x-left)+w*Math.round(y-low)
const start=index(187,-30)
queue[0]=start;seen[start]=1
let n=1,remaining=new Set(Object.values(stops).map(([,x,z])=>index(x,-z)))
for(let i=0;i<n&&remaining.size;i++){
 const a=queue[i],x=a%w+left,y=Math.floor(a/w)+low
 remaining.delete(a)
 if(x===left||x===right||y===low||y===high)continue
 for(const v of [1,-1,w,-w]){
  const b=a+v
  if(seen[b])continue
  const dx=v%w,dy=Math.trunc(v/w)
  const q=grid.place(x+dx,y+dy)
  if(q?.k!==-1){seen[b]=2;continue}
  const next=grid.move({x,y,z:ground(x,-y),k:-1},dx,dy)
  if(Math.hypot(next.x-q.x,next.y-q.y)>.001)continue
  seen[b]=1;queue[n++]=b
 }
}
assert.equal(remaining.size,0)
report.walk={destinations:Object.keys(stops).length,connectedSamples:n,streetTrees:trunks.length}
console.log(report)

// LOD buffers always index the original glTF vertices. A repeated build
// must not keep appending indices or silently coarsen the near ranges.
const metadata=JSON.parse(read('garden-indices.json'))
const indices=read('garden-indices.bin')
for(const {vertices,layers} of Object.values(metadata)){
 assert.equal(layers.length,4)
 let prev=Infinity
 for(const {offset,n} of layers){
   assert.ok(n>0&&n%3===0&&n<prev&&4*(offset+n)<=indices.length)
   for(let i=offset;i<offset+n;i++)assert.ok(indices.readUInt32LE(i*4)<vertices)
   prev=n
 }
}
const {batchTowers}=await import('../public/tour/scene-detail.js')
const root=new T.Group(),mat=new T.MeshStandardMaterial()
for(let i=0;i<4;i++){
 const g=new T.PlaneGeometry()
 g.setAttribute('surfaceVisibility',new T.BufferAttribute(new Uint8Array(4).fill(i),1,true))
 const mesh=new T.Mesh(g,mat)
 mesh.name='B01|墙'+i;mesh.castShadow=i===3
 root.add(mesh)
}
root.updateMatrixWorld()
assert.equal(batchTowers(new Map([[1,root]])),2)
assert.equal(root.children.length,2)
const merged=root.children[0].geometry
assert.deepEqual([...merged.attributes.surfaceVisibility.array],[0,0,0,0,1,1,1,1,2,2,2,2])
assert.ok(merged.attributes.surfaceVisibility.normalized)
assert.equal(Math.max(...merged.index.array),11)
assert.equal(merged.index.count,18)

// Index offsets refer to the packaged glTF, never to new hand-authored positions.
{
 const buf=read('feature-indices.bin'),end=buf.readUInt32LE(0)
 const features=JSON.parse(buf.subarray(4,end))
 assert.equal(Object.keys(features).length,5)
 let count=0
 for(const [vertices,{n,offset}] of Object.entries(features)){
    assert.equal(n%3,0)
    for(let i=offset;i<offset+n;i++)assert.ok(buf.readUInt32LE(end+i*4)<+vertices)
    count+=n
 }
 assert.equal(end+4*count,buf.length)
 const {distanceDetail}=await import('../public/tour/garden-lod.js')
 const root=new T.Group(),b=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),3)
 for(const [i,x] of [0,22,260].entries())b.setMatrixAt(i,new T.Matrix4().makeTranslation(x,0,0))
 root.add(b)
 const camera=new T.PerspectiveCamera(48,1,.1,1000),levels=Array.from({length:5},()=>new T.BoxGeometry())
 const block=new T.Group()
 const wall=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial())
 const glass=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial({transparent:true}))
 const curtain=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial({name:'窗内暗衬'}))
 block.add(wall,glass,curtain)
 const swap=distanceDetail(new T.Group(),[],new Map([[5,block]]))
 const shell=block.getObjectByName('远景 · 外立面')
 assert.equal(shell.geometry.index.count,wall.geometry.index.count+glass.geometry.index.count)
 for(const [z,id,high] of [[520,0,false],[169,0,false],[161,0,true],[173,0,true],[180,0,false],[510,5,true],[510,0,false]]){
    camera.position.z=z;swap(camera,id)
    assert.equal(shell.visible,!high)
    for(const o of [wall,glass,curtain])assert.equal(o.visible,high)
 }
 camera.position.z=0
 const detail=distanceDetail(root,[{b,levels,small:true,asset:'shrub'}],new Map())
 const counts=()=>root.children.map(m=>m.visible?m.count:0)
 camera.lookAt(22,0,0)
 detail(camera,0)
 assert.deepEqual(counts(),[1,0,1,0,1])
 camera.lookAt(-22,0,0)
 detail(camera,0)
 assert.deepEqual(counts(),[1,0,0,0,2])
 detail.mainPass(true)
 assert.deepEqual(counts(),[1,0,0,0,0])
 detail.mainPass(false)
 assert.deepEqual(counts(),[1,0,0,0,2])
 detail.reflection(true)
 assert.equal(root.children[0].geometry,levels[2])
 detail.reflection(false)
 assert.equal(root.children[0].geometry,levels[0])
 camera.lookAt(22,0,0)
 detail(camera,0)
 assert.deepEqual(counts(),[1,0,1,0,1])
 camera.position.set(260,0,0);detail(camera,0)
 assert.deepEqual(counts(),[1,0,0,0,2])
 camera.position.set(0,400,0);detail(camera,0)
 assert.deepEqual(counts(),[0,0,0,0,3])
 detail(camera,12);detail.reset();detail(camera,0)
 assert.deepEqual(counts(),[0,0,0,0,3])
}
