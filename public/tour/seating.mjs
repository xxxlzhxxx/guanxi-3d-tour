// Seats are eye anchors in apartment space. The navigation capsule stays in
// the aisle, including throughout a stand-up transition and on mirrored floors.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function seats(p,sign){
    let best=null,score=Infinity
    function add(id,name,x,z,h,dx,dz,reach=1.46){
        const ux=(x-p.x)*sign,uz=z-p.z,d=Math.hypot(ux,uz)
        if(d>reach)return
        const facing=-(ux*Math.sin(p.yaw)+uz*Math.cos(p.yaw))/Math.max(.01,d)
        if(d>1.05&&facing<-.16)return
        const cost=d-.51*facing
        if(cost>=score)return
        score=cost
        best={id,name,x,z,h,yaw:Math.atan2(-dx*sign,-dz),pitch:name==='沙发'?-.045:-.12}
    }
    function sofa(q,side){
        const c=Math.cos(q.a),s=Math.sin(q.a)
        const offset=clamp((p.x-q.x)*s+(p.z-q.z)*c,-q.d*.31,q.d*.31)
        add('sofa','沙发',q.x+offset*s+side*c*.16,q.z+offset*c-side*s*.16,1.11,side*c-offset*.28*s,-side*s-offset*.28*c,2.16)
    }
    function chair(id,q,name='餐椅',front=-1){
        add(id,name,q.x,q.z,1.19,front*Math.sin(q.a),front*Math.cos(q.a))
    }
    function bed(id,x,z,rx,rz,foot){
        // Choose the accessible edge. Sit just inside the mattress.
        const sx=Math.sign(p.x-x),sz=Math.sign(p.z-z)
        const edge=sx===foot&&Math.abs(p.x-x)-rx>Math.abs(p.z-z)-rz
        add(id,'床沿',x+(edge?foot*rx:clamp(p.x-x,-rx*.64,rx*.64)),
            z+(edge?clamp(p.z-z,-rz*.67,rz*.67):sz*rz),1.27,.36*foot,id==='childBed'?-1:1,1.8)
    }
    return {add,sofa,chair,bed,result:()=>best}
}
export function d1Seat(p,sign,decor,pose){
    const s=seats(p,sign),visible=id=>decor.visible.has(id)
    const inside=(l,t,r,b)=>p.x>=l&&p.x<=r&&p.z>=t&&p.z<=b
    if(inside(3.06,3.4,7.17,11.74)){
        if(visible('sofa'))s.sofa(pose('sofa'),-1)
        if(visible('armchair'))s.chair('armchair',pose('armchair'),'单椅')
        for(let i=1;i<=6;i++)if(visible('seat'+i))s.chair('seat'+i,pose('seat'+i))
    }
    if(inside(4.2,0,7.1,3.3)&&visible('studyChair'))s.add('studyChair','书椅',5.15,1.94,1.18,0,-1,1.7)
    for(const [id,area,rz,foot] of [
        ['masterBed',[7.2,7.2,10.7,11.8],.67,1],
        ['guestBed',[0,7.35,3,11.8],.57,1],
        ['childBed',[7.1,0,10.2,3.3],.49,-1]
    ])if(visible(id)&&inside(...area)){
        const [x,,z]=decor.items[id].pivot
        s.bed(id,x,z,.76,rz,foot)
    }
    return s.result()
}
export function a3Seat(p,sign,items,roomAt){
    const s=seats(p,sign),room=roomAt(p.x,p.z)
    const zone=name=>name==='餐厅'||name==='客厅'||name==='玄关'?'厅':name
    for(const [id,item] of Object.entries(items)){
        if(zone(room)!==zone(roomAt(item.x,item.z)))continue
        const q={...item,a:(item.turn||0)*Math.PI/2}
        if(id==='sofa')s.sofa(q,1)
        if(id.startsWith('chair'))s.chair(id,q,'餐椅',Number(id.slice(5))<3?1:-1)
        if(id==='pouf'||id==='foot')s.chair(id,q,item.label)
    }
    if(room==='主卧')s.bed('masterBed',5.834,10.533,.78,.61,-1)
    if(room==='儿童房')s.add('childBed','床沿',5.41,clamp(p.z,1.96,3.01),1.24,-.46,-1,1.68)
    if(room==='书房')s.add('studyChair','书椅',5.178,7.17,1.21,0,-1)
    return s.result()
}
export function seatControl(button,canvas,refresh){
    let target=null,seat=null,fraction=0,rising=false
    function prompt(next){
        target=next
        const text=seat?'起身':next?'坐到'+next.name:''
        if(button.lastElementChild.textContent!==text)button.lastElementChild.textContent=text
        button.hidden=!text
    }
    function clear(){
        seat=null;fraction=0;rising=false;prompt(null)
        delete canvas.dataset.seated
    }
    function toggle(){
        if(!seat&&!target)return
        if(seat)rising=true
        else {seat=target;canvas.dataset.seated=seat.id}
        prompt(null);refresh();canvas.focus({preventScroll:true})
    }
    button.onclick=toggle
    return {clear,toggle,prompt,
        get active(){return !!seat},
        get moving(){return !!seat&&(fraction<1||rising)},
        frame(dt,p,move){
            if(!seat)return p
            if(move)rising=true
            const last=fraction
            fraction=clamp(fraction+(rising?-1:1)*Math.min(.08,dt)/.36,0,1)
            if(!fraction&&rising){clear();return p}
            const smooth=t=>t*t*(3-2*t)
            const t=smooth(fraction)
            if(!rising&&last<1){
                const k=(t-smooth(last))/(1-smooth(last)),angle=seat.yaw-p.yaw
                p.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*k
                p.pitch+=(seat.pitch-p.pitch)*k
            }
            return {...p,x:p.x+(seat.x-p.x)*t,z:p.z+(seat.z-p.z)*t,h:p.h+(seat.h-p.h)*t}
        }
    }
}
