import {registerHooks} from 'node:module'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
registerHooks({resolve(id,context,next){
    if(id==='three')return {shortCircuit:true,url:new URL('../public/tour/vendor/three.module.min.js',import.meta.url).href}
    return next(id,context)
}})
const T=await import('three')
const {floorContacts}=await import('../public/a3/contact.js')
const {windowPark,exposed}=await import('../public/a3/park.js')
const plan=JSON.parse(fs.readFileSync('public/a3/layout.json'))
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
    for(const block of [18,19]){
        const geo=plane.clone().translate(2*sign,1,55)
        const mesh=new T.Mesh(geo,new T.MeshBasicMaterial())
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
    park.select(18,sign);park.frame(camera,2,9)
    assert(!props[0].visible&&props[1].visible)
    assert.deepEqual(root.children.slice(2).map(m=>m.count),[1,1,1])
    park.select(19,sign);park.frame(camera,2,9)
    assert(!props[1].visible&&props[0].visible)
    camera.lookAt(2*sign,1,0);park.frame(camera,2,9)
    assert(!root.children.some(m=>m.visible))
}
console.log({rays,mirror:'pass',host:'pass',lod:'pass',contact:'pass'})
