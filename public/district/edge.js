import * as T from 'three'
import {creek,crossings,halfWidth,bendBridge,bridgePoint,deckRise,riverEnd,gatehouse} from './park.mjs?v=4'
import {ground} from './grade.mjs'

// One static instance buffer per site. These decorative parts do not cast
// additional sunlight blockers outside the simplified building footprints.
function fittings(parent,name,assemble){
 const list=[]
 assemble((x,y,z,w,h,d,color)=>list.push([x,y,z,w,h,d,color]))
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),list.length)
 const m=new T.Matrix4(),c=new T.Color()
 list.forEach(([x,y,z,w,h,d,color],i)=>{
   mesh.setMatrixAt(i,m.makeScale(w,h,d).setPosition(x,y,z))
   mesh.setColorAt(i,c.setHex(color))
 })
 mesh.receiveShadow=true
 mesh.name=name
 parent.add(mesh)
}

export function workshopRoofs(parent,rows){
 const brick=0xae6248,silver=0xd7dbd8,glass=0x3e5863,trim=0xf1eee5
 fittings(parent,'科实 · 红砖山墙与采光天窗',box=>{
   for(const {x,z,w,d,f,top,h} of rows){
     const shed=f===1
     box(x,top+.14,z,w+.7,.32,d+.8,silver)
     if(shed){
       for(const s of [-1,1]){
         box(x+s*w/2,top-h/2,z,.15,h,d,brick)
         box(x+s*(w/2+.12),top-3,z,.18,2.2,d*.68,glass)
         box(x+s*(w/2+.2),top-.3,z,.48,.45,d+.42,trim)
         box(x,top+1.05,z+s*d*.21,w-5,1.55,4.7,glass)
         box(x,top+1.95,z+s*d*.21,w-4,.38,5.25,silver)
       }
     }else{
       box(x,top+.87,z,w*.52,1.2,d*.5,0xadb7b9)
     }
     for(const s of [-1,1]){
       const front=z+s*d*.5
       for(let i=0;i<f;i++){
          const y=top-(i+.46)*h/f
          box(x,y,front,w-1.6,shed?3.2:2.65,.18,glass)
          box(x,y+(shed?1.68:1.36),front,w-.95,.2,.78,trim)
       }
       const bays=Math.round(w/5)
       for(let i=0;i<=bays;i++)
         box(x+(w-1.5)*(i/bays-.5),top-h/2,front,.34,h,.44,shed?brick:trim)
       box(x,top-h+2.12,front+s*.28,6.1,4.24,.34,glass)
       box(x,top-h+4.2,front+s*1.1,7.4,.26,2.6,trim)
     }
   }
 })
}

