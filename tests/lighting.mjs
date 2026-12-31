import {registerHooks} from 'node:module'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {stacks} from '../public/a3/logic.mjs'
registerHooks({resolve(id,context,next){
    if(id==='three')return {shortCircuit:true,url:new URL('../public/tour/vendor/three.module.min.js',import.meta.url).href}
    return next(id,context)
}})
const T=await import('three')
const {floorContacts}=await import('../public/a3/contact.js')
const {windowPark,exposed,gardenControl,apartmentShell,floorOffset}=await import('../public/a3/park.js')
const plan=JSON.parse(fs.readFileSync('public/a3/layout.json'))
const buildings=JSON.parse(fs.readFileSync('public/tour/buildings.json'))
const buf=gunzipSync(fs.readFileSync('public/a3/transport.bin'))
const floor=floorContacts(plan,buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),1024*1024*4)
for(const [id,p] of Object.entries(plan.pieces))floor.place(id,{...p,turn:0})
floor.compose()
const field=floor.map.image.data
const sample=(x,z)=>field[Math.floor(z*64)*448+Math.floor(x*64)]
const before=field.slice()
assert(sample(1.95,10.68)<185)
floor.place('tea',{...plan.pieces.tea,x:3,z:5,turn:1})
floor.compose()
assert(sample(1.95,10.68)>238)
assert(sample(3,5)<185)
floor.place('tea',{...plan.pieces.tea,turn:0})
floor.compose()
assert.deepEqual(field,before)
// For every window, a small box on a ray that actually passes through
// its opening must survive. A box facing only a blank wall can be culled.
let rays=0
for(const [x,z] of Object.values(plan.stops)){
    for(const [u,v,U,V] of plan.windows)for(let j=0;j<=10;j++){
        for(const d of [1.15,3,10,70]){
            const tx=x+(u+(U-u)*j/10-x)*d,tz=z+(v+(V-v)*j/10-z)*d
            const box=new T.Box3(new T.Vector3(tx-.05,0,tz-.05),new T.Vector3(tx+.05,3,tz+.05))
            assert(exposed(box,plan.windows,x,z));rays++
        }
    }
}
assert(!exposed(new T.Box3(new T.Vector3(-4,0,9),new T.Vector3(-3,2,10)),plan.windows,2,9))
for(const sign of [1,-1]){
    const root=new T.Group(),camera=new T.PerspectiveCamera(60,1.6,.025,620)
    const props=[]
    const plane=new T.BoxGeometry(.5,.5,.5)
    plane.computeBoundingBox()
    const original=new T.MeshBasicMaterial()
    for(const block of [18,19]){
        const geo=plane.clone().translate(2*sign,1,55)
        const mesh=new T.Mesh(geo,original)
        mesh.userData={block};props.push(mesh);root.add(mesh)
    }
    for(const lod of [0,1,2]){
        const mesh=new T.Mesh(plane,new T.MeshBasicMaterial())
        mesh.userData={proto:'tree',lod,range:[17,54,0][lod]}
        if(!lod)mesh.userData.placements=[15,42,102].map(z=>[2*sign,1,z,0,0,0,1,1,1,1])
        root.add(mesh)
    }
    const park=windowPark(root,plan.windows)
    camera.position.set(2*sign,1,9);camera.lookAt(2*sign,1,55)
    const select=id=>{
        const building=buildings.find(b=>b.id===id)
        park.select(building,stacks(building,5).find(v=>v.unit===4&&v.sign===sign))
        park.frame(camera,2,9)
    }
    select(18)
    const cut=props[0].material
    assert(props.every(o=>o.visible))
    assert(cut.clipIntersection&&cut.clippingPlanes.length===4)
    assert.equal(props[1].material,original)
    assert.deepEqual(root.children.slice(2).map(m=>m.count),[1,1,1])
    select(19)
    assert(props.every(o=>o.visible))
    assert.equal(props[0].material,original)
    assert.equal(props[1].material,cut)
    camera.lookAt(2*sign,1,0);park.frame(camera,2,9)
    assert(!root.children.some(m=>m.visible))
}
// The simplified scene uses instanced floor boxes. Across all A3 stacks the cut
// must stay inside one storey, preserving every adjacent flat and both end walls
// unless the selected flat itself occupies that end.
const simple=new T.Group(),shared=new T.MeshLambertMaterial()
for(const b of buildings){
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),shared,1)
    mesh.userData.block=b.id
    simple.add(mesh)
}
const selectSimple=apartmentShell(simple)
let flats=0
for(const b of buildings)for(const bay of stacks(b)){
    selectSimple(b,bay)
    const mat=simple.children.find(o=>o.userData.block===b.id).material
    assert.equal(simple.children.filter(o=>o.material!==shared).length,1)
    const clipped=(x,y,z)=>mat.clippingPlanes.every(p=>p.distanceToPoint(new T.Vector3(x,y,z))<0)
    for(const z of [-1.1,0,12.9,14]){
        const x=3.5*bay.sign
        assert(clipped(x,1.5,z))
        assert(!clipped(x,-floorOffset-.1,z))
        assert(!clipped(x,b.floor_height-floorOffset+.1,z))
        for(const other of b.floor_bays){
            if(other.x!==bay.x)assert(!clipped(x+other.x-bay.x,1.5,z))
        }
    }
    flats+=bay.floors
}
assert.equal(shared.clippingPlanes,null)
assert(flats>370)
// A normal visit starts with the garden, even when the link specifies only a flat.
// The benchmark and an explicit simple view must avoid any background download.
const oldHistory=globalThis.history
let lastQuery
globalThis.history={replaceState(_state,_title,url){lastQuery=new URLSearchParams(url)}}
function visit(query,load=async()=>{}){
    const button={setAttribute(k,v){this[k]=v}}
    const results={loads:0,errors:0,visible:false}
    const garden=gardenControl(button,new URLSearchParams(query),{
        load(signal,progress){results.loads++;return load(signal,progress)},
        show(full){results.visible=full},
        failed(){results.errors++}
    })
    return {garden,button,results}
}
for(const query of ['', 'room=客厅窗边', 'building=18&floor=5&unit=4&flat=east', 'garden=full']){
    const {garden,button,results}=visit(query)
    assert.equal(await garden.start(),true)
    assert.equal(button['aria-pressed'],'true')
    assert.equal(await button.onclick(),false)
    assert.equal(lastQuery.get('garden'),'simple')
    assert.equal(await button.onclick(),true)
    assert.equal(lastQuery.has('garden'),false)
    assert.equal(results.loads,1)
    assert.equal(results.visible,true)
}
for(const query of ['garden=simple','bench=1&garden=full']){
    const {garden,results}=visit(query)
    assert.equal(await garden.start(),false)
    assert.equal(results.loads,0)
    assert.equal(await garden.enable(),true)
}
{
    let release,first
    const {garden,button,results}=visit('floor=8&room=主卧',async(signal,progress)=>{
        if(first)return
        first=signal
        await new Promise(resolve=>{release=resolve})
        progress(.75)
    })
    const pending=garden.start()
    await button.onclick()
    assert(first.aborted)
    assert.equal(lastQuery.get('floor'),'8')
    assert.equal(lastQuery.get('room'),'主卧')
    await button.onclick()
    release()
    assert.equal(await pending,false)
    assert.equal(button.textContent,'全区园景')
    assert.equal(results.errors,0)
}
{
    let retry=false
    const {garden,button,results}=visit('',async()=>{if(!retry)throw Error('network')})
    assert.equal(await garden.start(),false)
    assert.equal(results.errors,1)
    assert.equal(results.visible,false)
    retry=true
    assert.equal(await button.onclick(),true)
}
if(oldHistory===undefined)delete globalThis.history
else globalThis.history=oldHistory
console.log({rays,mirror:'pass',host:'pass',lod:'pass',contact:'pass',garden:'pass'})
