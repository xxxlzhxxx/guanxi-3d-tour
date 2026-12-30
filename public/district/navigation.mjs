// World (x, elevation, z) -> pedestrian grid (x, north, elevation).
// Preserve the original two-level grid *inside* the raised estate. Roads,
// the sports field and neighboring lots sample the same grade as the mesh.
import {datum,ground,lowerLevel,threshold} from './grade.mjs'

import {eastCourt,gateYaw,courtBeds,courtRails} from './xisanqi.mjs?v=2403'
import {onBank} from './bank.mjs?v=2'
import {creek,wet,bridgeHeight,bridgePoint} from './park.mjs?v=4'

// Municipal road design, table 3.7.1, Hejiacun at station 0+114.64.
// Existing alignment offset is inferred, not surveyed.
export const southRoad={planned:499+114.64,current:584}
export const bounds=[-1720,-1000,1670,1060]
export const rim=[[-155.674,-74.073],[-136.403,-75.278],[-142.425,-116.831],
 [-130.381,-131.585],[-51.791,-133.994],[-1.807,-30.412],[152.663,-58.716],
 [152.663,-22.583],[172.235,-22.583]]
// Finish the southeast corner where the old lawn tapers away from the curb.
export const eastWalk=[169.4,34.45,172.235,105.991]
export function outside(x,z){
 if(x>=eastWalk[0]&&z>=eastWalk[1])return true
 if(z>=105.991||x<=-155.674||x>=172.235||z<=-134)return true
 if(z>=-22.583)return false
 let out=false
 for(let i=1;i<rim.length;i++){
   const [l,t]=rim[i-1],[r,b]=rim[i]
   if((l>x)!==(r>x)&&z<t+(b-t)*(x-l)/(r-l))out=!out
 }
 return out
}

