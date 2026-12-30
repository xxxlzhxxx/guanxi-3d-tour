// Metres, same road datum as tour/buildings.json. +X plan east, +Z plan south.
// Site rotation belongs to solar.js; never rotate the entire district a second time.
import {neighbors} from './north.mjs?v=2701'
import {westAreas,westBlocks} from './xisanqi.mjs?v=2403'
export const areas={
  luxin:{name:'芦欣家园',tone:0xd4bc9e,tag:[648,72,342],note:'18–24 层 · 估高'},
  forest:{name:'森林大第',tone:0xc7b39b,tag:[677,22,-147],note:'红砖坡顶 · 约 6 层'},
  metro:{name:'东小口站 · 规划',tone:0xb6bfbe,tag:[786,23,-508],note:'13 号线 · 站型示意'},
  taoyuan:{name:'富力桃园 A、B、C 区',tone:0xba927a,tag:[238,59,-534],note:'A 区 5 栋、B 区 2 栋、C 区 8 栋 · 估高'},
  silicon:{name:'硅谷小区',tone:0xc1a68a,tag:[-77,29,-548],note:'建材城东二里及西邻'},
  west:{name:'龙樾海序',tone:0xc9bba4,tag:[-288,52,15],note:'12 栋 · 分段标高'},
  moon:{name:'奥海明月',tone:0x41454b,tag:[305,55,-45],note:'南北两区 · 估高'},
  huahong:{name:'华鸿家园',tone:0xc18d78,tag:[332,22,-357],note:'双坡顶 · 估高'},
  one:{name:'奥森 ONE',tone:0xbbc5cf,tag:[341,75,323],note:'按楼层折算'},
  keshi:{name:'金隅智造工场 · 科实',tone:0xd3d3ca,tag:[-313,18,-274],note:'厂房群 · 估高'},
  ...westAreas,
  horizon:{name:'奥运塔 · 盘古大观',note:'远景 · 方位估算'},
  icbc:{name:'工行数据中心',tone:0xa4b1ae,tag:[-42,32,-275],note:'西三旗 · 轮廓估算',height:32,min:12,max:45},
  school:{name:'学校',tone:0xceaa8e,tag:[-71,20,301],note:'教学楼假设',height:18,min:9,max:30},
  mall:{name:'商业综合体',tone:0xb8aaa0,tag:[85,45,330],note:'最高 45 m · 分栋估算',height:45,min:15,max:45},
  power:{name:'中东路北侧高压线',tag:[82,36,551],note:'位置及塔高估算',height:36,min:24,max:54}
}
import {ground} from './grade.mjs'
export {datum} from './grade.mjs'
export function blocks(school=areas.school.height,mall=areas.mall.height,icbc=areas.icbc.height){
 const out=[]
 function add(area,id,x,z,w,d,h,f,yaw=0,bottom=0,finish=null){
   // Forest Garden's attic is inside the original six-storey height.
   const mansard=finish==='homes'||finish==='villas'||finish==='salon'
   const rise=area==='huahong'||area==='forest'||finish==='feili'||mansard?3:0
   const run=mansard?d/8:d/2
   if(area==='forest')h=Number((h-rise).toFixed(2))
   const c=Math.cos(yaw),s=Math.sin(yaw),top=ground(x,z)+h
   let base=ground(x,z)
   for(const i of [-1,1])for(const j of [-1,1])
     base=Math.min(base,ground(x+(i*w*c+j*d*s)/2,z+(j*d*c-i*w*s)/2))
   out.push({area,id,x,z,w,d,h,f,yaw,c,s,top,base:bottom?ground(x,z)+bottom:base-.035,
     rise,run,bottom,finish})
 }
 // CP02-0405-0001. From the 1180-wide plan and boundary markers 18/19/20.
 // Project marker 19 relative to marker 41 on 0002; 19–20 measures 202.066 m.
 const k=202.066/Math.hypot(834,87),a=5.9873*Math.PI/180
 function west(u,v){
   const i=k*(u-1060),j=k*(v-739)
   return [-185.45+i*Math.cos(a)-j*Math.sin(a),106+i*Math.sin(a)+j*Math.cos(a)]
 }
 function row(id,u,v,U,V,d,sections){
   const [x,z]=west(u,v),[X,Z]=west(U,V)
   const yaw=Math.atan2(z-Z,X-x),len=Math.hypot(X-x,Z-z)
   let start=0
   for(const [end,f,setback=0] of sections){
     const mid=(start+end)/2,w=len*(end-start),h=f*3+(f===18?.75:.15)
     const slab=(off,depth,height,count)=>add('west',id,x+mid*(X-x)+off*Math.sin(yaw),z+mid*(Z-z)+off*Math.cos(yaw),w,depth,height,count,yaw)
     slab(setback/2,d-setback,h,f)
     if(setback)slab((setback-d)/2,setback,h-3,f-1)
     start=end
   }
 }
 row(1,854,94,1019,76,13,[[1,18]])
 row(2,591,193,825,119,13.6,[[1,18,3]])
 row(3,338,280,579,203,13.5,[[1,18]])
 row(4,207,335,242,331,10,[[1,18]])
 row(4,242,331,298,325,16,[[1,18]])
 row(4,298,325,327,322,10,[[1,18]])
 row(5,743,329,1043,296,13.4,[[.51,7,3],[1,11]])
 row(6,771,541,1065,510,13,[[.51,9,3],[1,11]])
 row(7,567,552,740,534,13.6,[[1,18]])
 row(8,326,582,559,558,13.4,[[.3,11],[1,18,3]])
 row(9,823,720,1051,696,13.2,[[.5,6,3],[1,10,3]])
 row(10,588,744,814,720,13.2,[[.5,6,3],[1,10,3]])
 row(11,405,762,577,744,13.2,[[.34,6,3],[1,10,3]])
 row(12,177,761,345,743,13.5,[[1,18]])
 for(const [id,u,v,w,d] of [[13,1014,397,10,19],[14,865,411,12,21],['门廊',941,432,27,4]]){
   const [x,z]=west(u,v)
   if(id!==13){add('west',id,x,z,w,d,6.6,1);continue}
   // Keep the hall's original outline with a clear passage on the east
   // entrance axis. Only the bridge over the central opening is overhead.
   const opening=8.6,wing=(d-opening)/2
   for(const sign of [-1,1])add('west',id,x,z+sign*(opening+wing)/2,w,wing,6.6,1)
   add('west',id,x,z,w,opening,6.6,1,0,4.96)
 }
 // A and B on opposite sides of 建材路. Fit the two separate plans by
 // HC-022 (31,634 m², NW notch + clinic) and HC-027 (36,375 m²).
 const home=(id,x,z,w,d,f)=>add('moon',id,x,z,w,d,f*2.95+.6,f)
 for(const [id,u,v,w,d,f] of [
   [1,576,113,30,108,15],[1,535,185,135,31,18],[1,576,257,30,113,15],[1,572,330,44,32,18],
   [2,433,110,121,32,10],[3,323,55,94,32,4],[4,300,133,93,32,4],
   [5,411,221,124,32,8],[6,247,233,155,32,8],[7,106,267,29,111,15],
   [7,126,340,68,34,18],[8,411,354,94,32,8]
 ])home('A'+id,220+(u-85)*.469,-162+(v-378)*.469,w*.469,d*.469,f)
 add('moon','配套',297,-184,54,26,9,3)
 // B1–4 inferred from the aerial (report fig. 2.2-1, 3.2-3) and symmetry.
 for(const [id,x,z,w,d,f] of [
   [1,250,-80,47,14,17],[2,283,-110,35,15,18],[3,321,-110,35,15,18],[4,354,-80,47,14,17],
   [5,302,-22,45,15,18],[6,248,6,46,14,18],[6,233,-11,14,21,16],
   [7,356,6,46,14,18],[7,371,-11,14,21,16],[8,302,53,45,15,18],
   [9,248,83,51,14,18],[10,356,83,51,14,18]
 ])home('B'+id,x,z,w,d,f)
 // Huahong, south of Jiancaicheng East Road. Two long rows and
 // a shorter west return. IDs describe relative positions, not street numbers.
 for(const [i,z] of [-366,-339,-308,-278].entries()){
   const row=['北一排','北二排','北三排','北四排'][i]
   for(const [label,x,w] of [['西',248,52],['中',320,78],['东',404,78]]){
     if(i<2||label==='西')add('huahong',row+label+'座',x,z,w,12.5,18.6,6)
   }
 }
 // HC-031 plus 4,200 m² HC-030. Site drawing 540 × 720 px excluding
 // the north green belt. Separate L wings and stepped parapets.
 const scale=Math.sqrt((72822.152+4200)/(540*720))
 for(const [id,l,t,r,b,f] of [
   [1,221,218,298,250,27],[2,299,152,394,184,24],[3,392,205,470,237,22],
   [4,488,151,583,183,19],[5,506,300,588,332,14],[6,394,374,482,406,17],
   [7,240,449,388,482,16],[8,70,326,97,390,7],[8,70,390,119,413,22],[8,119,380,210,409,11],
   [9,70,512,97,598,15],[9,70,598,117,625,22],[9,117,592,211,619,22],
   [10,239,628,371,660,12],[11,393,568,481,599,18],[12,513,495,595,527,18],[13,529,622,595,651,8],
   [14,377,817,528,848,27],[14,497,730,529,817,26],
   [15,226,772,365,801,9],[16,68,700,96,819,12],[16,68,819,118,848,12],
   [16,118,819,157,845,16],[16,157,819,219,845,14]
 ])add('one',id,219+((l+r)/2-65)*scale,485+((t+b)/2-859)*scale,(r-l)*scale,(b-t)*scale,f*2.9+.65,f)
 add('one','幼儿园',252,186,51,21,9,3)
 // Xisanqi. Fig 2.2-1: 150 m / 277 px, long north roof ~382 x 51 px
 // and a west return. Compare the unlabelled image in fig 4.1-1.
 // Use Jangho's 32 m project height for the main roof, estimate wings.
 for(const [name,x,z,w,d,h,f] of [
   ['主楼',-42,-275,208,28,32,6],['主楼西翼',-134,-248,24,26,24,5],
   ['中楼',-39,-215,61,66,15,3],['南楼',-50,-166,82,20,17,4],
   ['东楼',103,-215,48,58,19,4],['东南楼',121,-160,31,15,10,2],
   ['东侧配楼',140,-230,18,48,12,3]
 ])add('icbc',name,x,z,w,d,icbc*h/32,f)
 // Former Keshi hardware site. Approximate shed groups and front offices,
 // not individual cadastral outlines. Names describe their relative position.
 for(const [name,x,z,w,d,h,f] of [
   ['北侧办公楼',-389,-356,112,23,14,3],['北侧配楼',-254,-357,106,21,12,3],
   ['西侧配楼',-438,-303,31,51,12,2],['西南研发楼',-403,-196,66,36,14,3],
   ['南侧配楼',-273,-189,121,24,10,2]
 ])add('keshi',name,x,z,w,d,h,f)
 for(const [i,z] of [-317,-278,-237].entries()){
   for(const [j,x] of [-374,-297,-220].entries())
     add('keshi','厂房 '+(i+1)+'-'+(j+1),x,z,62,j===0?24:29,i===j?10:8.6,1)
 }
 // 0006 is a 66 m park. Only the 0007 boundary is known; school scenario.
 const sf=Math.round(school/4.3)
 for(const z of [224,263,302])add('school','教学楼',-80,z,124,16,school,sf)
 for(const x of [-137,-27])for(const z of [243.5,282.5])add('school','连廊',x,z,6,23,school*.72,Math.max(1,sf-1))
 add('school','综合楼',-5,266,14,96,school,sf)
 add('school','体育馆',-125,375,39,66,Math.min(12,school),1)
 // 0008 public notice 2026-04-30: fit 934px plan border [558,236]..[736,602].
 // 45 m is a site maximum. The footprints follow the notice drawing.
 // Vary the hotel / office / production volumes as a scenario, not a survey.
 // A recessed tower starts at its own podium datum. Bridges span open paths.
 const factor=Math.min(45,mall)/45
 function volume(name,l,t,r,b,h,f,low=0){
    const x=13+((l+r)/2-558)*.76,z=202+((t+b)/2-236)*.77
    add('mall',name,x,z,(r-l)*.76,(b-t)*.77,h*factor,f,0,low*factor)
 }
 for(const [name,l,t,r,b,h,f,p,dx,dz] of [
   ['西北楼',579,257,635,294,45,10,13.5,2,2],
   ['东北楼',654,257,714,301,40.5,9,13.5,3,2],
   ['北区西楼',579,345,631,381,36,8,13.5,2,3],
   ['北区东楼',654,335,714,370,44,10,13.5,2,2],
   ['南区西楼',579,432,635,469,40,9,13.5,3,2],
   ['南区东楼',655,443,713,479,32,7,13.5,3,2],
   ['西南楼',579,543,635,578,44,10,13.5,2,2],
   ['东南楼',655,543,713,578,36,8,13.5,2,3]
 ]){
   volume(name+'裙房',l,t,r,b,p,3)
   volume(name,l+dx,t+dz,r-dx,b-dz,h,f-3,p)
 }
 for(const part of [
   ['西北翼',579,294,607,327,17.3,4],['东北翼',674,301,714,335,13.5,3],
   ['南区西翼',579,469,603,498,13.5,3],['南区西翼南段',579,498,603,543,17.3,4],
   ['南区东翼',688,479,713,525,17.3,4],['东南低座',688,525,713,543,9,2],
   ['中庭云廊',599,381,622,432,9,1,5],['北廊',584,327,605,345,9,1,5],
   ['东廊',685,370,705,443,9,1,5],['北区连桥',607,291,654,294,9,1,5],
   ['南区连桥',635,456,655,468,9,1,5],['南廊',635,545,655,554,9,1,5]
 ])volume(...part)
 neighbors(add)
 westBlocks(add)
 return out
}

