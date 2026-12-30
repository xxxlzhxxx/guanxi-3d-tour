// Lower club courtyard, world metres (east, south). The original sill and
// stair stay fixed. Intervening bends are fitted to the two model photos.
function curve(...points){
 const out=[points[0]]
 for(let i=1;i<points.length;i+=2){
   const a=points[i-1],b=points[i],c=points[i+1]
   for(let j=1;j<=6;j++){
     const t=j/6,s=1-t
     out.push(a.map((v,k)=>s*s*v+2*s*t*b[k]+t*t*c[k]))
   }
 }
 return out
}
export const span=[89.85,95.15,17.12,18.8]
export const terrace=[101.2,104.37,14.55,16.62]
const [l,r,n,s]=span,[a,b,c,d]=terrace
const west=curve([81.7,14.52],[84.4,12.92],[87.63,13.08],[90.35,13.25],[90.22,15.2],[90.18,16.1],[l,n])
const east=curve([r,n],[95.43,14.95],[97.83,14.91],[100.31,14.8],[a,d])
const sw=curve([86.5,21.267],[87.23,19.31],[l,s])
const se=curve([r,s],[97.28,19.05],[97.89,21.267])
export const shore=[[79.26,14.326],...west,...east,[a,c],[b,c],[b,d],[105.65,17.729],[108.17,18.185],[109.948,19.15]]
export const inlet=[...sw,...se]
export const paving=[...shore,[110.116,23.746],[103.368,23.451],[103.2,21.267],
  ...inlet.slice().reverse(),[82.662,21.267],[80.898,22.915],[78.308,22.379],[77.748,20.865],[79.218,19.043]]
// Water continues underneath the bridge right up to the glazed gym.
export const pool=[...shore,[112.328,17.341],[112.468,13.187],[111.628,10.319],[112.048,7.773],
 [110.088,5.669],[109.108,3.244],[79.26,3.244]]
export const channel=[...sw,[l,n],[r,n],...se]
export const beds=[
 [...west,...curve([89.18,16.94],[87.85,16.48],[86.16,16.95],[84.87,17.28],[83.56,16.63],[82.58,16.02],[81.97,15.14])],
 [...east,...curve([100.78,17.02],[99.47,17.67],[98.16,17.14],[97,16.6],[95.62,17.12])],
 [...sw,...curve([89.21,18.92],[87.61,19.87],[85.31,19.15],[82.94,18.67],[82.47,20.16]),[82.52,21.15]],
 [...se,[102.21,21.14],...curve([101.82,20.31],[100.84,19.14],[99.36,19.21],[97.59,19.43],[96.1,18.99])],
 curve([104.51,16.86],[105.84,18.17],[107.93,18.47],[107.14,19.9],[105.94,19.36],[104.61,18.89],[104.51,16.86]).slice(1)
]
export function contains(x,z,ring){
 let inside=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const [u,v]=ring[j],[p,q]=ring[i]
   if((v>z)!==(q>z)&&x<u+(p-u)*(z-v)/(q-v))inside=!inside
 }
 return inside
}
export function onBank(x,z){
 if(!contains(x,z,paving)||beds.some(ring=>contains(x,z,ring)))return false
 if(x>=l&&x<=r)return z>n+.13&&z<s-.13
 if(x>=a&&x<=b&&z<d)return z>c+.16&&x>a+.1&&x<b-.1
 return true
}