// North-east entrance. Every deck strip and rail uses the same sloping
// reference as walking, so a point on the bridge never lands in the stream.
function cornerEntry(root){
 const pieces=[],base=ground(bendBridge.x,bendBridge.z)
 const {c,s,half,width}=bendBridge
 const angle=-Math.atan2(s,c),steel=0x434d4b,oak=0x975b34,stone=0xb4ac98
 const box=(x,y,z,w,h,d,color,yaw=0,tilt=0)=>{
   const m=new T.Matrix4().makeRotationY(yaw).multiply(new T.Matrix4().makeRotationX(tilt))
   m.scale(new T.Vector3(w,h,d)).setPosition(x,base+y,z)
   pieces.push([m,color])
 }
 const onDeck=(u,v,y,w,h,d,col,tilt=0)=>{
    const [x,z]=bridgePoint(u,v)
    box(x,deckRise(v)+y,z,w,h,d,col,angle,tilt)
 }
 for(let v=-half;v<half;v+=.5){
   const slope=Math.atan((deckRise(v)-deckRise(v+.5))/.5)
   onDeck(0,v+.25,-.14,width,.28,.51,0x706459,slope)
   onDeck(0,v+.25,.005,width-.43,.027,.48,v%1?0xb68d63:0xad8056,slope)
 }
 for(const side of [-1,1]){
   const u=side*(width/2-.145)
   for(let v=-half;v<half;v+=2){
     const slope=Math.atan((deckRise(v)-deckRise(v+2))/2)
     onDeck(u,v+1,.043,.27,.14,2.04,steel,slope)
     onDeck(u,v+1,-.26,.25,.29,2.04,steel,slope)
     for(const k of [.26,.52,.78,1.045])onDeck(u,v+1,k,.055,.049,2.03,steel,slope)
     onDeck(u,v+1,1.15,.182,.127,2.033,oak,slope)
     onDeck(u,v,.59,.12,1.16,.14,steel)
     onDeck(u,v,.69,.142,.21,.17,0xd7b479)
   }
   onDeck(u,half,.59,.12,1.16,.14,steel)
   for(const end of [-1,1]){
      onDeck(u,end*23.8,.63,.56,1.35,.68,stone)
      onDeck(u,end*23.8,1.35,.69,.14,.8,steel)
      onDeck(u*.7,end*9,-.635,.72,1.02,.78,0x918e86)
   }
 }
 // Stone name wall, paired frames, narrow timber canopy and side hut.
 for(const x of [765,778]){
   box(x,1.92,653,1.04,3.84,1.46,0xc7bfab)
   for(const dx of [-.535,.535])box(x+dx,1.86,653,.085,3.72,1.54,steel)
   box(x,.22,653,1.34,.44,1.66,0x665e53)
 }
 box(771.5,3.89,653,16.65,.38,2.67,steel)
 box(771.5,4.15,653,17.18,.185,3.52,0x6e5541)
 for(let i=-18;i<=18;i++)box(771.5+i*.445,4.33,653,.17,.24,3.84,0x88583b)
 box(754,.975,653,14,1.95,1.07,0xc8bba0)
 box(754,.19,653,14.32,.38,1.33,0x736752)
 box(754,1.96,653,14.15,.105,1.18,0xe5d8b9)
 box(754,1.16,652.42,12.92,1.18,.11,0x504639)
 if(typeof document!=='undefined'){
    const canvas=document.createElement('canvas')
    canvas.width=1536;canvas.height=144
    const ctx=canvas.getContext('2d')
    ctx.font='600 90px "PingFang SC","Microsoft YaHei",sans-serif'
    ctx.fillStyle='#f6e8b9';ctx.textAlign='center';ctx.textBaseline='middle'
    const name='东小口城市休闲公园'
    Array.from(name).forEach((ch,i)=>ctx.fillText(ch,768+(i-(name.length-1)/2)*144,76))
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    const plate=new T.Mesh(new T.PlaneGeometry(12.1,1.13),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
    plate.name='东小口城市休闲公园 · 园名'
    plate.rotation.y=Math.PI;plate.position.set(754,base+1.16,652.348)
    root.add(plate)
 }
 const {x:hx,z:hz}=gatehouse
 box(hx,1.84,hz,15.8,3.68,10.5,0xe1ceb1)
 for(const sign of [-1,1]){
   box(hx,1.98,hz+sign*5.29,13.9,1.82,.15,0x405359)
   box(hx+sign*7.92,1.94,hz,.13,1.98,8.69,0x405359)
   box(hx,4.44,hz+sign*2.94,17.3,.38,6.31,0xa1533d,0,sign*.287)
   for(let k=-3;k<=3;k++)box(hx+k*2.12,1.94,hz+sign*5.42,.132,2.11,.18,stone)
 }
 box(hx,5.36,hz,17.45,.26,.34,0x753c2f)
 box(hx,3.76,hz,17.24,.24,11.86,0x773f31)
 box(hx-7.99,1.4,hz,.24,2.8,1.94,0x593c32)
 for(const [x,z] of [[749,647],[759,647],[782,651],[731,717],[748,719],[730,756],[746,756]]){
   box(x,1.65,z,.108,3.3,.108,steel)
   box(x,3.41,z,.32,.56,.32,0xf2deb3)
   box(x,3.72,z,.51,.114,.51,steel)
 }
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),pieces.length)
 pieces.forEach(([m,color],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(color))})
 mesh.name='东小口公园 · 转角入口与斜桥'
 mesh.receiveShadow=true
 root.add(mesh)
}