// Slab test in the local frame of the same oriented box that casts in WebGL.
export function hit(blocks,[x,y,z],[dx,dy,dz],enabled={}){
 if(dy<=0)return null
 let first=null,best=Infinity
 for(const b of blocks){
   const ridge=b.top+(b.rise||0)
   if(enabled[b.area]===false || y>ridge)continue
   const X=x-b.x,Z=z-b.z
   let lo=Math.max(0,(b.base-y)/dy),hi=Math.min(best,(ridge-y)/dy)
   for(const [p,d,r] of [[X*b.c-Z*b.s,dx*b.c-dz*b.s,b.w/2],[X*b.s+Z*b.c,dx*b.s+dz*b.c,b.d/2]]){
     if(Math.abs(d)<1e-9){if(Math.abs(p)>r)hi=-1;continue}
     const a=(-r-p)/d,k=(r-p)/d
     lo=Math.max(lo,Math.min(a,k));hi=Math.min(hi,Math.max(a,k))
   }
   // Clip to both pitched planes of the roof, including near-horizontal rays.
   if(b.rise&&lo<=hi)for(const k of [-b.rise/b.run,b.rise/b.run]){
      const rate=dy+k*(dx*b.s+dz*b.c),room=b.top+Math.abs(k)*b.d/2-y-k*(X*b.s+Z*b.c)
      if(Math.abs(rate)<1e-10){if(room<0)hi=-1}
      else if(rate>0)hi=Math.min(hi,room/rate)
      else lo=Math.max(lo,room/rate)
   }
   if(lo<=hi&&lo<best){best=lo;first=b}
 }
 return first
}

