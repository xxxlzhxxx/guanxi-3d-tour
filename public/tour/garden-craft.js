import * as T from 'three'
import {finish} from './entry-craft.js?v=2'
import {beds,contains} from '../district/bank.mjs?v=2'

// The source uses split normals at every triangle. Weld each stone first so
// both faces of an edge get the same intermediate vertices and weathering.
function erode(source,local=false){
 const p=source.attributes.position,indices=source.index,verts=[],faces=[],keys=new Map(),edges=new Map()
 const ids=new Uint32Array(p.count)
 for(let j=0;j<p.count;j++){
    const v=new T.Vector3().fromBufferAttribute(p,j)
    const key=Math.round(v.x*10000)+','+Math.round(v.y*10000)+','+Math.round(v.z*10000)
    if(!keys.has(key)){keys.set(key,verts.length);verts.push(v)}
    ids[j]=keys.get(key)
 }
 const stride=verts.length
 function mid(a,b){
    const key=Math.min(a,b)*stride+Math.max(a,b)
    if(!edges.has(key)){
       const v=verts[a].clone().lerp(verts[b],.5)
       edges.set(key,verts.length);verts.push(v)
    }
    return edges.get(key)
 }
 for(let i=0;i<(indices?.count??ids.length);i+=3){
    const a=ids[indices?indices.getX(i):i],b=ids[indices?indices.getX(i+1):i+1],c=ids[indices?indices.getX(i+2):i+2]
    if(a===b||b===c||c===a)continue
    const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a)
    faces.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca)
 }
 const g=new T.BufferGeometry().setIndex(faces)
 const center=verts.map(()=>new T.Vector3()),weights=new Uint16Array(verts.length),colors=[]
 for(let i=0;i<faces.length;i+=3)for(let j=0;j<3;j++){
    const id=faces[i+j]
    center[id].add(verts[faces[i+(j+1)%3]]).add(verts[faces[i+(j+2)%3]])
    weights[id]+=2
 }
 for(const [i,v] of verts.entries()){
    if(weights[i])v.lerp(center[i].divideScalar(weights[i]),i<stride?.24:.09)
    const {x,y,z}=v
    const crag=Math.sin(8*x+4*y-2*z)*Math.cos(9*z-3*y)+.45*Math.sin(19*y+13*z+x)
    const l=local?.058:.021
    v.x+=l*crag;v.y+=l*.74*Math.cos(11*x-8*z+3*y);v.z+=l*Math.sin(9*z+13*y+3*x)
    const k=.93+.093*crag+.089*Math.sin(x*5+z*1.8)
    colors.push(k,k,k)
 }
 g.setFromPoints(verts);g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals();g.computeBoundingSphere()
 return g
}

function limestone(){
 const m=finish('庭墙｜层理景石',.018,.84,`
    vec2 grain=vec2(P.x+.68*P.z, P.y*2.62+.53*P.x-.57*P.z);
    float fold=bands(grain*.95);
    float bed=bands(vec2(grain.x*2.1,grain.y*5.7+fold*3.5));
    float grit=mineral(grain*57.);
    float moss=smoothstep(.57,.72,fold*.74+bed*.19+grit*.13);
    float vein=1.-smoothstep(.013,.052,abs(bed*.54+fold*.46-.61));
    float wet=1.-smoothstep(-2.02,-1.57,P.y);
    diffuseColor.rgb*=.57+.38*fold+.38*bed+.22*grit;
    diffuseColor.rgb+=vein*vec3(.066,.062,.048);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.087,.117,.047),.66*moss);
    diffuseColor.rgb*=1.-.4*wet;
 `)
 m.side=T.DoubleSide
 return m
}