export function footbridges(root){
 cornerEntry(root)
 fittings(root,'东小口沟 · 步桥栏杆',box=>{
   for(const x of crossings)for(const side of [-1,1]){
     const a=x+side*2.49,z=creek(x),y=ground(a,z)
     for(let i=-16;i<=16;i+=2){
       box(a,y+.55,z+i,.14,1.12,.14,0x624d3e)
       box(a,y+1.14,z+i,.2,.06,.2,0xc4ad7f)
     }
     for(const h of [.19,.49,.79])box(a,y+h,z,.065,.052,32,0x534b41)
     box(a,y+1.075,z,.19,.108,32.3,0x996440)
   }
 })
}

// A static strip follows the painted banks. Ripple detail drops out in map
// view. Rendering calls are event-driven, with no running water animation.
export function water(root){
 const coords=[],tex=[],indices=[]
 // Use the same samples as the ground paint and omit the bridge decks.
 for(let x=-690;x<=riverEnd;x+=6){
   const z=creek(x),r=halfWidth(x)-.22,k=coords.length/3
   for(const side of [-1,1]){
     coords.push(x,ground(x,z),z+side*r)
     tex.push(x,side)
   }
   if(k)indices.push(k-2,k-1,k,k,k-1,k+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
 g.setIndex(indices);g.computeVertexNormals()
 const m=new T.MeshLambertMaterial({depthFunc:T.AlwaysDepth})
 m.onBeforeCompile=s=>{
   const decl='varying vec2 stream;\n'
   s.vertexShader=decl+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstream=uv;')
   const deck=crossings.map(x=>'abs(stream.x-('+x+'.0))<2.6').join('||')
   s.fragmentShader=decl+s.fragmentShader.replace('#include <color_fragment>',`
     if(${deck})discard;
     vec2 q=stream*vec2(1.,11.);
     float lod=1.-smoothstep(.08,.62,length(fwidth(q)));
     float curve=.12*q.x+q.y;
     float swell=sin(curve*1.61+sin(q.x*.8))+sin(q.x*.42+sin(curve*1.3));
     float fine=sin(curve*14.+2.4*sin(q.x*3.+q.y))+sin(q.y*8.+1.3*sin(q.x*4.1));
     float bank=smoothstep(.52,1.,abs(stream.y)+swell*.05);
     float glint=smoothstep(1.38,2.,fine)*lod;
     float grazing=pow(1.-abs(normalize(vViewPosition).y),3.);
     vec3 blue=mix(vec3(.050,.185,.184),vec3(.26,.42,.50),.1+.73*grazing);
     diffuseColor.rgb=mix(blue,vec3(.115,.214,.142),bank*.85);
     diffuseColor.rgb+=.012*swell+.012*lod*fine+glint*.16;
   `)
 }
 const mesh=new T.Mesh(g,m)
 mesh.renderOrder=-498
 mesh.name='东小口沟 · 水面'
 root.add(mesh)
}

// A soft, static contact patch under each park tree. They have no effect
// on window lighting and never enter the sunlight shadow map.
export function groveShade(root,trees){
 const geo=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2)
 const m=new T.MeshBasicMaterial({color:0x263c24,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 m.onBeforeCompile=s=>{
   s.vertexShader='varying vec2 patchUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npatchUV=uv*2.-1.;')
   s.fragmentShader='varying vec2 patchUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     float r2=dot(patchUV,patchUV);
     diffuseColor.a=.44*exp(-3.8*r2)*(1.-smoothstep(.7,1.,r2));
   `)
 }
 const mesh=new T.InstancedMesh(geo,m,trees.length)
 const matrix=new T.Matrix4()
 for(const [i,[x,z,h]] of trees.entries()){
   const w=h*.54
   matrix.makeScale(w,1,w*.8).setPosition(x,ground(x,z)+.018,z)
   matrix.elements[1]=(ground(x+w,z)-ground(x-w,z))*.5
   mesh.setMatrixAt(i,matrix)
 }
 mesh.name='东小口公园 · 林下明暗'
 root.add(mesh)
}
