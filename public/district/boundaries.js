import * as T from 'three'
import {ground} from './grade.mjs'
import {boundaryPlan,sections} from './property-lines.mjs?v=2801'

// One instanced bay of open ironwork. Box sections stay legible from either
// side and cast real gaps in the shadow. No blended sheets across footpaths.
function balusters(){
 const box=new T.BoxGeometry(),positions=[],normals=[],indices=[],count=26
 const {position:p,normal:n}=box.attributes
 for(let k=0;k<count;k++){
   for(let i=0;i<p.count;i++){
     positions.push((k+.5+.19*p.getX(i))/count-.5,p.getY(i),p.getZ(i))
     normals.push(n.getX(i),n.getY(i),n.getZ(i))
   }
   for(const j of box.index.array)indices.push(j+k*p.count)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 g.setIndex(indices)
 box.dispose()
 return g
}

// Recessed horizontal joints and a restrained mineral grain. Evaluate in
// bay metres so the masonry pattern does not stretch on long runs.
function masonry(){
 const m=new T.MeshLambertMaterial()
 m.customProgramCacheKey=()=> 'street-stone-v1'
 m.onBeforeCompile=shader=>{
   const varying='varying vec3 face;\n'
   shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float lengthM=abs(normal.x)>.5?length(instanceMatrix[2].xyz):length(instanceMatrix[0].xyz);
     face=vec3(uv*vec2(lengthM,instanceMatrix[1].y),normal.y);
   `)
   shader.fragmentShader=varying+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     if(abs(face.z)<.5 && diffuseColor.g>.12){
       bool brick=diffuseColor.r>diffuseColor.g*2.15;
       vec2 tile=brick?vec2(.26,.087):vec2(1.12,.46);
       vec2 p=face.xy/tile;
       p.x+=mod(floor(p.y),2.)*.5;
       vec2 d=abs(fract(p+.5)-.5)*tile;
       float aa=max(fwidth(face.x),fwidth(face.y));
       float line=1.-smoothstep(.002,.006+aa,min(d.x,d.y));
       float grain=fract(sin(dot(floor(face.xy*96.),vec2(12.93,71.19)))*43758.);
       diffuseColor.rgb*=(1.+(brick?.24:-.19)*line*(1.-smoothstep(.0,.04,aa))+
           (grain-.5)*.11*(1.-smoothstep(.0,.016,aa)));
     }
   `)
 }
 return m
}

// Each batch has a single material. Only repack the nearby bay details
// after crossing a 6 m threshold. Distant views keep continuous plinths,
// columns, caps and headers regardless of the camera direction.
function batch(root,enabled,name,geometry,radius=Infinity){
 const rows=[],matrix=new T.Matrix4(),tint=new T.Color()
 let mesh,last=null
 function add(a,offset,w,d,lo,hi,color,setback=0){
   const x=a.x+a.c*offset+a.s*setback,z=a.z-a.s*offset+a.c*setback
   const l=ground(x-a.c*w/2,z+a.s*w/2),r=ground(x+a.c*w/2,z-a.s*w/2)
   rows.push({area:a.area,x,z,c:a.c,s:a.s,w,d,lo,hi,color,l,r})
 }
 function fill(eye,force=false){
   if(!force&&last&&last.distanceToSquared(eye)<36)return
   if(eye)last=eye.clone()
   if(!mesh){
     mesh=new T.InstancedMesh(geometry,Number.isFinite(radius)?new T.MeshLambertMaterial():masonry(),rows.length)
     mesh.name=name
     mesh.castShadow=mesh.receiveShadow=true
     mesh.frustumCulled=false
     root.add(mesh)
   }
   let i=0
   if(!Number.isFinite(radius)||eye&&eye.y<radius+5)for(const t of rows){
     if(!enabled[t.area])continue
     const {x,z,w,d,c,s,lo,hi,l,r}=t
     if(Number.isFinite(radius)&&(x-eye.x)**2+(z-eye.z)**2+eye.y**2>(radius+w/2)**2)continue
     matrix.set(c*w,0,s*d,x, r-l,hi-lo,0,(hi+lo+l+r)/2, -s*w,0,c*d,z, 0,0,0,1)
     mesh.setMatrixAt(i,matrix)
     mesh.setColorAt(i++,tint.setHex(t.color))
   }
   mesh.visible=i>0
   mesh.count=i
   if(i){
     mesh.instanceMatrix.needsUpdate=true
     mesh.instanceColor.needsUpdate=true
   }
 }
 return {add,refresh:()=>fill(last,true),detail:eye=>fill(eye)}
}

