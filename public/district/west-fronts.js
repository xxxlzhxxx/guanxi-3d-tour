import * as T from 'three'
import {courtBeds,courtRails} from './xisanqi.mjs?v=2403'

// All non-rectangular details of a district share one buffer. Coordinates
// are local to a facade, +z towards the street and y=0 at the eaves.
export function elevations(){
 const xyz=[],rgb=[],palette=new Map()
 function surface(locate){
   const basis=locate(0,0,0,1,1,1).elements
   const tri=(a,b,c,col)=>{
     if(!palette.has(col))palette.set(col,new T.Color(col))
     const {r,g,b:blue}=palette.get(col)
     for(const [x,y,z] of [a,b,c]){
       xyz.push(basis[12]+basis[0]*x+basis[8]*z,basis[13]+y,basis[14]+basis[2]*x+basis[10]*z)
       rgb.push(r,g,blue)
     }
   }
   function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
   function strip(x,y,u,v,z,thickness,col){
     const k=thickness*.5/Math.hypot(u-x,v-y),dx=k*(y-v),dy=k*(u-x)
     quad([x-dx,y-dy,z],[u-dx,v-dy,z],[u+dx,v+dy,z],[x+dx,y+dy,z],col)
   }
   function arc(x,y,z,r,ry,width,col,circle=false){
     const n=circle?16:12
     function point(i,w){
       const t=Math.PI*i*(circle?2:1)/n
       return [x+Math.cos(t)*(r-w),y+Math.sin(t)*(ry-w),z]
     }
     for(let j=0;j<n;j++)quad(point(j,0),point(j+1,0),point(j+1,width),point(j,width),col)
   }
   return {tri,quad,strip,arc}
 }
 function finish(parent){
    if(!xyz.length)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.computeVertexNormals()
    const m=new T.Mesh(g,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
    m.name='西三旗 · 山墙、弧窗与细部'
    m.receiveShadow=true
    parent.add(m)
 }
 return {surface,finish}
}

const limestone=0xece4d3,slate=0x414450,ink=0x313338,glass=0x52626d,milk=0xf3efe5
// A projecting cross gable. The two visible slopes die into the main ridge.
function gable(f,x,y,z,w,rise,run,col,eye){
 const {tri,quad,strip,arc}=f
 const L=[x-w/2,y,z],R=[x+w/2,y,z],P=[x,y+rise,z]
 tri(L,R,P,col)
 for(const side of [-1,1]){
   const a=x+side*w/2
   quad([a,y,z],[a,y,z-run],[x,y+rise,z-run],P,slate)
   strip(a,y,x,y+rise,z+.035,eye?.32:.15,milk)
   strip(a,y-.16,x,y+rise-.16,z+.041,eye?.085:.05,0x948878)
 }
 if(eye){
   arc(x,y+.98,z+.04,.58,.51,.51,ink,true)
   arc(x,y+.98,z+.06,.62,.55,.16,limestone,true)
 }
}
// Buff stone end bays, brick piers and recessed balconies. The long
// six-floor rows have paired bays. The shorter stacked homes retain
// individual gables, dormers and entries instead of a full-height podium.
function gardenRow(b,face,box,near){
 const {w,h,f,d}=b,pitch=h/f,flats=f===6
 const n=Math.max(2,Math.round(w/(flats?13:10.8))),step=w/n
 const stone=0xcebaa3,cap=0xe1d3bf,brick=flats?0x905d49:0x825144,bronze=0x473c36
 box(0,0,.04,w+.81,d+.88,.3,slate)
 box(0,0,3,w+.53,.37,.25,0x45454a)
 box(0,0,-.22,w+.76,d+.72,.22,cap)
 box(0,0,-h+.28,w+.49,d+.54,.55,0x74695e)
 for(const end of [1,3]){
   const {trim,strip}=face(end)
   for(const k of [-1,1]){
     strip(k*(d*.5+.31),-.07,0,3.14,.22,.31,cap)
     trim(k*(d/2-.37),-h/2,.125,.82,h,.32,stone)
   }
   trim(0,.02,.23,d+.8,.36,.45,cap)
   trim(0,1.02,.18,1.08,1.24,.23,stone)
   for(let k=-2;k<=2;k++)trim(k*.156,1.02,.31,.066,.87,.06,bronze)
 }
 for(const side of [0,2]){
   const front=face(side),{trim}=front
   trim(0,pitch-h,.19,w,.28,.53,stone)
   for(let j=0;j<n;j++){
     const x=(j+.5-n*.5)*step
     const gabled=flats?j===0||j===n-1:j%2===side/2
     if(gabled)gable(front,x,-.08,1.17,step*.63,3.04,d/2+1.16,brick,true)
     else {
       trim(x,.77,-.4,2.84,1.61,1.62,stone)
       trim(x,.77,.445,2.2,1.23,.105,glass)
       gable(front,x,1.57,.58,3.33,1.22,3.8,brick,false)
     }
     const bay=Math.min(3.52,step*.33),wall=step*.65
     trim(x,-h*.5,.405,wall,h,.86,brick)
     for(const k of [-1,1]){
       trim(x+k*(wall/2-.18),-h*.5,.96,.35,h,.33,stone)
       trim(x+k*(bay*.5+.35),-h*.5,.99,.54,h,.46,brick)
     }
     trim(x,-h*.5,.86,bay,h-.26,.16,bronze)
     for(let i=0;i<f;i++){
       const y=i*pitch-h
       trim(x,y+pitch*.49,.99,bay-.32,pitch-.56,.14,glass)
       trim(x,y+pitch*.48,1.09,.1,pitch-.48,.09,bronze,near)
       trim(x,y+pitch*.75,1.09,bay-.26,.082,.08,bronze,near)
       const out=side===0&&(!gabled||i===f-1)?1.94:1.28
       trim(x,y+.12,(out+.8)/2,bay+.54,.24,out-.8,stone)
       if(i){
         trim(x,y+1.11,out-.09,bay+.32,.087,.092,ink)
         trim(x,y+.31,out-.09,bay+.29,.064,.068,ink,near)
         for(let l=-7;l<=7;l++)trim(x+l*bay/14,y+.706,out-.09,.042,.824,.052,ink,near)
         for(const k of [-1,1])trim(x+k*(bay/2+.12),y+1.11,(out+.86)/2,.075,.076,out-.86,ink,near)
       }
     }
     trim(x,.04,.81,wall+.33,.28,.95,cap)
     trim(x,-h+pitch-.18,1.33,bay+.94,.25,1.33,stone)
     for(const k of [-1,1])trim(x+k*(bay*.5+.17),-h+pitch*.46,1.27,.42,pitch-.22,.94,stone)
   }
 }
}
export function houses(b,face,box,near){
 if(b.finish==='feili'&&(b.f===6||b.x> -651))return gardenRow(b,face,box,near)
 const {w,d,h,f,finish}=b
 const feili=finish==='feili',villa=finish==='villas'
 const pitch=h/f
 box(0,0,.02,w+.74,d+.66,.31,slate)
 box(0,0,-.22,w+.51,d+.49,.24,milk)
 box(0,0,.25-h,w+.25,d+.24,.49,0x8f867b)
 if(feili)box(0,0,3.02,w+.45,.31,.21,slate)
 const count=Math.max(2,Math.round(w/(feili?10.2:14.9))),step=w/count
 for(const side of [0,2]){
   const front=face(side),{trim,arc,quad,strip}=front
   trim(0,pitch-h,.16,w,.23,.4,limestone)
   for(let j=0;j<count;j++){
      const x=(j+.5-count/2)*step
      if(feili){
        const brick=j%3===1?0x965245:0x8e5040
        const width=Math.min(step*.7,6.45)
        // White stone portals, paired window surrounds and dark shutters.
        const tall=f>=4,terrace=tall&&j%2===side/2
        if(!terrace)gable(front,x,-.16,1.18,width+.63,3.19,d/2+1.18,brick,true)
        else {
           trim(x,-.07,.55,width+.49,.27,1.64,limestone)
           trim(x,1.06,-.69,2.82,2.1,2.06,brick)
           trim(x,1.09,.38,1.85,1.48,.13,glass)
           gable(front,x,2.03,.56,3.07,1.02,3.1,brick,false)
        }
        trim(x,-h/2,.555,width,h,1.13,brick)
        for(let k=1;k<f;k++){
          const y=-h+(k+.52)*pitch,last=k===f-1
          const pane=last?2.56:1.54
          for(const pos of last?[x]:[x-1.44,x+1.44]){
            trim(pos,y,1.14,pane+.35,2.18,.17,limestone)
            trim(pos,y,1.244,pane,1.89,.072,0x374554)
            trim(pos,y,1.29,.072,1.89,.053,0x95897a,near)
            trim(pos,y+.49,1.29,pane,.067,.05,0x9f9991,near)
            trim(pos,y-1.05,1.3,pane+.51,.158,.41,limestone,near)
          }
          if(terrace){
             trim(x,y-1.17,1.52,5.94,.24,1.26,limestone)
             trim(x,y-.29,2.1,5.87,.098,.12,ink)
             for(let n=-10;n<=10;n++)trim(x+.29*n,y-.68,2.1,.049,.77,.049,ink,near)
          }
          if(last)for(const l of [-1,1])trim(x+l*1.83,y,1.17,.66,1.9,.23,0x4a3a35)
        }
        trim(x,pitch*.5-h,1.15,width+.06,pitch,.16,limestone)
        trim(x,1.14-h,1.25,2.27,2.28,.21,ink)
        arc(x,2.28-h,1.36,1.135,.61,.61,ink)
        arc(x,2.28-h,1.38,1.39,.84,.235,0xcac1ad)
        for(const l of [-1,1])trim(x+l*1.28,1.14-h,1.37,.28,2.28,.29,0xcac1ad)
        if(!terrace){
            trim(x,3.1-h,1.44,3.81,.21,.95,milk,near)
            for(const l of [-1,1])trim(x+l*1.65,1.49-h,1.57,.27,3,.33,limestone,near)
            trim(x,-2.05,1.37,2.65,.24,.45,0x736051,near)
            for(let t=-3;t<=3;t++)trim(x+t*.35,-1.86,1.42,.42,.24,.31,t%2?0x54753f:0x6c7939,near)
        }
        continue
      }
      // A cream cornice, folded slate mansard and paired dormer lights.
      for(const l of [-1,1]){
        const u=x+l*step*.285
        trim(u,.88,-.52,2.22,1.8,1.47,limestone)
        trim(u,.89,.25,1.64,1.49,.09,glass)
        trim(u,.89,.32,.09,1.55,.085,milk,near)
        trim(u,1.83,-.4,2.52,.23,1.59,slate)
        if(!villa)trim(u,-h/2,.078,.32,h,.31,limestone)
      }
      // Segmented bow windows with stone sills and wrought iron guard rails.
      const rad=villa?2.08:2.47
      const point=(i,y,z=0)=>[x+rad*(i/2-1),y,z+.15+1.1*Math.sin(i*Math.PI/4)]
      const ribbon=(lo,hi,col,out=0)=>{
        for(let n=0;n<4;n++)quad(point(n,lo,out),point(n+1,lo,out),point(n+1,hi,out),point(n,hi,out),col)
      }
      ribbon(-h,0,limestone)
      for(let k=0;k<f;k++){
        const y=k*pitch-h
        ribbon(y+.47,y+pitch-.37,k%2?0x5a6466:0x727f85,.026)
        ribbon(y+.21,y+.47,milk,.15)
        ribbon(y+.10,y+.22,0x847566,.11)
        for(let t=0;t<5;t++){
          const [u,,z]=point(t,y)
          trim(u,y+pitch*.5,z+.05,t===0||t===4?.27:.11,pitch,.19,milk,near)
        }
        if(k%2){
           ribbon(y+1,y+1.11,ink,.22)
           ribbon(y+.4,y+.5,ink,.22)
           for(let n=0;n<4;n++)for(let a=0;a<4;a++){
             const [u,,z]=point(n,0,.22),[v,,s]=point(n+1,0,.22)
             const q=a/4
             trim(u+(v-u)*q,y+.75,z+(s-z)*q,.052,.59,.052,ink,near)
           }
        }
      }
      ribbon(-.33,0,milk,.11)
      for(let n=0;n<4;n++)front.tri([x,0,-.1],point(n,0,.11),point(n+1,0,.11),slate)
      if(villa){
        arc(x,-.18,1.18,2.26,1.19,1.19,glass)
        arc(x,-.18,1.19,2.41,1.35,.24,milk)
      }
      if(side===2||villa){
         const u=x-step*.325
         trim(u,1.3-h,.14,1.88,2.6,.31,ink)
         trim(u,2.76-h,.72,2.71,.19,1.51,limestone)
         for(const l of [-1,1])trim(u+l*1.11,1.32-h,1.24,.24,2.65,.24,limestone,near)
      }
   }
 }
}

export function chengyuan(b,face,box,near){
 const {w,d,h}=b,{trim,arc,quad}=face(0)
 const salmon=0xd99681,tile=0x9c5445,teal=0x34748d,frame=0xbdd1d0
 box(0,0,.14,w+.89,d+.91,.45,limestone)
 box(0,0,.38,w-1.3,d-1.3,.12,0x8a8381)
 box(0,d*.21,1,48,d*.56,1.32,salmon)
 box(0,d*.21,1.76,49,d*.58,.36,milk)
 for(const k of [-1,1]){
   const x=k*22.8
   trim(x,(8-h)/2,.86,8,h+8,1.88,salmon)
   trim(x,8.12,1.05,8.86,.64,2.21,milk)
   trim(x,8.66,.99,8.37,.32,2.05,limestone)
   for(let j=0;j<8;j++){
     const y=5.06-3.67*j
     trim(x,y,1.84,2.95,1.96,.22,0x2c5166)
     if(!j)arc(x,y+.97,1.97,1.475,1.21,1.21,0x2c5166)
     trim(x,y,1.99,.075,1.95,.11,0x796b61,near)
     trim(x,y-1.12,1.99,3.39,.19,.42,limestone,near)
   }
 }
 // Segmented blue glass oriel between two pink masonry towers.
 const p=(n,y)=>[7.6*Math.sin(n*.2),y,3.1*Math.cos(n*.2)+.26]
 for(let n=-7;n<7;n++){
   const band=(low,high,col)=>quad(p(n,low),p(n+1,low),p(n+1,high),p(n,high),col)
   for(let j=0;j<3;j++){
      const y=-12.3+3.76*j
      band(y,y+2.85,n%3===0?0x2d6380:teal)
      band(y+2.85,y+3.76,frame)
   }
   const [x,,z]=p(n,0)
   trim(x,-6.7,z,.075,11.25,.12,0x95b0b8,near)
 }
 trim(0,1.37,.74,35,.62,1.81,milk)
 for(const x of [-8.25,-2.75,2.75,8.25])trim(x,2.37,1.24,.14,1.52,.14,0x806350,near)
 trim(0,4.17-h,.47,w,8.4,1.15,tile)
 for(let i=-5;i<=5;i++){
   const x=i*6.24
   if(Math.abs(i)>1)trim(x,3.83-h,1.09,5.44,7.6,.19,glass)
   for(const k of [-1,1])trim(x+k*2.93,4.27-h,1.12,.36,8.55,.43,limestone)
 }
 trim(0,8.71-h,.77,w+.5,.54,1.66,limestone)
 trim(0,5.4-h,2.1,27,10.8,4.15,tile)
 trim(0,11.23-h,2.35,28.4,.99,4.91,limestone)
 for(const x of [-8.7,0,8.7]){
   const z=4.23
   trim(x,3.65-h,z,7.11,7.34,.15,x?0x204969:ink)
   arc(x,7.3-h,z+.1,3.56,3.14,3.14,x?0x204969:ink)
   arc(x,7.3-h,z+.15,3.83,3.37,.28,limestone)
   if(x){
     for(const l of [-1,0,1])trim(x+l*1.81,4.88-h,z+.17,.095,l?9.44:10.4,.09,0x5a6669)
     for(const level of [3.6,7.3])trim(x,level-h,z+.2,7.16,.18,.16,0x495357)
   }
   for(const k of [-1,1]){
     trim(x+k*3.86,5.43-h,z+.1,.6,10.86,.84,milk)
     trim(x+k*3.86,1.12-h,z+.19,.93,2.24,.91,0x67554f)
   }
 }
 trim(0,3.51-h,4.81,7.06,.42,2.46,limestone)
 for(let i=-1;i<=1;i++)trim(i*2.05,1.6-h,4.35,1.86,3.17,.25,teal)
}

export function mixc(b,face,box,near){
 const {w,d,h,id}=b,cut=id==='万象汇转角'
 const pearl=0xe6e7e4,silver=0xbabcbf,graphite=0x434a54,bronze=0xcba675
 box(0,0,-.22,w+.72,d+.72,.58,silver)
 if(id==='万象汇北厅')return
 for(let i=0;i<4;i++){
   const {span,trim,strip}=face(i)
   if(cut&&i!==0)continue
   const z=cut?1.3:.47
   trim(0,5.74-h,z,span+.47,.32,z*2,graphite)
   for(let x=-span/2+1;x<span/2;x+=3.1)trim(x,2.8-h,z, .13,5.6,.14,silver,near)
   if(cut){
      // Deep double-height storefront and a glazed diagonal lattice wrapping
      // the upper corner. Clip each diagonal to the same rectangular aperture.
      const W=span/2,H=h-5.9
      trim(0,-H/2,.74,span,H,1.56,0x315872)
      for(let x=-W;x<=W;x+=2.35)trim(x,-H/2,1.58,.12,H,.14,0x527d94)
      for(let y=-4.15;y>-H;y-=4.15)trim(0,y,1.59,span,.13,.15,0x253e52)
      for(const side of [-1,1])for(let k=-H;k<span;k+=2.32){
         const a=Math.max(0,-k),t=Math.min(H,span-k)
         if(t-a>.02)strip(side*(k+a-W),-a,side*(k+t-W),-t,1.72,.074,0xa3b8ca)
      }
      trim(0,-.21,1.08,span+.52,.62,2.19,pearl)
      for(const k of [-1,1])trim(k*W,-H/2,1.01,.68,H,2.05,pearl)
      // The smaller luminous box sits in front of the diagonal screen.
      const start=-4.4,end=W+.57,center=(start+end)/2
      trim(center,-H*.59,2.3,end-start,H*.82,1.26,graphite)
      trim(center,-H*.59,2.99,end-start-.31,H*.82-.37,.84,pearl)
      trim(center,-H*.18,2.73,end-start+.27,.19,2.05,bronze)
      for(let j=start+.49;j<end;j+=1.92)trim(j,-H*.59,3.43,.072,H*.82-.38,.092,0x889399)
      for(let j=-H+3.39;j<-H*.18;j+=3.29)trim(center,j,3.43,end-start-.28,.07,.092,0x83919b)

      trim(0,5.15-h,2.91,21,.47,6,graphite)
      trim(0,4.9-h,2.97,20.74,.12,5.75,bronze)
      trim(0,2.46-h,1.11,19,4.88,2.25,graphite)
      for(let k=-4;k<=4;k++){
        trim(k*1.98,2.23-h,2.29,1.81,4.42,.27,0x86a8b0)
        trim(k*1.98,3.1-h,2.45,1.84,.093,.08,graphite)
        trim(k*1.98,1.49-h,2.45,.074,3.03,.08,graphite)
      }
      for(let n=-5;n<=5;n++)trim(n*1.81,4.77-h,4.54,.63,.17,.22,0xffe0a6)
      for(const k of [-1,1])trim(k*9.78,2.45-h,5.55,.35,4.89,.35,graphite)
      continue
   }
   const west=id==='万象汇西馆'&&i===3,south=id==='万象汇南馆'&&i===0
   const end=id==='万象汇南馆'&&i===1
   const main=west||south||end
   const offset=west?-1:1, extent=span*.69
   // Projected silver upper box and the recessed champagne soffit.
   const x=offset*(span-extent)/2
   trim(x,-4.91,.95,extent+.4,9.91,2.08,main?pearl:silver)
   trim(x,-9.96,.92,extent+.4,.19,2.08,bronze)
   trim(x,-10.38,.18,extent,.61,.41,graphite)
   for(let j=-extent/2+1;j<extent/2;j+=1.74)trim(x+j,-4.94,2.02,.066,9.73,.11,silver,near)
   if(!main)continue
   const u=offset*span*.26,ww=end?17:26
   // Recessed multi-storey glazing and pale structural blades.
   const mid=13.87-h
   trim(u,mid,.39,ww+1.2,14.91,.94,graphite)
   trim(u,mid,.95,ww,13.66,.31,0x315872)
   const bays=Math.round(ww/2.16)
   for(let j=0;j<=bays;j++)trim(u+(j/bays-.5)*ww,mid,1.26,.18,13.88,.73,silver)
   for(const j of [-1,0,1])trim(u,mid+j*3.47,1.12,ww,.16,.26,graphite)
   trim(u,mid-7.16,1.24,ww+1.2,.41,2.59,bronze)
   if(end)continue
   const v=-offset*(span*.31)
   trim(v,-(h-6)/2,1.34,28,h-6,2.84,pearl)
   for(let j=-6;j<=6;j++)trim(v+j*2.1,-(h-6)/2,2.79,.067,h-6,.13,0x8d989f,near)
   for(let y=-3.5;y>6-h;y-=3.5)trim(v,y,2.79,27.93,.059,.13,0x949fa5,near)

   trim(v,5.88-h,2.21,28.1,.28,4.49,bronze)
 }
}

// Clock crest and two lower pedestrian wickets. The central gate leaves
// are folded inward, so the paved axis remains open in walking mode.
export function mapleEntrance(b,face,box,near,shrubs){
 const {w,d,h}=b,iron=0x302f2c,gilt=0xb49757,base=0x93816d
 for(const [y,k,height,c] of [[.21,.23,.42,base],[.69,.13,.52,0xc2ad93],[1.07,.2,.21,limestone],
    [h-1,.081,.14,base],[h-.3,.18,.19,limestone],[h-.07,.27,.21,0xe8deca],[h+.14,.21,.18,base]]){
   box(0,0,y-h,w+2*k,d+2*k,height,c)
 }
 for(const side of [-1,1]){
    box(side*(w*.5-.107),d*.5,3.06-h,.17,.23,3.66,milk)
    box(0,side*(d*.5+.017),2.77-h,w*.61,.088,2.69,0xb5a38d)
    box(0,side*(d*.5+.055),2.77-h,w*.51,.08,2.46,0xddd2bf)
 }
 box(0,0,.4,.67,.65,.36,iron)
 box(0,0,.92,.53,.51,.71,0xe2c79a)
 for(const i of [-1,1])for(const j of [-1,1])box(i*.26,j*.25,.92,.064,.059,.81,iron)
 box(0,0,1.31,.77,.76,.12,iron)
 box(0,0,1.48,.47,.46,.22,gilt)
 box(0,0,1.74,.107,.106,.33,iron)
 if(b.id!=='主门南柱')return
 const {arc,strip,tri}=face(0)
 const x=5.45,Y=v=>v-h
 // Keep the greenery with the near gate batch, including when the
 // neighbourhood is hidden. Planting positions are symmetric across the walk.
 const bush=(u,v,y,a,r,d,c)=>box(x+u,v,Y(y),a,d,r,c,shrubs)
 for(const [u,v,width,depth] of courtRails){
   if(v===0)box(x+u,v,Y(.38),width,depth,.76,base)
   else for(const y of [.38,2.7,3.01])box(x+u,v,Y(y),width,depth,.086,iron)
 }
 for(const [u,v,width,depth] of courtBeds){
    box(x+u,v,Y(.26),width,depth,.52,0xbcae97)
    box(x+u,v,Y(.56),width-.22,depth-.22,.083,0x554d38)
    for(let i=-2;i<=2;i++)for(const side of [-1,1]){
       bush(u+side*.49,v+i*.82,.84,.663,.53,.68,(i+side>0)?0x667b39:0x4b6435)
    }
    bush(u,v,1.36,.84,1.22,.84,0x365b38)
    bush(u,v,1.99,.65,.94,.65,0x41683f)
 }
 for(let i=0;i<8;i++){
    bush(17.63+i*.79,-.23,.57,.77,.71,.88,i%3?0x597140:0x697b39)
    bush(-17.63-i*.68,-.23,.57,.77,.71,.88,i%3?0x597140:0x697b39)
 }
 for(const u of [18.3,22.43,-18.3,-21.6,17.75,25.6,33,42,49.7,57]){
    const v=Math.abs(u)>18&&Math.abs(u)<23?-.3:18
    bush(u,v,1.17,.88,1.6,.93,0x39583a)
    bush(u,v,2.12,.64,1.32,.72,0x466843)
 }
 for(const [a,b] of [[17.4,26],[32.7,42.5],[49,57.3]])for(let u=a;u<b;u+=1.06)
    bush(u,17.9,.46,.97,.69,1.02,Math.round(u)%2?0x678045:0x586f3f)
 function ring(u,y,r,t,c,z=.38){arc(x+u,Y(y),z,r,r,t,c,true)}
 function line(a,y,u,v,t,c,z=.37){strip(x+a,Y(y),x+u,Y(v),z,t,c)}
 function arch(a,y,r,ry){
    for(const side of [-1,1]){
       const z=side===1?.26:-2
       arc(x+a,Y(y),z,r,ry,.18,iron)
       arc(x+a,Y(y),z+.014,r-.055,ry-.055,.036,gilt)
       arc(x+a,Y(y),z,r-.61,ry-.61,.11,iron)
       const n=Math.floor(r*5)
       for(let j=1;j<n;j++){
          const t=Math.PI*j/n,c=Math.cos(t),s=Math.sin(t)
          line(a+(r-.13)*c,y+(ry-.13)*s,a+(r-.65)*c,y+(ry-.65)*s,.064,iron,z)
          if(j%2===0)ring(a+(r-.39)*c,y+(ry-.39)*s,.116,.05,gilt,z+.03)
       }
    }
    for(const k of [-1,1]){
      box(x+a+k*(r-.37),0,Y(y),.98,2.38,.22,iron)
      box(x+a+k*(r-.37),0,Y(y-.21),.68,2.1,.2,gilt)
    }
 }
 arch(0,6.08,4.86,2.4)
 for(const k of [-1,1]){
   arch(k*8.02,4.08,2.24,1.58)
   // Stone plinths and spear-head balustrades at the two ends.
   const u=x+k*13.51
   box(u,0,Y(.82),5.86,1.21,.14,milk)
   for(const y of [1.1,3.29,3.64])box(u,0,Y(y),5.47,.17,.13,iron)
   for(let i=-10;i<=10;i++){
      const j=u+i*.238
      box(j,0,Y(2.36),.059,.078,2.92,iron)
      box(j,0,Y(3.91),.09,.103,.19,gilt,near)
   }
   for(let n=-2;n<=2;n++)ring(k*13.51+n*.87,2.24,.4,.064,gilt,-.78)
   // Paired rolled brackets around the central medallion.
   for(let i=0;i<4;i++){
      const a=k*(1.33+.73*i),y=9.32-.36*i
      ring(a,y,.61,.105,iron)
      ring(a,y,.42,.058,gilt)
      line(a,y+.39,a,7.51-.21*i,.114,iron)
      line(a-.2,y+.47,a,y+1.04,.18,gilt)
      line(a+.2,y+.47,a,y+1.04,.18,gilt)
   }
   line(0,11.15,k*4.74,7.08,.12,iron)
   // Open gate leaves running back along either side of the driveway.
   for(let i=0;i<22;i++){
      const v=-.62-i*.185,H=3.48+.31*Math.cos(i*.28)
      box(x+k*4.59,v,Y(H/2+.13),.06,.061,H,iron)
      box(x+k*4.59,v,Y(H+.18),.115,.115,.18,gilt,near)
   }
   for(let i=0;i<=30;i++){
      bush(k*10.51,-25-i*1.89,.45,.79,.61,1.47,i%3===0?0x516b40:0x627947)
   }
 }
 ring(0,9.52,1.52,1.52,iron)
 ring(0,9.52,1.38,.16,gilt,.43)
 ring(0,9.52,1.09,1.09,0xffedc9,.46)
 for(let j=0;j<12;j++){
    const a=j*Math.PI/6,c=Math.cos(a),s=Math.sin(a)
    line(.86*c,9.52+.86*s,1.01*c,9.52+1.01*s,.066,iron,.51)
 }
 line(-.46,9.93,0,9.52,.102,iron,.53)
 line(0,9.52,.69,9.92,.082,iron,.53)
 tri([x-.49,Y(10.86),.45],[x+.49,Y(10.86),.45],[x,Y(11.97),.45],gilt)
}

export function whiteHouse(b,face,box,near){
 const {w,d,h,f}=b,corner=w<15,quoin=0xd6cdbc,pane=0x475762,base=0x93877b
 for(const [y,off,t,c] of [[.29,.26,.58,base],[.75,.18,.37,quoin],[1.03,.23,.19,milk],
    [h/3+.07,.21,.27,quoin],[h/3+.27,.27,.137,milk],[h-.81,.19,.16,quoin],[h-.39,.36,.34,milk],
    [h-.09,.46,.17,0xbcae9a],[h+.05,.49,.16,milk]]){
    box(0,0,y-h,w+off*2,d+off*2,t,c)
 }
 for(let side=0;side<4;side++){
    const {span,trim,arc,strip,tri}=face(side)
    const count=span>20?7:span>15?5:3,step=(span-1.03)/count
    for(let j=0;j<count;j++){
       const u=(j-(count-1)/2)*step
       const ww=Math.min(1.89,step*.59),pitch=h/f
       for(let level=0;level<f;level++){
          if(!level&&u===0&&(side===0||corner&&side===3))continue
          const y=(level+.5)*pitch-h
          const round=level===2||level===0
          trim(u,y,.09,ww+.39,pitch*.642,.22,quoin)
          trim(u,y,.206,ww,pitch*.586,.104,pane)
          trim(u,y,.288,.077,pitch*.59,.071,limestone,near)
          trim(u,y+.53,.286,ww,.074,.067,limestone,near)
          trim(u,y-pitch*.33,.25,ww+.56,.19,.49,milk)
          if(round){
             const spring=y+pitch*.291
             arc(u,spring,.271,ww/2,.57,.57,pane)
             arc(u,spring,.29,ww/2+.21,.78,.21,milk)
             trim(u,spring+.72,.32,.22,.28,.24,limestone)
          }else trim(u,y+pitch*.337,.25,ww+.49,.22,.46,milk)
       }
       if((side%2===0&&j%2===0)||(side%2&&j%2)){
          trim(u,.91,-.31,1.99,1.91,1.46,milk)
          trim(u,.95,.49,1.51,1.52,.19,pane)
          trim(u,.95,.58,.091,1.53,.09,limestone)
          gable(face(side),u,1.78,.64,2.34,.86,1.93,limestone,false)
       }
    }
    for(const k of [-1,1]){
        const u=k*(span*.5-.23)
        trim(u,-h*.5,.21,.64,h-.81,.51,quoin)
        for(let y=1;y<h-.66;y+=.64)trim(u,y-h,.42,.74,.58,.19,milk,near)
    }
    if(!(side===0||corner&&side===3))continue
    const width=corner?7.44:9.53,height=corner?h-.26:h*.68,top=height-h
    trim(0,2.01-h,.36,3.55,4.12,.91,pane)
    trim(0,1.65-h,.86,.09,3.28,.09,limestone)
    trim(0,3.42-h,.86,3.55,.093,.09,limestone)
    trim(0,.19-h,1.19,width+.5,.38,2.85,base)
    trim(0,.42-h,1.08,width,.19,2.52,limestone)
    for(const k of [-1,1])for(const dx of [0,1.21]){
       const u=k*(width/2-.68-dx)
       trim(u,(top-h)/2,1.72,.58,height,.68,milk)
       for(const [y,r,t] of [[.7,.91,.42],[1,.77,.21],[height-.8,.8,.25],[height-.54,1.04,.24]]){
          trim(u,y-h,1.72,r,t,r,quoin)
       }
    }
    trim(0,top-.22,1.06,width,.61,2.73,milk)
    trim(0,top+.13,1.09,width+.48,.15,2.91,quoin)
    const l=width/2+.17
    tri([-l,top+.2,2.45],[l,top+.2,2.45],[0,top+2.08,2.45],limestone)
    for(const k of [-1,1])strip(k*l,top+.2,0,top+2.08,2.5,.23,milk)
    arc(0,top+.94,2.48,.51,.49,.49,base,true)
    arc(0,top+.94,2.5,.55,.53,.13,milk,true)
    if(corner)continue
    trim(0,4.12-h,1.12,width-.02,.28,2.65,limestone)
    trim(0,5.21-h,2.24,width-.21,.15,.29,milk)
    for(let n=-14;n<=14;n++)trim(n*.31,4.69-h,2.24,.123,.94,.16,limestone,near)
 }
}