// Each plant is an instance of a cluster of curved blades. Their outer tips
// fall back to the ground, but the upright central stems carry seed heads.
function tuft(rand,broad){
 const pos=[],colors=[],faces=[]
 function point(x,y,z,c){pos.push(x,y,z);colors.push(c.r,c.g,c.b)}
 for(let i=0;i<(broad?12:20);i++){
    const a=i*2.39996+rand()*.53,x=Math.cos(a),z=Math.sin(a)
    const f=rand(),w=(broad?.055:.018)*(.57+rand()),h=(1.07-.42*f)*(.74+.36*rand())
    const bend=.14+.59*f,steps=broad?3:4
    for(let j=0;j<=steps;j++){
       const t=j/steps,r=.14*f+t*(.24+bend*t),y=h*t*(1.5-.5*t)-f*.39*t*t*t
       const width=w*(broad?.21+Math.sin(t*2.96):1-.52*t)*(j===steps?.045:1)
       const k=(.18+t*1.04)*(.86+.23*rand()),c=new T.Color(k*(.74+.44*t),k,k*.84)
       const n=pos.length/3
       for(const sign of [-1,1])point(x*r+z*width*sign,y+sign*width*.36,z*r-x*width*sign,c)
       if(j)faces.push(n-2,n-1,n,n,n-1,n+1)
    }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(faces);g.computeVertexNormals();return g
}

// Small sprays of oval leaves break up the cut hedge outlines at eye level.
function tips(rand){
 const p=[],rgb=[],idx=[]
 for(let i=0;i<116;i++){
    const h=rand(),a=i*2.39996,r=Math.sqrt(1-h*h),x=r*Math.cos(a),z=r*Math.sin(a)
    const k=.94+rand()*.14,size=.023+.045*rand(),v=.62+rand()*.82
    for(let j=0;j<3;j++){
       const n=p.length/3,b=a+j*2.094,c=Math.cos(b),s=Math.sin(b),d=size*(1+rand())
       for(const [t,w] of [[0,0],[.52,-.5],[.57,.5],[1,0]]){
          p.push(k*x+d*(t*(c+x*.56)+s*w),k*h+d*(.8*t+.34*w),k*z+d*(t*(s+z*.56)-c*w))
          const l=v*(.75+.58*t)
          rgb.push(l,l,l*.89)
       }
       idx.push(n,n+1,n+2,n+2,n+1,n+3)
    }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}

export function gardenCraft(root,court,entry,stage){
 let seed=77851
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const rock=limestone(),mat=new T.MeshStandardMaterial({name:'水岸草叶',vertexColors:true,roughness:.92,side:T.DoubleSide})
 const pieces=[],batches=new Map(),obj=new T.Object3D(),p=new T.Vector3(),scale=new T.Vector3()
 const geo=[tuft(rand,false),tuft(rand,true),tips(rand)]
 // Tiny tapered panicles, with a lower green stem.
 // Preserve the tip, curvature and silhouette of every blade in the
 // middle distance, while sharing the original normals and vertex colours.
 const grass=new T.BufferGeometry(),indices=[]
 for(const [key,attr] of Object.entries(geo[0].attributes))grass.setAttribute(key,attr)
 for(let i=0;i<geo[0].attributes.position.count;i+=10){
    for(const j of [i,i+4])indices.push(j,j+1,j+4,j+4,j+1,j+5)
 }
 grass.setIndex(indices)
 const head=new T.CylinderGeometry(.012,.029,.26,5).translate(0,1.06,0)
 const stalk=new T.CylinderGeometry(.004,.009,.97,4).translate(0,.48,0)
 const vertices=[],rgb=[]
 for(const [source,color] of [[head,[1,1,1]],[stalk,[.29,.43,.11]]]){
    const data=source.toNonIndexed().attributes.position
    for(let i=0;i<data.count;i++){vertices.push(data.getX(i),data.getY(i),data.getZ(i));rgb.push(...color)}
 }
 const spike=new T.BufferGeometry()
 spike.setAttribute('position',new T.Float32BufferAttribute(vertices,3));spike.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 spike.computeVertexNormals();geo.push(spike)
 function place(kind,x,y,z,w,h,d,color,lean=0){
    const key=[kind,Math.floor(x/24),Math.floor(z/24)].join('/')
    if(!batches.has(key))batches.set(key,{kind,items:[]})
    obj.position.set(x,y,z);obj.rotation.set(lean,kind===2?0:rand()*6.28,-lean*.66,'YXZ')
    obj.scale.set(w,h,d);obj.updateMatrix()
    batches.get(key).items.push([obj.matrix.clone(),new T.Color(color).multiplyScalar(.79+.4*rand())])
 }
 function insideBed(x,z,ring){
    // Keep the root ball inside the planting curb. Tips may overhang it.
    const gap=.19
    return contains(x-gap,z,ring)&&contains(x+gap,z,ring)&&contains(x,z-gap,ring)&&contains(x,z+gap,ring)
 }
 function clump(x,y,z,k){
    const broad=rand()<.32
    const palette=broad?[0x638344,0x476d3c,0x65904b]:[0x98a752,0x949941,0x74934d,0x839449]
    const color=palette[Math.floor(rand()*palette.length)]
    place(+broad,x,y,z,k,k*(1+rand()*.52),k,color)
    if(!broad&&rand()<.27){
       const c=rand()<.27?0xd78078:0xf4daaa
       for(let i=0;i<5;i++)place(3,x+rand()*.13-.065,y,z+rand()*.1-.05,k,k*(1.09+.55*rand()),k,c,rand()*.36)
    }
 }
 root.traverse(o=>{
    if(!o.isMesh)return
    if(o.userData.garden_species==='shrub'&&/主园|水庭|一期曲水|会所覆土/.test(o.userData.planting_zone)){
       o.matrixWorld.decompose(p,obj.quaternion,scale)
       if(p.x<0||p.x>137||p.z< -32||p.z>34)return
       const a=rand()*6.28,r=Math.min(.61,scale.x*.49)
       if(o.parent===court&&o.userData.planting_zone.includes('南岸')){
          // Some low, wide boxwood groups open up views over the rocks.
          o.scale.y*=.48+.52*rand();o.scale.x*=.78+.41*rand();o.updateMatrixWorld()
       }
       if(rand()<.53)for(let i=0;i<3;i++){
          const ang=a+i*.58
          const x=p.x+r*Math.cos(ang),z=p.z+r*Math.sin(ang)
          const byBridge=p.y< -3.6&&x>81&&x<108&&z>12.5&&z<21.5
          if(!byBridge||beds.some(ring=>insideBed(x,z,ring)))clump(x,p.y-.023,z,.165+rand()*.27)
       }
    }else if(o.parent===court&&o.isInstancedMesh&&o.geometry.type==='DodecahedronGeometry'){
       // Set each companion stone back from the dressed edge of the bed.
       const matrix=new T.Matrix4()
       for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,matrix)
          p.setFromMatrixPosition(matrix)
          const nearest=p.x>104?4:p.x<92?0:1
          const [tx,tz]=nearest===4?[105.8,18.54]:nearest===0?[86.7,15.1]:[98.4,16.18]
          const ring=beds[nearest]
          const radius=Math.min(.49,.055+.83*matrix.getMaxScaleOnAxis())
          for(let j=0;j<24;j++){
             if([0,1,2,3,4,5,6,7].every(k=>contains(p.x+radius*Math.cos(k*Math.PI/4),p.z+radius*Math.sin(k*Math.PI/4),ring)))break
             p.x+=(tx-p.x)*.066;p.z+=(tz-p.z)*.066
          }
          o.setMatrixAt(i,matrix.setPosition(p))
       }
       o.instanceMatrix.needsUpdate=true
       o.geometry=erode(o.geometry,true);o.material=rock
       o.name='南岸 · 叠石组团';o.computeBoundingSphere()
    }else if(/^(一期曲水|主园林|下沉水庭|水岸景石|东门外|二期曲水|南庭)/.test(o.name)&&
             ['石景','庭墙｜岸石','庭墙｜米灰层岩','湿润叠石','水庭湿岩'].includes(o.material.name)){
       const grey=o.material.name==='庭墙｜米灰层岩',wet=/湿/.test(o.material.name)
       const m=limestone()
       m.color.set(grey?0xc7bdac:wet?0x857d6f:0xaea28e)
       if(wet)m.roughness=.48
       if(!wet)o.geometry=erode(o.geometry)
       else{
          const g=o.geometry=o.geometry.clone()
          g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(3*g.attributes.position.count).fill(1),3))
       }
       o.material=m
    }
 })
 for(const ring of beds){
    const bounds=new T.Box2().setFromPoints(ring.map(([x,z])=>new T.Vector2(x,z)))
    for(let i=0;i<165;i++){
       const x=T.MathUtils.lerp(bounds.min.x,bounds.max.x,rand()),z=T.MathUtils.lerp(bounds.min.y,bounds.max.y,rand())
       if(insideBed(x,z,ring))clump(x,-4.056,z,.15+rand()*.34)
    }
 }
 for(const {x,y,z,w,h,d,color} of entry.userData.hedge??[]){
    place(2,x,y,z,w,h,d,color)
    if(rand()<.48)clump(x+rand()*.55,y+.01,z+rand()*.39,.26+rand()*.30)
 }
 delete entry.userData.hedge
 let total=0
 for(const {kind,items} of batches.values()){
    const b=new T.InstancedMesh(geo[kind],mat,items.length)
    b.name='林下 · '+['细叶芒','玉簪','冬青嫩叶','草穗'][kind]
    items.forEach(([m,c],i)=>{b.setMatrixAt(i,m);b.setColorAt(i,c)})
    b.computeBoundingSphere();b.receiveShadow=true
    root.add(b);pieces.push({b,kind,limit:kind===2?34:kind===3?45:53});total+=items.length
 }
 stage.dataset.gardenAccents=String(total)
 return (camera,inspection)=>{
    const zoom=Math.tan(camera.fov*Math.PI/360)/.44523
    for(const {b,limit,kind} of pieces){
      const d=b.boundingSphere.distanceToPoint(camera.position)*zoom
      b.visible=!inspection&&d<limit
      if(kind===0)b.geometry=d>(b.geometry===grass?10:12)?grass:geo[0]
    }
 }
}