// South elevation faces +Z. Footways and the barrier posts use the
// same reference frame as the collision grid, including in flight mode.
function siliconPortal(root,gate,base,trim,barriers){
 const g={...gate,c:1,s:0}
 const post=(x,z,w,d,h,overhead=false)=>barriers.push({...g,x:g.x+x,z:g.z+z,w,d,h,overhead})
 const low=(...p)=>base.add(g,...p),fine=(...p)=>trim.add(g,...p)
 const jamb=0x9a7461,stone=0xede1c9,cap=0x696059,iron=0x2d4843,glass=0x415e64
 // Short returns, recessed brick piers and a cantilevered, stepped cornice.
 for(const k of [-1,1]){
   post(k*5,0,1.38,2.08,5.48)
   low(k*5,1.38,2.08,-.05,5.48,jamb)
   low(k*5,1.58,2.21,.02,.56,cap)
   for(const y of [.60,4.16,4.41,5.37])fine(k*5,1.6,2.24,y,y+.135,stone)
   fine(k*5,.82,.08,.96,3.91,stone,1.061)
   fine(k*5,.61,.07,1.1,3.78,cap,1.13)
   for(const dy of [1.48,3.36])fine(k*5,.33,.11,dy,dy+.26,0xffe2a2,1.16)
   const p=k*8.39
   post(p,0,5.46,.64,2.31)
   low(p,5.46,.64,0,2.31,jamb)
   low(p,5.58,.86,2.23,2.4,stone)
   low(p,.46,.98,.1,2.55,stone)
   for(const dx of [-1.55,1.55])fine(p+dx,2.07,.71,.51,1.94,0xc9ad92)
   for(let i=0;i<6;i++)fine(p+(i-2.5)*.89,.072,.72,.42,2.06,cap)
 }
 post(0,0,14.9,4.04,5.86,true)
 low(0,14.5,3.83,4.43,4.66,stone)
 low(0,13.84,3.38,4.66,5.57,iron)
 low(0,14.96,4.06,5.57,5.82,cap)
 low(0,14.32,3.74,5.82,5.94,stone)
 for(const h of [4.69,5.48])fine(0,13.9,3.49,h,h+.045,0xd5b883)
 for(let k=-6;k<=6;k++)fine(k, .4, .6,4.38,4.44,0xffefc0,.93)
 // Glazed guard booth at the west edge, folding metal gate parked on
 // the east and a raised red/white boom clear of the walking axis.
 post(-3.17,-.48,2.02,3.52,3)
 low(-3.17,2.02,3.52,.03,.96,cap,-.48)
 low(-3.17,1.95,3.44,.96,2.64,glass,-.48)
 low(-3.17,2.34,3.9,2.64,2.91,iron,-.48)
 for(const k of [-1,1])for(const p of [-1,0,1]){
   fine(-3.17+k*.966,.094,.094,.89,2.67,stone,-.48+p*1.68)
   fine(-3.17+p*.927,.076,.096,.89,2.67,stone,-.48+k*1.729)
 }
 post(3.82,0,.62,3.08,1.67)
 for(let j=0;j<16;j++)fine(3.82+(j%2-.5)*.34,.112,.1,.18,1.64,iron,1.45-j*.19)
 for(const y of [.25,1.5])fine(3.82,.54,3.07,y,y+.096,0x8d9187)
 post(1.97,.94,.42,.58,1.25)
 fine(1.97,.42,.58,0,1.25,0xc47830,.94)
 for(let i=0;i<9;i++)fine(1.97,.096,.145,1.22+i*.31,1.53+i*.31,i%2?0xbb4732:stone,.94)
 if(typeof document==='undefined')return
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=128
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#2d4843';ctx.fillRect(0,0,1024,128)
 ctx.fillStyle='#ffdd9e';ctx.font='bold 95px "Songti SC",serif';ctx.textAlign='center';ctx.textBaseline='middle'
 Array.from('硅谷先锋').forEach((ch,i)=>ctx.fillText(ch,188+216*i,69))
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const sign=new T.Mesh(new T.PlaneGeometry(6,.75),new T.MeshLambertMaterial({map}))
 sign.position.set(g.x,ground(g.x,g.z)+5.1,g.z+1.72)
 sign.name='硅谷小区 · 南门匾额';sign.receiveShadow=true;root.add(sign)
 return sign
}
export function boundaries(root,enabled){
 let nameplate
 const {spans,gates}=boundaryPlan(),barriers=[...spans]
 const base=batch(root,enabled,'街区 · 墙身与门廊',new T.BoxGeometry())
 const trim=batch(root,enabled,'街区 · 石柱与压顶',new T.BoxGeometry(),310)
 const iron=batch(root,enabled,'街区 · 通透金属竖栏',balusters(),126)
 const hedge=batch(root,enabled,'街区 · 门侧绿篱',new T.DodecahedronGeometry(.58,0),138)
 const ends=new Set()
 for(const a of spans){
   const {w,finish}=a
   const [h,k,pitch,stone,cap,metal,post]=sections[finish]
   const solid=k===h,n=Math.max(1,Math.round(w/pitch)),step=w/n
   const foot=solid?.31:.35
   const box=(...args)=>base.add(a,...args),fine=(...args)=>trim.add(a,...args)
   // Split only across the grade transitions. Long horizontal surfaces
   // elsewhere need just one piece, irrespective of the number of bays.
   const pieces=Math.abs(a.x)<w/2+155?Math.ceil(w/5):1
   for(let j=0;j<pieces;j++){
     const width=w/pieces,p=-w/2+(j+.5)*width
     box(p,width,foot,-.09,k,stone)
     box(p,width,foot+.085,k-.025,k+.07,cap)
     fine(p,width,foot+.025,-.04,Math.min(k-.04,.22),0x746f68)
     if(solid){
       fine(p,width,foot+.035,h-.24,h-.178,cap)
       if(finish==='screen'||finish==='ashlar'){
         for(const y of [.64,1.27,1.9])fine(p,width,foot+.009,y,y+.017,0xa59a8a)
       }
     }else{
       box(p,width,.079,h-.108,h-.033,metal)
       fine(p,width,.055,k+.115,k+.174,metal)
       if(finish!=='office')fine(p,width,.053,h-.3,h-.254,metal)
     }
   }
   for(let j=0;j<=n;j++){
     const u=j*step-w/2
     if(j<n&&!solid)iron.add(a,u+step/2,step,.037,k+.055,h,metal)
     if(!j||j===n){
       const key=[a.area,(a.x+a.c*u).toFixed(2),(a.z-a.s*u).toFixed(2)].join()
       if(ends.has(key))continue
       ends.add(key)
     }
     const steel=finish==='office',y=h+(steel?.012:.105)
     box(u,post,post+.06,-.06,y,steel?metal:stone)
     if(!steel){
       fine(u,post+.085,post+.15,y-.035,y+.075,cap)
       fine(u,post+.05,post+.11,-.05,solid?.33:Math.max(k-.07,.18),cap)
       if(finish==='ivory'||finish==='garden'||finish==='brick'){
         fine(u,post+.04,post+.11,y-.22,y-.16,cap)
         fine(u,post-.042,post+.027,y+.05,y+.13,stone)
       }
     }
   }
 }
 for(const g of gates){
   const {kind,w,finish}=g
   if(g.area==='silicon'&&kind==='main'){
     nameplate=siliconPortal(root,g,base,trim,barriers)
     continue
   }
   const [h,,,stone,cap,metal]=sections[finish]
   const main=kind!=='side',portal=kind==='main'||kind==='drive',grand=kind==='longyue'
   const head=grand?6.6:portal?4.65:kind==='wicket'?3.05:h+.24
   const post=grand?1.26:portal?1.04:main?.72:.57
   const depth=grand?1.36:portal?1.48:post+.08
   const box=(...args)=>base.add(g,...args),fine=(...args)=>trim.add(g,...args)
   const block=(p,width,d,height,overhead=false)=>barriers.push({...g,
     w:width,d,h:height,overhead,x:g.x+g.c*p,z:g.z-g.s*p})
   for(const side of [-1,1]){
     const p=w/2*side
     block(p,post,depth,head)
     box(p,post,depth,-.065,head,stone)
     box(p,post+.14,depth+.14,head-.18,head,cap)
     fine(p,post+.075,depth+.078,-.05,.43,cap)
     fine(p,post+.044,depth+.04,head-.4,head-.33,cap)
     // Recessed panel, access pedestal and a narrow lamp on both faces.
     fine(p,post*.52,depth+.035,.62,head-.59,metal)
     fine(p,post*.31,depth+.053,head-1.05,head-.66,0xffdd9e)
     fine(p-side*post/2,.16,.3,1.02,1.41,0x282d2d)
     if(!main)continue
     const wing=kind==='wicket'?4.6:grand?11:3.05
     const m=p+side*(wing+post)/2
     const height=grand?3.36:kind==='wicket'?2.24:2.45
     block(m,wing,.58,height)
     box(m,wing,.55,-.05,height,stone)
     box(m,wing,.63,height-.1,height,cap)
     fine(m,wing,.58,.07,.31,cap)
     for(let j=1;j<Math.ceil(wing/1.45);j++)
       fine(m+side*(j*wing/Math.ceil(wing/1.45)-wing/2),.018,.565,.32,height-.12,cap)
     if(grand||kind==='wicket'){
       for(let j=0;j<4;j++)fine(m,wing,.566,.6+.44*j,.615+.44*j,cap)
     }
     // Keep low planting tucked against the solid returns, clear of the
     // approach and the municipal road.
     for(const face of [-1,1])for(let j=0;j<wing-.36;j+=.57){
       hedge.add(g,p+side*(post/2+.41+j),.96,.69,-.035,.59+.105*Math.sin(5*j+p),
         [0x536739,0x425936,0x59703c][Math.round(2*j)%3],.595*face)
     }
   }
   if(portal||grand){
     const length=grand?77:w+(kind==='drive'?2.5:5.5),d=grand?2.26:kind==='drive'?2.65:3.86
     block(0,length,d,head+.46,true)
     box(0,length,d,head-.12,head+.25,metal)
     box(0,length-.3,d-.27,head+.25,head+.45,cap)
     box(0,length-.06,d+.065,head-.02,head+.064,grand?0xd6b57e:0xb4a58e)
     fine(0,length-.6,d-.65,head-.21,head-.12,0xc8af8c)
     if(grand){
       // Recessed lobby behind the outer screen. The centre and sides
       // remain open and the glazed returns match the split hall footprint.
       for(const side of [-1,1]){
         const axis=6.9*side
         fine(axis,5.12,.26,.12,5.21,0x354548,6.12)
         for(let j=-1;j<=1;j++)fine(axis+j*1.61,1.5,.08,.38,4.94,0x536873,5.95)
         for(const dx of [-2.42,-.81,.81,2.42])fine(axis+dx,.075,.13,.2,5.19,0xb39364,5.89)
         fine(4.38*side,.27,10.24,0,4.95,0x9b7e55,11.18)
         fine(4.19*side,.16,10.31,0,4.95,0x464748,11.18)
         for(let j=0;j<8;j++)fine(4.1*side,.09,.066,.24,4.73,0xe3cc99,6.6+j*1.3)
       }
       box(0,19.64,1.12,5.18,5.64,metal,5.75)
       box(0,19.56,1.17,5.27,5.36,0xd5bc8d,5.75)
       fine(0,8.56,10.36,4.86,4.96,0xa38c71,11.18)
       for(let j=-2;j<=2;j++)fine(j*1.37,.075,10.37,4.813,4.86,0xffe7b2,11.18)
       for(const side of [-1,1])for(const p of [17.8,26.9,35.6]){
         block(p*side,.88,1.07,head)
         box(p*side,.88,1.07,0,head,stone)
         fine(p*side,.31,1.11,.39,head-.52,cap)
       }
       for(const side of [-1,1])for(let j=0;j<20;j++)
         fine(side*(19.2+.29*j),.125,.69,0,head-.21,0x88704f)
     }
   }
   if(kind==='wicket'){
     // Both leaves swung inward, clear of the pedestrian opening. The
     // stepped crest continues up from the ironwork above the short walls.
     for(const sign of [-1,1]){
       const length=w/2-.43
       const leaf={...g,c:g.s,s:-g.c,w:length,d:.095,h:2.42,
         x:g.x+g.c*sign*(w/2-.27)+g.s*length/2,
         z:g.z-g.s*sign*(w/2-.27)+g.c*length/2}
       // Both frontages run east to west, so +normal points into the court.
       barriers.push(leaf)
       const rail=(...args)=>trim.add(leaf,...args)
       for(const y of [.14,.48,1.89,2.09])rail(0,length,.09,y,y+.066,metal)
       for(let i=0;i<=20;i++){
         const u=length*(i/20-.5),top=2.53-.29*Math.sin(i*Math.PI/22)
         rail(u,.04,.05,.11,top,metal)
         rail(u,.088,.075,top-.07,top,cap)
         rail(u,.15,.07,top-.18,top-.13,metal)
       }
       for(let i=0;i<7;i++){
         const p=sign*(w/2+.47+.112*i)
         fine(p,.033,.055,2.19,2.8-.041*i,metal)
       }
     }
   }
 }
 function refresh(){if(nameplate)nameplate.visible=enabled.silicon;for(const group of [base,trim,iron,hedge])group.refresh()}
 refresh()
 return {spans,barriers,gates,refresh,detail(eye){trim.detail(eye);iron.detail(eye);hedge.detail(eye)}}
}
