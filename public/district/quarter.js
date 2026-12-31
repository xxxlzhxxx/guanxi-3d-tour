import {addHousing} from './housing.js?v=2801'
import * as T from 'three'
import {track,station,stationPiers,accessU} from './north.mjs?v=2701'
import {ground} from './grade.mjs'

export function urbanDetails(parent,key,rows){
 if(key!=='metro')return addHousing(parent,key,rows)
 const boxes=[]
 function box(x,z,y,w,d,h,color,yaw=0){
   boxes.push([new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(w,h,d)).setPosition(x,y,z),new T.Color(color)])
 }
 // The island between the tracks stays clear. Blue-grey platform glazing
 // and a narrow route band make the high-level stop legible at street scale.
 const part=(u,v,y,w,d,h,color)=>{
   const [x,z]=track(u,v)
   box(x,z,ground(x,z)+y,w,d,h,color,station.yaw)
 }
 const roof=0xd4dad8,slate=0x445868,line=0xe4a02b
 part(0,0,15.6,152,28,.52,roof)
 part(0,0,15.95,146,5.8,.34,slate)
 for(let i=-72;i<=72;i+=6)part(i,0,16.03,.23,27,.35,0xc2cece)
 for(const u of stationPiers)part(u,0,5.6,2.96,24.4,.82,0x9da6a5)
 for(const b of rows)if(b.id==='桥墩'){
    box(b.x,b.z,b.top-.38,3,8,.9,0xb0b7b4,b.yaw)
 }
 for(const s of [-1,1]){
    part(0,s*12.55,11.74,148,.21,4.72,slate)
    part(0,s*12.7,9.44,148,.32,.43,line)
    part(0,s*12.7,14.52,149,.5,.82,roof)
    for(let u=-72;u<=72;u+=4)part(u,12.8*s,11.9,.17,.39,4.6,roof)
    part(accessU(s),s*17,7.19,25,10,.35,roof)
    part(accessU(s),s*21.6,3.55,21,.4,5.8,slate)
    part(accessU(s),s*21.9,6.48,24,.4,.53,line)
    for(const v of [-1,1]){
      part(434*s,v*4.76,9,720,.28,1,roof)
      for(const j of [1.52,2.98])part(434*s,v*j,8.88,720,.16,.16,slate)
    }
    part(434*s,0,7.33,720,9.96,.51,0x9d9e98)
 }
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),boxes.length)
 boxes.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
 mesh.name=parent.name+' · 构件'
 mesh.receiveShadow=true
 parent.add(mesh)
}
