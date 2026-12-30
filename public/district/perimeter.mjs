import {ground} from './grade.mjs'

// Continuous loop enclosing the ICBC buildings and track.
const line=[[171,-64.2],[.3,-32.45],[-51,-135.9],[-131,-135.9],
 [-152,-157],[-152,-328],[171,-328]]
line.push(line[0])
export const wallHeight=2.4
export function perimeter(){
 const rows=[]
 for(let i=1;i<line.length;i++){
   const [l,t]=line[i-1],[r,b]=line[i],dx=r-l,dz=b-t,len=Math.hypot(dx,dz)
   const yaw=Math.atan2(-dz,dx),c=Math.cos(yaw),s=Math.sin(yaw)
   const n=Math.ceil(len/5.6)
   for(let j=0;j<n;j++){
     const x=l+dx*(j+.5)/n,z=t+dz*(j+.5)/n,w=len/n+.05
     const h=ground(x,z)
     rows.push({area:'icbc',id:'白色围墙',wall:true,x,z,w,d:.31,h:wallHeight,f:1,yaw,c,s,base:h-.12,top:h+wallHeight})
   }
 }
 return rows
}
