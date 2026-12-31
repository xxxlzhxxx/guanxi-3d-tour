import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {a3Seat,d1Seat,seatControl} from '../public/tour/seating.mjs'
import {rooms} from '../public/tour/d1-space.js'
const plan=JSON.parse(readFileSync('public/a3/layout.json'))
const {items}=JSON.parse(readFileSync('public/tour/d1/nav.json'))
const decor={items,visible:new Set(Object.keys(items))}
const roomAt=(x,z)=>Object.entries(plan.rooms).find(([, [l,t,r,b]])=>x>=l&&x<=r&&z>=t&&z<=b)?.[0]
const pose=id=>{
    const item=items[id],[x,z,a]=item.placement||[item.pivot[0],item.pivot[2],0]
    return {x,z,a,d:id==='sofa'?2.72:.5}
}
function aim([x,z,tx,tz],sign){
    return {x,z,yaw:Math.atan2((x-tx)*sign,z-tz),pitch:-.15,h:1.55}
}
for(const sign of [-1,1]){
    const a3=name=>a3Seat(aim(plan.stops[name],sign),sign,plan.pieces,roomAt)
    const d1=name=>d1Seat(aim(rooms[name].slice(1),sign),sign,decor,pose)
    for(const [name,id] of Object.entries({主卧:'masterBed',儿童房:'childBed',客厅窗边:'sofa',书房:'studyChair',餐厅:'chair4'}))
        assert.equal(a3(name)?.id,id,name)
    for(const [room,id] of Object.entries({master:'masterBed',guest:'guestBed',child:'childBed',tv:'sofa',study:'studyChair',dining:'seat1'}))
        assert.equal(d1(room)?.id,id,room)
    assert.equal(a3('南阳台'),null)
    assert.equal(d1('masterbath'),null)
    assert.equal(d1('south'),null)
    assert.ok(Math.sin(d1('tv').yaw)*sign>.90)
    assert.ok(Math.sin(a3('客厅窗边').yaw)*sign<-.90)
    assert.ok(Math.cos(d1('master').yaw)<-.8)
    for(let i=1;i<=6;i++){
        const id='seat'+i,{x,z,a}=pose(id)
        const p=aim([x+.59*Math.sin(a),z+.59*Math.cos(a),x,z],sign)
        const q=d1Seat(p,sign,decor,pose)
        assert.equal(q.id,id)
        assert.ok(Math.abs(Math.sin(q.yaw)*sign-Math.sin(a))<1e-5)
    }
    decor.visible.delete('sofa')
    assert.notEqual(d1('tv')?.id,'sofa')
    decor.visible.add('sofa')
    const moved=id=>id==='armchair'?{x:4,z:9,a:Math.PI/2}:pose(id)
    const arm=d1Seat(aim([4,8.4,4,9],sign),sign,decor,moved)
    assert.equal(arm.id,'armchair')
    assert.equal(arm.yaw,sign*Math.PI/2)
    const chair={...plan.pieces.chair1,x:2,z:10,turn:1}
    const rotated=a3Seat(aim([2,9.3,2,10],sign),sign,{chair1:chair},roomAt)
    assert.ok(Math.abs(rotated.yaw+sign*Math.PI/2)<1e-6)
    const button={lastElementChild:{}},canvas={dataset:{},focus(){}}
    const control=seatControl(button,canvas,()=>{})
    const start=aim(rooms.tv.slice(1),sign),q=d1('tv')
    control.prompt(q);button.onclick()
    assert.equal(canvas.dataset.seated,'sofa')
    let state={...start}
    for(let i=0;i<30;i++){
        const prev=state.h
        state=control.frame(1/60,{...start,yaw:state.yaw,pitch:state.pitch},false)
        assert.ok(state.h<=prev)
    }
    assert.equal(control.moving,false)
    assert.equal(state.h,q.h)
    assert.ok(Math.abs(state.x-q.x)<1e-6)
    for(let i=0;i<30;i++)state=control.frame(1/60,start,true)
    assert.equal(control.active,false)
    assert.equal(state,start)
    control.prompt(q);control.toggle();control.frame(.08,start,false);control.toggle()
    control.frame(.08,start,false);assert.equal(control.active,false)
    assert.ok(button.hidden&&!canvas.dataset.seated)
}
console.log('Both layouts: selection, visibility, orientation, transitions and mirrored seats OK')