// Orthographic silhouette in the fixed C++ winter light. At this sun angle,
// eastern blocks are behind every receiver on site. Rays to the south and
// west are necessarily in front; retain the upper envelope of their roofs.
export function winterEnvelope(list,enabled,buffer=new Float32Array(2048)){
 const dx=-.33887731,dy=.42004864,dz=.84185587,len=Math.hypot(dx,dz)
 const u=dz/len,v=-dx/len,n=buffer.length
 buffer.fill(-1000)
 for(const b of list){
   if(b.z< -150||b.x>480||enabled[b.area]===false||b.area==='moon'||b.area==='huahong'||b.area==='one'||b.area==='icbc'||b.area==='keshi')continue
   const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
     const x=b.x+(i*b.w*b.c+j*b.d*b.s)*.5,z=b.z+(j*b.d*b.c-i*b.w*b.s)*.5
     return [((u*x+v*z)/544+.5)*n-.5,(b.top)*len-dy*(dx*x+dz*z)/len]
   })
   for(let k=0;k<4;k++){
     const [l,r]=[corners[k],corners[(k+1)%4]].sort((a,b)=>a[0]-b[0])
     if(r[0]===l[0])continue
     for(let i=Math.max(0,Math.ceil(l[0]));i<=Math.min(n-1,r[0]);i++){
       buffer[i]=Math.max(buffer[i],l[1]+(i-l[0])*(r[1]-l[1])/(r[0]-l[0]))
     }
   }
 }
 return buffer
}
