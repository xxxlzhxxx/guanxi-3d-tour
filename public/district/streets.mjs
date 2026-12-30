import {westRoads} from './xisanqi.mjs?v=8'
import {southRoad} from './navigation.mjs?v=32'

// Metres from the municipal road design, sections 2.2.1 and 3.5.
// Width is the whole corridor. The motor, separator, cycle and tree widths
// below describe ONE side. The remaining width is pedestrian pavement.
// Minor streets without published sections use the nearest local type.
const profiles={
  45:[6,[3.5,3.75,3.75],2.5,3,0],   // 建材城中路
  41:[0,[4,4],2,6,0],              // 建材城东路 (present, not the 45 m reservation)
  30:[2,[3.5,3.5],0,3,1.5],       // 黑泉东路 / 建材城南路 / 建昌路
  25:[0,[3.5],0,3.5,1.5],         // 贺家村路
  20:[0,[3.5],0,2.5,1.5],         // 建昌西路
  50:[6,[3.5,3.5,3.5],3.5,3.5,0], // planned 中东路
  16:[0,[3.5],0,2.5,0],           // 12 m mixed carriageway + shoulders outside
  31:[2,[3.5,3.5],0,3,1.5],
  24:[0,[3.5],0,3.5,1.5],
  23:[0,[3.5],0,3,1.5],
  19:[0,[3.5],0,2.5,1.5],
  18:[0,[3.5],0,2,1.5]
}
export function streets(current){
 const south=current?southRoad.current:southRoad.planned
 const east=-402,side=current?16:45
 // Xixiaokou stays in place west of the crossroads. Only the eastern
 // extension tapers north to the existing alignment.
 const junction=[-1032+(southRoad.planned-614)*28/277,southRoad.planned]
 return [
   ...westRoads(southRoad.planned),[-908,east,774,east,41,'east'],
   [-459.94,-148,-165.674,-148,23],[187.235,-148,774,-148,23],
   [-414.21,120.991,783,120.991,30],[-758,499,783,499,25],
   [-758,403,-758,south,20],[-165.674,east,-165.674,south,20],
   [187.235,-758,187.235,south,30],[475,-552,475,south,20],
   [-503.05,east,-414.21,120.991,24,'heiquan'],
   [-414.21,120.991,-350,499,30,'heiquan'],[-350,499,-350,south,30,'heiquan'],
   ...(current?[[...junction,-852,south,16,'xiaokou'],[-852,south,786.8,south,16,'xiaokou']]:
      [[...junction,786.8,south,50,'xiaokou']]),
   [774,-740,774,-148,side,'station'],[774,-148,783,120.991,side,'station'],
   [783,120.991,783,499,side,'station'],[783,499,774,south,side,'station']
 ].map(([x,z,u,v,w,axis])=>{
    const d=Math.hypot(u-x,v-z),c=(u-x)/d,s=(v-z)/d
    // Similar overall width to Middle Road, but a single 23 m motor
    // carriageway and 3.5 m cycleways on the planned eastern approach.
    const [median,lanes,island,cycle,tree]=axis==='station'&&!current?
      [0,[3.75,3.75,4],2,3.5,0]:profiles[w]
    const motor=lanes.reduce((a,b)=>a+b,0),r=median/2+motor+island+cycle
    const walk=w/2-r-tree
    return {x,z,d,c,s,w,axis,pad:axis?w*.117:0,r,cross:[],median,lanes,motor,island,cycle,tree,walk}
 })
}

// Paint only the parts outside intersections. In the local road frame,
// positive offsets are to the right of a vehicle travelling along the axis.
export function markSection(a,paint,l,r){
 if(r-l<.08)return
 const {median,lanes,motor,island,cycle,tree}=a
 const line=(col,off,width)=>paint(a,col,l,r,off,width)
 const white=0xe2dfc8,kerb=0xb9b9a8
 function green(off,width){
   line(kerb,off,width)
   line(0x718460,off,width-.36)
 }
 if(median)green(0,median)
 for(const sign of [-1,1]){
    const edge=median/2+motor
    if(!median)line(0xe8c180,sign*.145,.11)
    else line(white,sign*(median/2+.16),.14)
    if(island)green(sign*(edge+island/2),island)
    if(tree)green(sign*(a.r+tree/2),tree)
    if(a.w!==16)line(a.w===50?0x947268:0x858782,sign*(a.r-cycle/2),cycle)
    line(white,sign*(edge-(island?.14:0)),.14)
    if(island)line(white,sign*(edge+island+.16),.14)
    line(white,sign*(a.r-.15),.13)
    let divider=median/2
    for(let j=0;j<lanes.length-1;j++){
      divider+=lanes[j]
      // A short continuous guide on the approaching half only.
      const run=Math.min(23,(r-l)*.38)
      const before=sign<0&&l>0?l+run:l,after=sign>0&&r<a.d?r-run:r
      paint(a,white,l,before,sign*divider,.15)
      for(let p=before+1;p<after-.6;p+=9)paint(a,white,p,Math.min(p+3,after),sign*divider,.15)
      paint(a,white,after,r,sign*divider,.15)
    }
 }
}

// At a corner of two road arms, join the two parallel kerbs with
// an arc tangent to both. Only form a return where both arms exist.
export function corners(a,b,i,j,patch){
 const cx=a.x+i*a.c,cz=a.z+i*a.s
 const normal=a.c*b.s-a.s*b.c,sin=Math.abs(normal)
 if(sin<.78)return
 const R=a.w>=30&&b.w>=30?7.5:a.w<20||b.w<20?3.3:5
 for(const u of [-1,1])for(const v of [-1,1]){
   const dot=(a.c*b.c+a.s*b.s)*u*v
   const t=R*(1+dot)/sin
   if((u>0?a.d-i:i)<t+(b.r+a.r*dot)/sin||
      (v>0?b.d-j:j)<t+(a.r+b.r*dot)/sin)continue
   const ax=u*a.c,az=u*a.s,bx=v*b.c,bz=v*b.s
   const x=cx+(ax*b.r+bx*a.r)/sin,z=cz+(az*b.r+bz*a.r)/sin
   const ox=x+R*(ax+bx)/sin,oz=z+R*(az+bz)/sin
   for(const [color,r] of [[0xcec9b9,R-2.1],[0xb9b9a8,R-.24],[0x696f70,R]]){
     const pts=[]
     for(let k=0;k<=8;k++){
       const dx=(8-k)*(bx-dot*ax)+k*(ax-dot*bx)
       const dz=(8-k)*(bz-dot*az)+k*(az-dot*bz)
       const h=r/Math.hypot(dx,dz)
       pts.push([ox-h*dx,oz-h*dz])
     }
     if(normal*u*v<0)pts.reverse()
     patch(color,[x,z],...pts)
   }
 }
}
