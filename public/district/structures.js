import * as T from 'three'
import {ground} from './grade.mjs'

// One solid per slab. Local pitch runs from eaves at z=±.5 to the ridge.
// The gables and tiled surfaces share the exact planes used in hit().
export function ridgeRoofs(rows){
 const pos=[],rgb=[]
 function tri(a,b,c,tone){
   pos.push(...a,...b,...c)
   const col=new T.Color(tone)
   for(let i=0;i<3;i++)rgb.push(col.r,col.g,col.b)
 }
 const l=[-.5,0,-.5],r=[.5,0,-.5],u=[-.5,0,.5],v=[.5,0,.5],a=[-.5,1,0],b=[.5,1,0]
 const area=rows[0].area,forest=area==='forest',french=area==='maple'||area==='bailu'
 const gable=forest||area==='feili'?0x9d5946:0xeee6d2
 const run=rows[0].run/rows[0].d, inset=.5-run
 if(french){
    const L=[-.5,1,-inset],R=[.5,1,-inset],U=[-.5,1,inset],V=[.5,1,inset]
    tri(L,U,R,0x575961);tri(R,U,V,0x575961)
    tri(l,a,L,gable);tri(u,U,a,gable);tri(r,R,b,gable);tri(v,b,V,gable)
 }
 tri(l,u,a,gable);tri(r,b,v,gable)
 // Subtle slate courses in the plane, no overlapping roof decals.
 for(const side of [-1,1])for(let i=0;i<20;i++){
    const p=(x,t)=>[side*x,1-t/20,side*(inset+t*run/20)]
    const A=p(-.5,i),B=p(.5,i),C=p(-.5,i+1),D=p(.5,i+1)
    const tone=forest||area==='feili'?(i%2?0x393c41:0x414247):(i%2?0x535866:0x4f5460)
    tri(A,C,B,tone);tri(B,C,D,tone)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.computeVertexNormals()
 const mesh=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true}),rows.length)
 mesh.name=french?'枫丹丽舍 · 折坡屋面':(forest?'森林大第':area==='feili'?'金隅翡丽':'华鸿家园')+' · 双坡屋面'
 rows.forEach((b,i)=>mesh.setMatrixAt(i,new T.Matrix4().makeRotationY(b.yaw).scale(new T.Vector3(b.w,b.rise,b.d)).setPosition(b.x,b.top,b.z)))
 mesh.castShadow=mesh.receiveShadow=true
 mesh.userData.rows=rows
 return mesh
}

// Indicative spans in the green belt. Avoid the north/south road junctions.
export const towerX=[-1243,-989,-735,-481,-222,54,298,547,815,1073,1331,1589]
export const lineZ=551
export function transmission(){
 const group=new T.Group(),parts=[],lines=[]
 group.name='中东路 · 北侧架空线'
 // A tapered, braced steel structure in a 36 m reference frame.
 const steel=0x777f83,light=0x939b9e
 const bar=(a,b,width,tone=steel,depth=width)=>{
    const m=new T.Matrix4(),p=new T.Vector3(...a),q=new T.Vector3(...b)
    const dir=q.clone().sub(p),len=dir.length()
    m.makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()))
    const trim=width>1?1:.76
    m.scale(new T.Vector3(width*trim,len+.025,depth*trim)).setPosition(p.lerp(q,.5))
    parts.push([m,tone])
 }
 const corners=(h,r)=>[[-r,h,-r],[r,h,-r],[r,h,r],[-r,h,r]]
 let last
 for(const [h,r] of [[0,3.75],[5.7,2.96],[11,2.16],[15,1.52],[19,1.14],[22,.96],[25,.87],[28,.78],[31,.70],[34,.62]]){
   const ring=corners(h,r)
   for(let i=0;i<4;i++){
      const j=(i+1)%4
      bar(ring[i],ring[j],.124)
      if(last){
         bar(last[i],ring[i],.224,light)
         bar(last[i],ring[j],.117);bar(last[j],ring[i],.117)
      }else bar(ring[i],[ring[i][0],.8,ring[i][2]],1.18,0xbebaae)
   }
   last=ring
 }
 for(const side of [-1,1]){
    for(const [h,r] of [[22,6.5],[28,7.8],[34,5.9]]){
       const z=side*r
       for(const k of [-1,1]){
         const p=[k*.64,h,0],q=[0,h,z]
         bar(p,q,.155)
         bar([k*.65,h-2.4,0],q,.151,light)
         bar([k*.34,h-1.18,z*.5],[k*.55,h,z*.25],.105)
         bar([k*.34,h-1.18,z*.5],[k*.24,h,z*.75],.105)
       }
       bar([0,h,z],[0,h-2,z],.103)
       for(let j=0;j<7;j++)bar([0,h-.26-j*.235,z],[0,h-.37-j*.235,z],.33,0x425650)
       lines.push([z,h-2])
    }
    bar([0,34,side*.5],[0,36,side*2.7],.17)
    bar([0,34,side*3.6],[0,36,side*2.7],.145)
    lines.push([side*2.7,36])
 }
 const metal=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),towerX.length*parts.length)
 metal.name='输电塔 · 角钢与绝缘子';metal.castShadow=metal.receiveShadow=true
 metal.userData.rows=[]
 const cable=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x4e5960,transparent:true,depthWrite:false,opacity:.51}))
 // Thin wires otherwise stay at one opaque pixel each, even at a
 // kilometre. Attenuate coverage in eye space before strands accumulate.
 cable.material.onBeforeCompile=s=>{
   s.vertexShader='varying float wireDepth;\n'+s.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n wireDepth=-mvPosition.z;')
   s.fragmentShader='varying float wireDepth;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
      'diffuseColor.a*=mix(1.,.23,smoothstep(80.,810.,wireDepth));\n#include <opaque_fragment>')
 }
 cable.name='架空线 · 弧垂示意'
 group.add(metal,cable)
 let previous
 group.setHeight=h=>{
   if(previous===h)return
   previous=h
   let i=0
   const coords=[]
   for(const [index,x] of towerX.entries()){
     const y=ground(x,lineZ)
     const row={id:'示意塔 '+(index+1),area:'power',h}
     const base=new T.Matrix4().makeScale(1,h/36,1).setPosition(x,y-.03,lineZ)
     for(const [m,c] of parts){
       metal.setMatrixAt(i,base.clone().multiply(m));metal.setColorAt(i++,new T.Color(c))
       metal.userData.rows[i-1]=row
     }
   }
   const xs=towerX
   for(const [z,y] of lines)for(let k=1;k<xs.length;k++){
     const a=xs[k-1],b=xs[k],lo=ground(a,lineZ),hi=ground(b,lineZ)
     const sag=(y===36?4.1:5.8)*((b-a)/265)**2
     const point=t=>coords.push(a+(b-a)*t,lo+(hi-lo)*t+y*h/36-.03-4*t*(1-t)*sag,lineZ+z)
     for(let j=0;j<28;j++){point(j/28);point((j+1)/28)}
   }
   let attr=cable.geometry.attributes.position
   if(!attr)cable.geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3))
   else{attr.array.set(coords);attr.needsUpdate=true}
   cable.geometry.computeBoundingSphere()
   metal.instanceMatrix.needsUpdate=metal.instanceColor.needsUpdate=true
   metal.computeBoundingSphere()
 }
 group.steel=metal
 return group
}
