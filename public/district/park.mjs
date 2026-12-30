// Dongxiaokou Urban Leisure Park, schematic northern strip only. +z south.
// Water and crossings share the exact same centre line as pedestrian tests.
// The bend at the east end of Zhongdong Rd and its skew crossing are
// traced from the road junction, not projected from the other four bridges.
export const riverEnd=1458
export const gatehouse={x:808,z:661}
const before=x=>769-.071*x+9*Math.sin((x+150)/129)+4*Math.sin(x/55)
const sat=t=>Math.max(0,Math.min(t,1))
export function creek(x){
 if(x<=488)return before(x)
 const t=sat((x-488)/185),a=x-680
 const bend=678+(a<0?.0012:a<155?.00196:0)*a*a+(a<155?0:47.089+.6076*(a-155))
 return before(x)+(bend-before(x))*t*t*(3-2*t)
}
export const halfWidth=x=>10.7+1.45*Math.cos(x/61)+.9*Math.sin(x/22)
export const crossings=[-352,-62,192,446]
export const bendBridge={x:753,z:creek(753),c:Math.cos(.544),s:Math.sin(.544),half:24,width:5.6}
export function bridgePoint(u,v){
 const {x,z,c,s}=bendBridge
 return [x+c*u-s*v,z+s*u+c*v]
}
export function deckRise(v){
 return Math.max(0,1-(v/bendBridge.half)**2)*.88
}
function crossing(x,z){
 const b=bendBridge,dx=x-b.x,dz=z-b.z
 return [dx*b.c+dz*b.s,-dx*b.s+dz*b.c]
}
export function bridgeHeight(x,z){
 if(x<734||x>772||z<660||z>716)return 0
 const [u,v]=crossing(x,z)
 return Math.abs(u)<bendBridge.width/2?deckRise(v):0
}
export function wet(x,z){
 if(z<638||z>1250||x< -edge||x>riverEnd)return false
 if(x>729&&x<778&&z<720){
    const [u,v]=crossing(x,z)
    if(Math.abs(v)<bendBridge.half+.2){
       if(Math.abs(u)<bendBridge.width/2-.4)return false
       if(Math.abs(u)<bendBridge.width/2+.31)return true
    }
 }
 if(x>730&&x<830&&z<690){
   if(Math.abs(z-653)<1.04&&(Math.abs(x-765)<.81||Math.abs(x-778)<.81||Math.abs(x-754)<7.6))return true
   if(Math.abs(x-gatehouse.x)<8.4&&Math.abs(z-gatehouse.z)<5.95)return true
 }
 const d=Math.abs(z-creek(x))
 return !crossings.some(u=>Math.abs(x-u)<2.18)&&d<halfWidth(x)+.8
}
export const northTrail=x=>{
 const z=Math.min(683+11*Math.sin(x/58)+6*Math.cos(x/33),creek(x)-halfWidth(x)-20.5)
 // Carry the jogging lane behind the name wall and south of the side hut.
 return z+6.1*Math.exp(-(((x-744)/19)**2))
}
const southTrail=x=>Math.max(912+15*Math.sin((x+80)/63)-9*Math.cos(x/47),creek(x)+halfWidth(x)+35)
const promenade=(x,side)=>creek(x)+side*(halfWidth(x)+10+2*Math.sin(x/27))
const route=(x,u)=>u+10*Math.sin((x-640)/43)
const edge=690
const link=[[781,650],[818,622],[879,592],[919,562],[943,524]]
export function parkPlan({rect,patch,segment,lawnStart}){
 // Strips share edge vertices, including where the world grade changes.
 function strip(color,mid,width,left=-edge,right=riverEnd,step=6){
   const pair=x=>[[x,mid(x)-width(x)],[x,mid(x)+width(x)]]
   let [a,d]=pair(left)
   for(let x=left;x<right;x+=step){
     const [b,c]=pair(Math.min(x+step,right))
     patch(color,a,b,c,d)
     a=b;d=c
   }
 }
 // End the fogged foreground at the skyline lawn. Only the stream's
 // southeast extension needs more ground behind that joint.
 rect(0x869b70,-edge,639,riverEnd,lawnStart)
 patch(0x869b70,[1080,lawnStart],[riverEnd,lawnStart],[riverEnd,1204],[1300,1153])
 rect(0x91a186,783,580,riverEnd,640)
 rect(0x91a186,738,581,786,641)
 strip(0x96ac77,x=>(northTrail(x)+southTrail(x))*.5,x=>(southTrail(x)-northTrail(x))*.5)
 // Open lawns interrupt the groves on both banks.
 for(const [x,z,w,d] of glades){
   const ring=Array.from({length:32},(_,i)=>{
     const a=2*Math.PI*i/32
     return [x+w*Math.cos(a),z+d*Math.sin(a)]
   })
   patch(0xa7b980,...ring)
 }
 for(const [c,m] of [[0x779462,6],[0xa7ae79,2.3],[0xc5b999,.85],[0x6a9994,0],[0x518788,-1.6],[0x508187,-3.8]])
   strip(c,creek,x=>halfWidth(x)+m)
 for(const side of [-1,1]){
   const run=side===1?southTrail:northTrail
   strip(0xd0bf9f,run,()=>3.35)
   strip(0xb96c54,run,()=>2.75)
   strip(0xdeb491,run,()=>.085)
   strip(0xd4c7a7,x=>promenade(x,side),()=>2.05)
 }
 // The road ends at the junction. A paved approach curves onto the skew
 // bridge and joins the south towpath and the tree-lined north-south trail.
 const N=bridgePoint(0,-24),S=bridgePoint(0,24)
 const path=(pts,w,color)=>{for(let i=1;i<pts.length;i++)segment(color,...pts[i-1],...pts[i],w)}
 const entry=[[774,581],[774,644],[770,660],N]
 const avenue=[S,[739,718],[738,751],[739,819],[729,873],[735,967]]
 for(const [pts,w] of [[entry,8],[avenue,6.8],[link,4.6]]){
   path(pts,w+1.1,0xb7ac95);path(pts,w,0xe2d4b9)
 }
 rect(0xc9bba5,744,639,791,657)
 rect(0xe4d9c6,762,638.5,781,658)
 for(let j=0;j<6;j++)rect(0xb6ab98,762,640+j*3,781,640.24+j*3)
 segment(0xcdc5ac,787,654,gatehouse.x-8,gatehouse.z,4.8)
 rect(0xcdbda4,798,654,818,668)
 for(const [a,b] of [[743,760],[783,792]]){
   rect(0x859869,a,639,b,643)
   rect(0x607546,a+.35,639.3,b-.35,642.7)
 }
 for(const [x,z] of [N,S]){
   patch(0xd7cbb5,...Array.from({length:24},(_,i)=>[x+6*Math.cos(i*Math.PI/12),z+5.8*Math.sin(i*Math.PI/12)]))
 }
 path([[738,741],[718,763],[648,792],[603,837],[572,917]],4.7,0xd8c7a5)
 path([[739,819],[805,836],[873,882],[934,899]],4.1,0xd8c7a5)
 for(const u of crossings){
   const z=creek(u)
   for(const s of [-1,1]){
     const end=s===-1?640:988
     for(let a=z+s*16;s*(end-a)>0;){
       const b=a+s*Math.min(6,Math.abs(end-a))
       const bend=t=>route(t,u)-10*Math.sin((z+s*16-640)/43)
       const l=Math.min(a,b),r=Math.max(a,b)
       patch(0xd5c6a7,[bend(l)-2.6,l],[bend(l)+2.6,l],[bend(r)+2.6,r],[bend(r)-2.6,r])
       a=b
     }
   }
   rect(0xbfb093,u-3.5,z-19,u+3.5,z+19)
   rect(0x805639,u-2.6,z-16,u+2.6,z+16)
   for(let i=0;i<80;i++)rect(i%3?0xb4865e:0xba9068,u-2.55,z-16+i*.4,u+2.55,z-15.635+i*.4)
 }
}
const glades=[[-235,731,61,24],[42,717,47,14],[312,703,44,11],[-407,885,49,22],[-172,868,61,20],[60,845,78,37],[368,841,69,36]]
export function plantPark(tree){
 let seed=2357
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 function plant(x,z,h){
   if(z<646||z>1210||x< -666||x>riverEnd-8)return
   if(x>642&&x<838&&z<716||x>717&&x<752&&z>710)return
   if(x>550&&x<950){
     if(Math.abs(z-(740+(739-x)*.87))<13&&x<739)return
     if(Math.abs(z-(818+(x-739)*.45))<9&&x>739)return
   }
   if(Math.abs(z-creek(x))<halfWidth(x)+3.1||Math.abs(northTrail(x)-z)<5.2||Math.abs(southTrail(x)-z)<5.2)return
   for(const s of [-1,1])if(Math.abs(promenade(x,s)-z)<4.1)return
   if(glades.some(([a,b,w,d])=>((x-a)/w)**2+((z-b)/d)**2<.95))return
   for(const u of crossings){
     const t=creek(u)+16*Math.sign(z-creek(u))
     if(Math.abs(x-u)<7||Math.abs(x-route(z,u)+route(t,u)-u)<5)return
   }
   tree(x,z,h)
 }
 for(let i=0;i<390;i++){
    const a=rand()*1270-635,b=650+rand()*366,h=7+rand()*6
    for(let k=0;k<6;k++)plant(a+rand()*36-18,b+rand()*35-17,h*(.65+.5*rand()))
 }
 for(let x=-644;x<riverEnd-12;x+=9+rand()*6){
   for(const s of [-1,1]){
      plant(x+3,creek(x)+s*(halfWidth(x)+20+rand()*8),6+rand()*7)
      if(rand()>.34)plant(x-4,creek(x)+s*(halfWidth(x)+16+rand()*4),5+rand()*6)
   }
   for(const s of [-1,1])plant(x,creek(x)+s*(halfWidth(x)+4.3+rand()),6.2+rand()*4)
   plant(x,649+rand()*4,8+rand()*4)
 }
 for(let i=0;i<137;i++){
    const a=665+rand()*720,b=662+rand()*410
    for(let k=0;k<5;k++)plant(a+rand()*32-16,b+rand()*27-13,5+rand()*8)
 }
 for(let i=0;i<16;i++)for(const sign of [-1,1]){
   const z=729+11*i
   if(Math.abs(z-819)<9||Math.abs(z-747)<9)continue
   tree((z<819?739:739-(z-819)*.16)+sign*6.7,z,6.7+rand()*3)
 }
 for(const [x,z] of [[736,649],[741,650],[747,641],[753,641],[786,641],[790,650],[797,669],[822,673],[715,710],[724,715],[752,724],[758,727]])
   tree(x,z,5.8+rand()*4)
 // Fill the two banks at the bend, leaving the walking and running lanes free.
 for(const x of [650,658,665,673,681,690,699,710,718,725,732,742,748,754,789,799,806,813,820,828]){
   const z=creek(x)-halfWidth(x)-3.9
   if(Math.abs(x-765)>15)tree(x,z,5.3+rand()*4.8)
   if(x<733||x>789)tree(x,creek(x)+halfWidth(x)+4.5,6.7+rand()*4.7)
 }
 for(let j=0;j<62;j++){
   const x=811+rand()*157,z=597+rand()*73
   if(z>northTrail(x)-6||x<823&&z>644||Math.abs(z-(650-.62*(x-781)))<8)continue
   tree(x,z,5.5+rand()*6.1)
 }
}