export const stops={
 luxin:['芦欣家园 · 南片',625,392,0],
 forest:['森林大第 · 南北区之间',669,-148,-.85],
 hexin:['贺新公园 · 西侧步道',947,370,.39],
 metro:['13 号线 · 东小口站（规划）',774,-421,0],
 taoyuan:['富力桃园 · B 区南侧',106,-416,0],
 taoyuanC:['富力桃园 · C 区南侧',336,-420,.15],
 taoyuanA:['富力桃园 · A 区东门',179,-626,1.57],
 silicon:['硅谷小区 · 硅谷先锋南门',-165.674,-415,0],
 taoGarden:['富力桃园 · B 区花园',79,-485,-1.31],
 parkGate:['东小口公园 · 转角入口',773,641,2.94],
 parkBridge:['东小口公园 · 转角斜桥',...bridgePoint(0,-24.25),Math.PI-.544],
 westGrade:['西侧抬板',-171,-8,-1.62],
 eastGrade:['东侧抬板',186,36,1.74],
 whiteWall:['工行白墙外侧',187,-90,1.02],
 longyue:['龙樾海序',-269,40,-.76],
 moonSouth:['奥海明月 · 南区',313,30,.13],
 moonNorth:['奥海明月 · 北区',338,-187,-.54],
 huahong:['华鸿家园',279,-301,-.86],
 osone:['奥森 ONE',315,290,-1.57],
 park:['南侧公园',0,170,-2.72],
 school:['学校操场',-47,421,0],
 mall:['商业综合体',81,195,Math.PI],
 track:['北侧操场 · 墙外',178,-76,1.35],
 icbc:['工行数据中心 · 墙外',-58,-355,Math.PI],
 keshi:['工行西侧 · 科实园区',-335,-214,.39],
 riverside:['东小口公园 · 溪桥',-62,creek(-62),-1.19],
 mixc:['西三旗万象汇 · 主入口',-931,-430,-.93],
 xindu:['新都购物广场 · 路口',-1006,-342,-2.57],
 chengyuan:['程远大厦 · 东侧',-1063,-333,1.11],
 jinyu:['金隅科技园 · 一期中庭',-1275,-362,-.98],
 jinyuSouth:['金隅科技园 · 二期',-1263,-196,-.86],
 mapleGate:['枫丹丽舍 · 东门',-903,-739,1.466],
 bailu:['白露公馆 · 门前',-901,-772,1.02],
 feili:['金隅翡丽 · 新都路',-722,-735,.065],
 lanjue:['蓝爵堡 · 南侧',-573,-754,.16],
 maple:['枫丹丽舍 · 花园',-1118,-758,.22],
 industry:['金隅智造工场 · 厂街',-800,-75,-2.23],
 campus:['西小口路 · 研发园',-1231,577,-.19],
 zhongdong:['中东路 · 高压线',112,637,.38]
}
export function districtGrid(core,env,streetTrees=[]){
 const [xmin,ymin,xmax,ymax]=bounds
 // Fixed footprints. Read current heights and visibility from env instead of
 // allocating a high-resolution kilometre-wide grid on every slider change.
 const tiles=new Map()
 function key(x,z){return Math.floor(x/16)*1024+Math.floor(z/16)}
 function add(x,z,w,d,obj){
   for(let i=Math.floor((x-w)/16);i<=Math.floor((x+w)/16);i++)
     for(let j=Math.floor((z-d)/16);j<=Math.floor((z+d)/16);j++){
       const k=i*1024+j
       if(!tiles.has(k))tiles.set(k,[])
       tiles.get(k).push(obj)
     }
 }
 env.list.forEach((b,i)=>{
    const pad=.6*(b.w*Math.abs(b.s)+b.d*Math.abs(b.c))+2
    add(b.x,b.z,.6*(b.w*Math.abs(b.c)+b.d*Math.abs(b.s))+2,pad,{i,balcony:b.finish==='homes'||b.finish==='villas'||['feili','one','luxin','forest','taoyuan','silicon'].includes(b.area)})
 })
 // Index runs, not individual balusters. The same door cut-outs are
 // used by the visible meshes and the pedestrian and flight constraints.
 for(const f of env.fences?.barriers||[]){
   const a=f.w/2+.37,b=f.d/2+.37
   add(f.x,f.z,Math.abs(f.c)*a+Math.abs(f.s)*b,Math.abs(f.s)*a+Math.abs(f.c)*b,{fence:f,a,b})
 }
 // Low ironwork and raised beds stop footsteps without turning into
 // full-height buildings in the sightline or sun calculations.
 for(const [u,v,w,d] of [...courtBeds,...courtRails]){
   const [x,z]=eastCourt(u,v),pad=Math.hypot(w,d)*.5+.42
   add(x,z,pad,pad,{gate:true,x,z,c:Math.cos(gateYaw),s:Math.sin(gateYaw),a:w*.5+.34,b:d*.5+.34})
 }
 for(const [x,z,r=.34,area] of [...streetTrees,...env.trunks])add(x,z,r,r,{x,z,rr:r*r,area})
 function roof(x,y,walk=false){
   const z=-y,tile=tiles.get(key(x,z))
   let top=-Infinity
   if(!tile)return top
   for(const item of tile){
     if(item.fence){
       const f=item.fence
       if(!env.enabled[f.area]||(walk&&f.overhead))continue
       const dx=x-f.x,dz=z-f.z
       if(Math.abs(dx*f.c-dz*f.s)<item.a&&Math.abs(dx*f.s+dz*f.c)<item.b){
          if(walk)return Infinity
          top=Math.max(top,ground(x,z)+f.h)
       }
       continue
     }
     if(item.gate){
       if(!walk||!env.enabled.bailu)continue
       const dx=x-item.x,dz=z-item.z
       if(Math.abs(dx*item.c-dz*item.s)<item.a&&Math.abs(dx*item.s+dz*item.c)<item.b)return Infinity
       continue
     }
     if(item.rr){
       if(item.area&&!env.enabled[item.area])continue
       if((x-item.x)**2+(z-item.z)**2<item.rr){
          if(walk)return Infinity
          if(item.area==='power')top=Math.max(top,ground(item.x,item.z)+env.cfg.power)
       }
       continue
     }
     const b=env.list[item.i]
     if(!env.enabled[b.area]||(walk&&b.base>ground(x,z)+2.1))continue
     const u=x-b.x,v=z-b.z
     const margin=walk&&item.balcony?(b.area==='taoyuan'?2.4:1.46):.38
     if(Math.abs(u*b.c-v*b.s)<=b.w/2+margin&&Math.abs(u*b.s+v*b.c)<=b.d/2+margin)
        top=Math.max(top,b.top+(b.rise?b.rise*Math.min(1,Math.max(0,(b.d/2-Math.abs(u*b.s+v*b.c))/b.run)):0))
   }
   return top
 }
 function place(x,y,z){
   if(x<xmin||x>xmax||y<ymin||y>ymax)return null
   const skirt=x>152.25&&x<153.21&&((y<=-17.36&&y>=-100.3)||(y>=22.5&&y<=58.7))
   if(!outside(x,-y)){
     // Keep the ceremonial pair closed. Either glass side door reaches
     // the same cross aisle. Leave clearance for the open paired leaves.
     if(x>139&&x<167.32){
        const u=Math.abs(y+3.0111)
        if(x>145.56&&x<147.57&&u<3.42&&(u>2.84||x>146.63))return null
        if(x>145.56&&x<147.87&&u>5.12&&u<6.99)return null
        if(Math.abs(x-142.49)<2.21&&Math.abs(y+15.14)<.81)return null
        if(y< -16.21&&y> -17.6&&Math.abs(x-142.49)<2.65)return null
        if(x>146.72&&x<147.42&&u>5.89&&u<9.52&&(u<7.19||u>8.36))return null
        if(x>144.28&&x<147.59&&u>=3.42&&u<=5.12)return {x,y,z:threshold,k:core.cell(x,y)}
        // Front basin with coved corners, planted flanks and the stone screen.
        if(x>155.44&&x<160.98&&u<5.75&&Math.hypot(Math.max(0,Math.abs(x-157.92)-1.50),Math.max(0,u-4.75))<1)return null
        if(x>157.24&&x<161.06&&u<15.96)return null
        if(x>160.51&&x<165.56&&Math.hypot(Math.max(0,Math.abs(x-163.02)-.185),Math.max(0,u-10.72))<2.37)return null
        if(x>165.18&&u<15.95)return null
        // Replace the old pool's blocked cells with the current side access.
        if(x>155.3&&x<165.46&&u<15.93)return {x,y,z:threshold,k:core.cell(x,y)}
     }
     const p=core.place(x,y,z)
     if(p?.z< -3.5){
       // The equipment stops clear of the corridor behind the gym.
       if(y<=-21.25&&y>=-23.7&&[88.48,90.47,94.35,96.37].some(u=>Math.abs(x-u)<.56))return null
       if(x>76.26&&x<78.23&&y<=-5.71&&y>=-13.74)return null
     }
     // Override only the submerged-level path, preserving the garden above it.
     if(x>=79.4&&x<=109.8&&y<=-12.6&&y>=-21.16&&
        (Number.isFinite(z)?z< -3.5:!p||p.z< -3.5))
        return onBank(x,-y)?{x,y,z:-4.155,k:core.cell(x,y,-4.155)}:null
     if(skirt&&p&&p.z<2.5)return null
     if(p)p.z=lowerLevel(x,p.z,-y)
     return p
   }
   if(skirt||wet(x,-y))return null
   return roof(x,y,true)===-Infinity?{x,y,z:ground(x,-y)+bridgeHeight(x,-y),k:-1}:null
 }
 function move(p,dx,dy){
   const n=Math.ceil(Math.hypot(dx,dy)/(core.spacing*.4))
   function step(x,y){
     const q=place(x,y,p.z)
     if(!q)return
     // Each substep is axial and < half a cell. Compare the finished
     // elevations, including the verge where the static grid meets live grade.
     if(Math.abs(p.z-q.z)>.32001)return
     Object.assign(p,q)
   }
   for(let i=0;i<n;i++){
     if(dx)step(p.x+dx/n,p.y)
     if(dy)step(p.x,p.y+dy/n)
   }
   return p
 }
 return {...core,place,move,roof,bounds,datum,ground}
}
