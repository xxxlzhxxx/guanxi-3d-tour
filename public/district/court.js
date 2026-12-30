import * as T from 'three'
import {span,terrace,shore,inlet,paving,pool,channel,beds,contains} from './bank.mjs?v=2'

// Both viewers use world-space vertices. The A3 cache batches meshes by
// material, so it has no GLTF node names. Only target specific garden runs.
function whiteStone(source){
 const m=source.clone()
 m.name='抬板 · 白石分缝'
 m.color.setHex(0xfffdf8);m.roughness=.81;m.metalness=0
 m.emissive.setHex(0x151514)
 m.side=T.DoubleSide
 m.customProgramCacheKey=()=> 'guanxi-white-stone-v1'
 m.onBeforeCompile=s=>{
   const decl='varying vec3 stoneP;\n'
   s.vertexShader=decl+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     stoneP=(modelMatrix*vec4(position,1.)).xyz;
   `)
   s.fragmentShader=decl+s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     // Preserve only the fine mineral variation of the buff granite map.
     float grain=dot(diffuseColor.rgb,vec3(.24,.61,.15));
     vec2 axis=vec2(abs(normalize(cross(dFdx(stoneP),dFdy(stoneP))).x)>.67?stoneP.z:stoneP.x,stoneP.y-2.62);
     vec2 spacing=vec2(2.56,1.18);
     vec2 d=abs(fract(axis/spacing+.5)-.5)*spacing;
     vec2 aa=max(vec2(.001),fwidth(axis));
     vec2 seam=(1.-smoothstep(vec2(.002),vec2(.009)+aa,d))*min(vec2(1.),.011/aa);
     float joint=max(seam.x,.73*seam.y);
     diffuseColor.rgb=vec3(1.,.993,.967)*(.957+.16*(grain-.34))*(1.-.33*joint);
   `)
 }
 return m
}
// The packaged ground atlas still contains the old edge and the planting
// above the glazing. Only use the current lower beds for local contact.
function bankContact(){
 const w=384,h=144,bytes=new Uint8Array(w*h).fill(255)
 const u=x=>(x-77)*11,v=z=>(z-12)*11
 for(const ring of beds)for(let j=0;j<ring.length;j++){
   const [x,z]=ring[j],[x1,z1]=ring[(j+1)%ring.length]
   const a=u(x),b=v(z),du=u(x1)-a,dv=v(z1)-b,len=du*du+dv*dv
   if(len<.00001)continue
   for(let y=Math.max(0,Math.floor(Math.min(b,b+dv))-9);y<=Math.min(h-1,Math.ceil(Math.max(b,b+dv))+9);y++)
     for(let i=Math.max(0,Math.floor(Math.min(a,a+du))-9);i<=Math.min(w-1,Math.ceil(Math.max(a,a+du))+9);i++){
       const t=Math.min(1,Math.max(0,((i-a)*du+(y-b)*dv)/len))
       const d=(i-a-du*t)**2+(y-b-dv*t)**2
       bytes[y*w+i]=Math.min(bytes[y*w+i],255-110*Math.exp(-.14*d)-45*Math.exp(-.026*d))
     }
 }
 const map=new T.DataTexture(bytes,w,h,T.RedFormat)
 map.minFilter=map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}
