export function stacks(b,level=1){
    return b.floor_bays.flatMap((v,i)=>v.area===80&&v.floors>=level?[{...v,i,unit:b.entrances[i>>1].unit,side:i%2?'east':'west',sign:i%2?1:-1}]:[])
}
export function footprint(p){
    return [p.x,p.z,...(p.turn%2?[p.d,p.w]:[p.w,p.d])];
}
export function overlap(a,b,margin=0){
    return Math.abs(a[0]-b[0])<(a[2]+b[2])/2+margin && Math.abs(a[1]-b[1])<(a[3]+b[3])/2+margin
}
export function inRooms(plan,x,z) {
    return Object.values(plan.rooms).some(([l,t,r,b])=>x>=l && x<=r && z>=t && z<=b)
}
export function canWalk(plan,items,x,z,doors=[]){
    if(!inRooms(plan,x,z))return false;
    let shape=[x,z,.31,.31];
    return !plan.blocks.some(b=>overlap(shape,b))&&!Object.values(items).some(p=>overlap(shape,footprint(p)))&&!doors.some(b=>overlap(shape,b))
}
export function canPlace(plan,items,id,p){
    const rect=footprint(p),[x,z,w,d]=rect
    if(![x,z,p.turn].every(Number.isFinite)||!Number.isInteger(p.turn))return false
    if(![1,-1].every(s=>[1,-1].every(t=>inRooms(plan,x+s*w/2,z+t*d/2))))return false
    if(z-d/2<.08||z+d/2>12.82)return false
    const pass=[[2.64,12.78,1.12,.72],[2.635,.16,.87,.7],[3.8,8.89,.71,.95],[3.80,7.71,.7,1.02],[4.96,5.36,.67,.93],[4.4,3.8,.96,.71],[2.635,3.8,1.02,.7],[3.8,4.35,.64,1.03],[1.59,6.10,.55,1.08]]
    return !plan.blocks.concat(pass).some(b=>overlap(rect,b,.005))&&!Object.entries(items).some(([key,v])=>key!==id&&overlap(rect,footprint(v),.01))
}

// Balcony masks come from each bay in the estate, including the first-floor exception.
export function deckActive(bay,level,part){
    const run=bay[part==='deckN'?'north_balcony':'south_balcony']
    return !!run && level>=run.floorStart && level<=run.floorEnd
}
export function doorBounds(d,t){
    if(d.axis==='slide')return [d.x+t*d.dx,d.z+t*d.dz,d.w,d.d]
    const vx=Math.sin(d.angle*t)*d.d,vz=Math.cos(d.angle*t)*d.d
    const dir=d.label.endsWith('1')?1:-1
    return [d.x+dir*vx/2,d.z+dir*vz/2,.028+Math.abs(vx),.028+Math.abs(vz)]
}

