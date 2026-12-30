import {canWalk,canPlace,stacks,footprint,overlap,doorBounds,deckActive} from '../public/a3/logic.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const plan=JSON.parse(fs.readFileSync('public/a3/layout.json'))
const data=JSON.parse(fs.readFileSync('public/tour/buildings.json'))
const items=structuredClone(plan.pieces)
for(let p of Object.values(items))p.turn=0
const placement=Object.fromEntries(Object.entries(items).map(([id,p])=>[id,canPlace(plan,items,id,p)]))
console.log('placement',placement)
for(let [id,p] of Object.entries(items))if(!placement[id])console.log(id,plan.blocks.filter(b=>overlap(footprint(p),b,.005)))
let bays=0,floors=0,terraces=0
const inventory=[]
for(const b of data){
    if(!stacks(b).length)continue
    const lines=stacks(b)
    inventory.push([b.id,lines.map(v=>[v.unit,v.side,v.floors])])
    bays+=lines.length
    for(const v of lines){
        assert.equal(v.area,80)
        assert.ok(v.unit && Number.isInteger(v.floors))
        assert.equal(stacks(b,v.floors+1).some(e=>e.i===v.i),false)
        for(let f=1;f<=v.floors;f++){
            assert.ok(stacks(b,f).some(e=>e.i===v.i&&e.unit===v.unit&&e.side===v.side))
            assert.equal(deckActive(v,f,'deckS'),f>1)
            assert.equal(deckActive(v,f,'deckN'),f>1)
            if(f>1)terraces++
            floors++
        }
    }
}
const doors=Object.values(plan.doors).map(d=>doorBounds(d,0))
const check=(x,z)=>canWalk(plan,items,x,z,doors)
const strips=[
    ['客厅至南花池',2.74,10.6,13.31],
    ['厨房至北花池',2.86,-.56,6.19],
    ['主卧至外窗',5.49,11.60,12.62],
    ['儿童房门口至窗榻',4.345,1.12,4.36],
    ['餐厅东侧通往客厅',2.928,5.85,10.57]
]
for(const [label,x,t,b] of strips){
    for(let i=Math.round(t*100);i<=Math.round(b*100);i++)assert.ok(check(x,i/100),label+'在'+i+'cm处被挡住')
}
for(const [d,z,x,rail] of [['sun',12.9,2.74,13.56],['north',0,2.86,-.96]]){
    const closed=Object.entries(plan.doors).map(([k,v])=>doorBounds(v,k===d?1:0))
    assert.equal(canWalk(plan,items,x,z,closed),false)
    assert.ok(check(x,z))
    for(let xx=0;xx<7;xx+=.02){
        assert.equal(canWalk(plan,items,xx,z,closed),false)
        assert.equal(check(xx,rail),false)
    }
}
assert.ok(!check(5.56,12.9)&&!check(5.15,0))
assert.equal(terraces,372)
const [kx,kz,kX,kZ]=plan.rooms['厨房']
const [sx,sz,sX,sZ]=plan.rooms['书房']
assert.equal(kZ,plan.rooms['玄关'][1])
assert.equal(sz,plan.rooms['卫生间'][3])
assert.equal(sZ,plan.rooms['主卧'][1])
assert.equal(sx,plan.rooms['餐厅'][2])
assert(items.dining.w>items.dining.d)
const chairs=Object.entries(items).filter(([k])=>k.startsWith('chair')).map(([,v])=>v)
assert.equal(chairs.length,4)
for(const sign of [-1,1])assert.equal(chairs.filter(v=>sign*(v.z-items.dining.z)>items.dining.d/2).length,2)
for(let i=286;i<=450;i++)assert(check(i/100,7.774),'书房入口'+i)
const closed=Object.entries(plan.doors).map(([k,v])=>doorBounds(v,k==='study'?1:0))
assert(!canWalk(plan,items,3.8,7.77,closed))
assert(canWalk(plan,items,2.86,6.12,closed))
const origin=plan.stops['玄关'],q=[[...origin.slice(0,2).map(x=>Math.round(25*x)),0]],seen=new Map()
for(let i=0;i<q.length;i++){
    const [u,v,d]=q[i],k=u*1000+v
    if(seen.has(k)||!check(u/25,v/25))continue
    seen.set(k,d)
    for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]])q.push([u+a,v+b,d+1])
}
const paths=Object.fromEntries(Object.entries(plan.stops).map(([k,[x,z]])=>[k,check(x,z)&&seen.get(Math.round(x*25)*1000+Math.round(z*25))/25]))
console.log({bays,floors,paths})
assert.ok(Object.values(paths).every(Number.isFinite))
assert.ok(Object.values(placement).every(Boolean))
assert.equal(bays,47);assert.equal(floors,419)