function stoneWalk(source){
 const contact=bankContact()
 const mat=source.clone()
 mat.name='南岸 · 石桥与拼石平台'
 mat.customProgramCacheKey=()=> 'guanxi-stone-walk-v3'
 mat.onBeforeCompile=shader=>{
   shader.uniforms.bankAO={value:contact}
   const decl='varying vec2 bankP;\n'
   const [l,r,n,s]=span,[a,b,c,d]=terrace
   shader.vertexShader=decl+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbankP=position.xz;')
   shader.fragmentShader='#define REBUILT_WALK\n'+decl+`
     uniform sampler2D bankAO;
     vec2 veinSeed(vec2 v){
       vec3 h=fract(v.xyx*vec3(.1031,.1030,.0973));
       h+=dot(h,h.yzx+33.33);
       return fract((h.xx+h.yz)*h.zy);
     }
     // Jittered flagstones with a fine mortar line. No extra paving meshes.
     float flagstone(vec2 p,out float tone){
       vec2 id=floor(p),f=fract(p);
       float d1=9.,d2=9.;
       tone=.5;
       for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
         vec2 q=vec2(float(i),float(j)),h=veinSeed(id+q);
         vec2 diff=q+.13+.74*h-f;
         float d=dot(diff,diff);
         if(d<d1){d2=d1;d1=d;tone=h.y;}
         else d2=min(d2,d);
       }
       return .38*(sqrt(d2)-sqrt(d1));
     }
   `+shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec2 p=bankP;
     bool bridge=p.x>=${l} && p.x<=${r} && p.y>=${n} && p.y<=${s};
     bool landing=p.x>=${a}&&p.x<=${b}&&p.y<=${d};
     float seam,tone;
     vec3 slab;
     if(bridge||landing){
       vec2 size=bridge?vec2(${(r-l)/8},${s-n}):vec2(${(b-a)/15},${(d-c)/9});
       vec2 q=(p-(bridge?vec2(${l},${n}):vec2(${a},${c})))/size;
       vec2 edge=abs(fract(q+.5)-.5)*size;
       seam=min(edge.x,edge.y);
       tone=veinSeed(floor(q)).x;
       slab=bridge?vec3(.79,.727,.612):vec3(.45,.326,.247);
     }else{
       seam=flagstone(p/vec2(.93,.78),tone);
       slab=vec3(.551,.448,.361);
     }
     float aa=max(.0015,max(fwidth(p.x),fwidth(p.y))*.62);
     float joint=(1.-smoothstep(.002,.007+aa,seam))*min(1.,.012/aa);
     float grain=dot(diffuseColor.rgb,vec3(.24,.61,.15));
     float occlusion=texture2D(bankAO,((p-vec2(77.,12.))*11.+.5)/vec2(384.,144.)).r;
     float grit=veinSeed(floor(p*132.)).y;
     diffuseColor.rgb=slab*(.686+.37*grain+.105*tone+.075*grit)*(1.-.42*joint)*occlusion;
   `)
 }
 return mat
}

const faces=ring=>T.ShapeUtils.triangulateShape(ring.map(p=>new T.Vector2(...p)),[]).flatMap(([a,b,c])=>[a,c,b])
function surface(rings,y){
 const g=new T.BufferGeometry(),points=[],ids=[]
 for(const ring of rings){
   const i=points.length
   ids.push(...faces(ring).map(k=>i+k));points.push(...ring)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(([x,z])=>[x,y,z]),3))
 g.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap(([x,z])=>[x/3,z/3]),2))
 g.setIndex(ids)
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 return g
}
function omit(g,test){
 const ids=[],p=g.attributes.position
 for(let i=0;i<g.index.count;i+=3){
   const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2)
   const x=(p.getX(a)+p.getX(b)+p.getX(c))/3
   const y=(p.getY(a)+p.getY(b)+p.getY(c))/3
   const z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3
   if(!test(x,y,z))ids.push(a,b,c)
 }
 if(ids.length!==g.index.count)g.setIndex(ids)
}
// Keep both higher pools intact and put the inlet in the lower reflection pass.
function inletWater(g){
 omit(g,(_,y)=>y< -4.45)
 const ids=Array.from(g.index.array),first=g.attributes.position.count
 const extra=[...pool,...channel]
 for(const [key,attr] of Object.entries(g.attributes)){
   const n=attr.itemSize
   const arr=new attr.array.constructor((first+extra.length)*n)
   arr.set(attr.array)
   extra.forEach(([x,z],j)=>{
     const values=key==='position'?[x,-4.455,z]:key==='normal'?[0,1,0]:key==='uv'?[x/5,z/5]:[1,0,0,1]
     arr.set(values.slice(0,n),(first+j)*n)
   })
   g.setAttribute(key,new T.BufferAttribute(arr,n,attr.normalized))
 }
 ids.push(...faces(pool).map(i=>first+i),...faces(channel).map(i=>first+pool.length+i))
 g.setIndex(ids);g.computeBoundingBox();g.computeBoundingSphere()
}
// The A3 park cache merges by material, so limit cuts to the old path's
// horizontal and vertical extents. Do not cut into the cascade or upper banks.
function clearOldBank(name,g){
 switch(name){
   case '园路浅色石板':omit(g,(_,y)=>Math.abs(y+4.146)<.002);break
   case '庭墙｜暖灰荔面石':
     omit(g,(x,y,z)=>y< -4.02&&x>=79&&x<110&&z>14);break
   case '绿岛':omit(g,(x,y,z)=>y< -4&&x<105&&z>13);break
   case '浅石基座':omit(g,(x,y,z)=>y< -4.25&&x>85&&x<102&&z>13);break
   case '冰蓝石材':omit(g,(x,y,z)=>y< -4.36&&x>79.27&&x<109.95&&z>14);break
   case '古铜阴角':
     // Trim the projecting sill at the open end of the south glass wall.
     for(let i=0;i<g.attributes.position.count;i++){
       const p=g.attributes.position
       if(Math.abs(p.getX(i)-79.554)<.01&&p.getZ(i)>21.13&&p.getZ(i)<21.29&&p.getY(i)<-4)
         p.setX(i,81.49)
     }
     g.attributes.position.needsUpdate=true
     break
   case '仿铜框架':case '屋面深铜':
     omit(g,(x,y,z)=>y< -3.65&&x>=79.22&&x<108.3&&z>=14.27&&z<18.25);break
   case '浅绿树冠':case '深叶':case '深绿树冠':case '金叶':
     omit(g,(x,y,z)=>y< -3&&x<105&&z>14);break
 }
}
// Same plants in the linked full scene and in the compact apartment cache.
// Keys are the original planting positions, not fragile object indices.
const trees=[
 [93.078,20.597,88.74,14.05],
 [83.376,20.45,105.45,18.32],
 [99.392,16.51,98.85,20.06],
 [87.24,16.564,84.06,15.51],
 [88.528,15.023,87.95,15.06]
]
function relocate(x,z){
 return trees.find(([u,v])=>Math.abs(x-u)<.01&&Math.abs(z-v)<.01)
}
function arrangeInstances(rows){
 for(let i=0,n=rows.length;i<n;i++){
   const row=rows[i]
   if(row[1]> -3)continue
   const tree=relocate(row[0],row[2])
   if(!tree)continue
   const [u,,x,z]=tree
   row[0]=x;row[1]=-4.008;row[2]=z
   if(u===88.528)rows.push([98.06,-4.008,15.93,0,0,0,1,1.73,1.94,1.73])
   if(u===99.392)rows.push([85.65,-4.008,20.06,0,.6,0,.8,3.15,3.22,2.97])
 }
}
export function finishCourt(root,merged=false){
 const white=new Map()
 let path,water,shrub,pine,maple
 root.traverse(o=>{
   if(merged&&o.userData.placements)arrangeInstances(o.userData.placements)
   if(!o.isMesh||o.userData.block||o.userData.proto||o.isInstancedMesh)return
   if(!merged&&o.userData.garden_species==='shrub')shrub=o
   const m=o.material,name=m.name,g=o.geometry,a=g.attributes.position
   if(!g.boundingBox)g.computeBoundingBox()
   const {min:l,max:h}=g.boundingBox
   if(!merged&&o.position.y< -3){
     const tree=relocate(o.position.x,o.position.z)
     if(tree){
       const [u,,x,z]=tree
       o.position.set(x,-4.008,z)
       if(u===88.528)pine=o
       if(u===99.392)maple=o
       o.updateMatrixWorld(true)
     }
   }
   if(l.y< -3.65&&l.x<110&&h.x>79&&h.z>13&&l.z<22)clearOldBank(name,g)
   if(name==='园径错缝花岗石'&&a.count===25&&Math.abs(l.y+4.155)<.002)path=o
   if(name==='水庭池面细波'&&Math.abs(l.y+4.455)<.002&&Math.abs(l.x-79.26)<.01)water=o
   const retaining=merged?
     (name==='浅石基座'&&(l.x< -155.6||Math.abs(l.x-139.414)<.01)&&h.y<2.81||
      /庭墙｜(浅灰细砂|暖银灰板)/.test(name)&&l.x>105&&l.y<-.5):
     /园林挡墙|台地端面|下沉水庭｜(外挡墙|[南北]侧抬板挡墙)/.test(o.name)
   if(retaining&&/^(浅石基座|庭墙｜浅灰细砂|庭墙｜暖银灰板|庭墙｜细磨浅石)$/.test(name)){
     if(!white.has(m))white.set(m,whiteStone(m))
     o.material=white.get(m)
   }
 })
 if(path){
   path.geometry=surface([paving],-4.155)
   path.material=stoneWalk(path.material)
 }
 if(water)inletWater(water.geometry)
 const group=new T.Group()
 group.name='抬板白墙与南岸细部'
 const blocks=[],stones=[],leaves=[]
 function box(x,y,z,w,h,d,color,yaw=0){
   blocks.push([new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(w,h,d)).setPosition(x,y,z),color])
 }
 function strip(p,q,y,w,h,col){
   const [x,z]=p,[u,v]=q
   box((x+u)/2,y,(z+v)/2,Math.hypot(x-u,z-v)+.008,h,w,col,Math.atan2(z-v,u-x))
 }
 // Close the skirt under the cantilever on either side of the main gate.
 // Stop at the actual returns. Neither the threshold nor the forecourt moves.
 for(const [z0,z1] of [[-58.716,-22.583],[17.464,100.27]]){
   const d=z1-z0,z=(z1+z0)/2
   box(152.77,.016,z,.33,5.39,d,0xfffefa)
   box(152.78,2.665,z,.41,.105,d,0xe5e2d9)
   box(152.88,2.584,z,.14,.042,d,0x918d83)
   for(let i=z0+2.56;i<z1-.12;i+=2.56)box(152.94,.18,i,.014,4.77,.017,0xbfbcb3)
   for(let i=0;i<4;i++)box(152.941,1.39-i*1.18,z,.014,.012,d,0xcecbc4)
 }
 box(146.42,.014,17.53,12.86,5.35,.18,0xfffefa)
 box(146.28,.014,-22.65,13.25,5.35,.18,0xfffefa)
 if(path){
   const [l,r,n,s]=span,[a,b,c,d]=terrace
   // A thin bridge slab, with air and water below. The adjacent stone
   // revetments terminate at its abutments instead of blocking the channel.
   for(const line of [shore,inlet])for(let i=1;i<line.length;i++){
     const p=line[i-1],q=line[i]
     if(p[0]===l&&q[0]===r)continue
     strip(p,q,-4.45,.103,.58,0x948b7a)
     strip(p,q,-4.169,.129,.072,0xe3daca)
   }
   for(const x of [l,r])box(x,-4.459,(s+n)/2,.096,.60,s-n,0x9d9382)
   box((l+r)/2,-4.244,(n+s)/2,r-l,.157,s-n,0x726750)
   for(const z of [n,s]){
     const sign=z===n?1:-1
     box((l+r)/2,-4.147,z+sign*.048,r-l,.08,.097,0x92816c)
     box((l+r)/2,-4.143,z+sign*.12,r-l,.03,.043,0xe9dfca)
   }
   // Just one projecting gridded terrace, on the pavilion side.
   box((a+b)/2,-4.145,d+.17,b-a,.026,.34,0xeadcc8)
   for(const z of [d,d+.34])box((a+b)/2,-4.127,z,b-a,.015,.031,0x887665)
   for(let j=0;j<6;j++)box(a+(b-a)*j/5,-3.943,c+.036,.039,.424,.04,0x594637)
   for(const y of [-4.08,-3.73])box((a+b)/2,y,c+.036,b-a+.04,.035,.045,0x584533)
   const planting=new T.Mesh(surface(beds,-3.99),new T.MeshStandardMaterial({color:0x42512a,roughness:1}))
   planting.receiveShadow=true;group.add(planting)
   for(const bed of beds)for(let i=0;i<bed.length;i++){
     strip(bed[i],bed[(i+1)%bed.length],-4.058,.103,.218,0xc6bdad)
   }
   // Wrap the glazing in the pale lintel and dark cap visible from the bank.
   // The overhang turns the corner above the west entry, leaving it open.
   for(const [y,h,tone] of [[2.23,.87,0xf5efe3],[2.725,.122,0x544232],[1.765,.09,0x564739]]){
     box(79.34,y,12.28,.42,h,18.2,tone)
     box(91.38,y,21.04,23.66,h,.39,tone)
     box(79.26,y,19.83,.55,h,2.6,tone)
   }
   box(79.02,2.97,19.93,.82,.36,2.02,0x534a40)
   box(79.257,-1.17,19.875,.125,5.98,.126,0x4c4138)
   box(79.257,-1.17,21.078,.125,5.98,.126,0x4c4138)
   box(78.32,-4.24,20.04,2.28,.156,2.32,0xccc2ae)
   // Two seating groups in the west lounge, gym faces the inlet.
   for(const z of [6.75,12.64]){
     box(77.77,-3.985,z,.64,.36,1.77,0xcfc2aa)
     box(77.77,-3.788,z,.56,.04,1.66,0x453d31)
     for(let j=-1;j<2;j++)box(77.76,-3.64,z+j*.51,.52,.31,.52,0x586036,.15*j)
   }
   for(const z of [8.48,10.84]){
     box(76.96,-3.962,z,.83,.42,.86,0xe6d8bd)
     box(76.6,-3.55,z,.14,.55,.86,0xf4ecdf)
     for(const dz of [-.38,.38])box(77,-3.666,z+dz,.8,.24,.093,0xf1e4cd)
   }
   box(77.36,-3.79,9.66,.85,.07,.85,0x897456)
   box(77.36,-3.983,9.66,.27,.38,.27,0x6d5946)
   for(const x of [88.48,90.47,94.35,96.37]){
     box(x,-4.052,22.55,.76,.2,1.86,0x454746)
     box(x,-3.935,22.67,.63,.04,1.53,0x2c3033)
     for(const side of [-.325,.325]){
       box(x+side,-3.45,21.92,.061,1.18,.078,0x4f5154)
       box(x+side,-2.92,22.17,.072,.065,.56,0x424144)
     }
     box(x,-2.906,21.92,.79,.124,.15,0x413e3f)
     box(x,-2.73,21.92,.43,.28,.053,0x2f3536)
   }
   if(maple){
     const second=maple.clone(false)
     second.position.set(85.65,-4.008,20.06)
     second.rotation.y+=1.9
     second.scale.set(3.15,3.22,2.97)
     group.add(second)
   }
   if(pine){
     const second=pine.clone(false)
     second.position.set(98.06,-4.008,15.93)
     second.rotation.set(0,0,0)
     second.scale.set(1.73,1.94,1.73)
     group.add(second)
   }
   let rSeed=2751
   const rand=()=>((rSeed=rSeed*16807%2147483647)/2147483647)
   // Reuse the estate's boxwood geometry, batch and distance levels.
   function boxwood(x,y,z,w,h){
     if(!shrub)return
     const bush=shrub.clone(false)
     bush.userData.planting_zone='下沉水庭｜南岸黄杨'
     bush.position.set(x,y,z);bush.rotation.set(0,rand()*Math.PI*2,0)
     bush.scale.set(w,h,w*.86)
     group.add(bush)
   }
   const cluster=(dst,x,y,z,w,h,d,color)=>{
     const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rand()*.49,rand()*2,rand()*.26))
     dst.push([m.scale(new T.Vector3(w,h,d)).setPosition(x,y,z),color])
   }
   for(const bed of beds){
     const xs=bed.map(v=>v[0]),zs=bed.map(v=>v[1])
     for(let x=Math.min(...xs)+.29;x<Math.max(...xs);x+=.53){
       for(let z=Math.min(...zs)+.28;z<Math.max(...zs);z+=.54){
         const u=x+.23*(rand()-.5),v=z+.22*(rand()-.5)
         if(!contains(u,v,bed)||u>89.13&&u<95.97)continue
         const size=.48+rand()*.45,h=.35+rand()*.62
         if(shrub)boxwood(u,-4.019,v,size,h)
         else cluster(leaves,u,-3.96,v,size*.55,h*.63,size*.43,[0x405631,0x68773d,0x375435,0x6e743c][Math.floor(rand()*4)])
       }
     }
   }
   for(const [x,z,k] of [[83.7,14.38,.7],[86.67,14.86,.6],[89.4,15.21,.67],[96.55,16.21,.61],[99.91,16.38,.87],[105.46,17.58,.93],[107.53,17.74,.9]]){
     for(let i=0;i<6;i++){
       const size=k*(i===0?.87:.19+rand()*.39),a=rand()*6.28
       cluster(stones,x+Math.cos(a)*i*.166,-4.194+size*.36,z+Math.sin(a)*i*.11,size,size*(.86+rand()*.52),size*.74,[0xa2947f,0x928672,0xb4a794,0x887f6f][i%4])
     }
   }
 }
 // Break the regular silhouettes of the stones without extra batches.
 const rock=new T.DodecahedronGeometry(1,1),pos=rock.attributes.position
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   const k=1+.18*Math.sin(4*x+2*z)*Math.cos(6*y+3*z)+.068*Math.sin(x*12-z*9)
   pos.setXYZ(i,k*x-.21*y,Math.min(.65,k*y+.12*x),k*z)
 }
 rock.computeVertexNormals()
 for(const [set,geo] of [[blocks,new T.BoxGeometry()],[stones,rock],[leaves,new T.IcosahedronGeometry(1,1)]]){
   if(!set.length)continue
   const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.87}),set.length)
   set.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))})
   mesh.receiveShadow=true
   group.add(mesh)
 }
 return group
}
