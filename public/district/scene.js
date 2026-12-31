import * as T from 'three'
import {areas,blocks} from './blocks.mjs?v=2701'
import {ridgeRoofs,transmission,towerX,lineZ} from './structures.js?v=16'
import {planeAvenue} from './plane-trees.js?v=2'
import {ground,facets,eastOffset} from './grade.mjs'
import {boundaries} from './boundaries.js?v=2801'
import {perimeter} from './perimeter.mjs?v=11'
import {rim,stops,eastWalk,outside} from './navigation.mjs?v=2801'

import {parkPlan,plantPark} from './park.mjs?v=4'
import {footbridges,workshopRoofs,water,groveShade} from './edge.js?v=4'
import {streets,markSection,corners} from './streets.mjs?v=4'
import {westGround,plantWest,westDrives} from './xisanqi.mjs?v=2403'
import {westDetails} from './west-details.js?v=2403'
import {urbanDetails} from './quarter.js?v=2801'
import {eastLandscape,plantEast} from './north.mjs?v=2701'
import {skyline,distantLawn,lawnStart} from './skyline.js?v=6'
import {residenceMaterial,addRelief} from './facades.js?v=12'

// Shared base colour for the street lawns and the distant park extension.
const lawn=0x91a186

// The other blocks share a simpler finish.
// Layer the retail bases and sky bridges in warmer stone, darker fascia
// and full-height glazing. The upper offices have finer bays and spandrels.
function businessMaterial(){
 const material=new T.MeshLambertMaterial()
 material.customProgramCacheKey=()=> 'commercial-courts'
 material.onBeforeCompile=s=>{
   const decl='varying vec4 office;\n'
   s.vertexShader=decl+'attribute float levels;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float span=abs(normal.x)>.5?length(instanceMatrix[2].xyz):length(instanceMatrix[0].xyz);
     office=vec4(uv.x*max(1.,floor(span/2.45)),uv.y*levels,normal.y,levels);
   `)
   s.fragmentShader=decl+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 aa=clamp(fwidth(office.xy)*.65,vec2(.001),vec2(.45));
     vec2 edge=abs(fract(office.xy)-.5);
     float plinth=1.-step(3.5,office.w);
     float sill=mix(.32,.405,plinth);
     float across=1.-smoothstep(.448-aa.x,.448+aa.x,edge.x);
     float vertical=1.-smoothstep(sill-aa.y,sill+aa.y,edge.y);
     float mullion=smoothstep(.014-aa.x,.014+aa.x,edge.x);
     float variation=fract(sin(dot(floor(office.xy),vec2(8.24,19.36)))*234.17);
     vec3 tint=mix(vec3(.084,.139,.165),vec3(.238,.30,.334),variation);
     vec3 wall=mix(diffuseColor.rgb,vec3(.22,.185,.134),plinth*.62);
     float upper=step(office.w-.13,office.y);
     vec3 finish=mix(wall,tint,across*vertical*(.72+.28*mullion));
     finish*=1.-.36*upper;
     if(abs(office.z)>.5){
        finish=mix(vec3(.32,.327,.32),vec3(.53,.51,.47),plinth*.47);
     }
     diffuseColor.rgb=finish;
   `)
 }
 return material
}
function massMaterial(){
 const m=new T.MeshLambertMaterial()
 m.onBeforeCompile=s=>{
   const decl='varying vec3 band;\n'
   s.vertexShader=decl+'attribute float levels;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float span=abs(normal.x)>.5?length(instanceMatrix[2].xyz):length(instanceMatrix[0].xyz);
     band=vec3(uv.x*max(1.,floor(span/3.5)),uv.y*levels,normal.y);
   `)
   s.fragmentShader=decl+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 cell=abs(fract(band.xy)-.5);
     vec2 aa=clamp(fwidth(band.xy),vec2(.002),vec2(.45));
     vec2 pane=1.-smoothstep(vec2(.34,.255)-aa,vec2(.34,.255)+aa,cell);
     float detail=1.-smoothstep(.15,.55,max(aa.x,aa.y));
     float dark=1.-smoothstep(.1,.2,diffuseColor.g);
     if(abs(band.z)<.5){
        float windowArea=mix(.35,pane.x*pane.y,detail);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.085,.135,.165),vec3(.019,.027,.034),dark),windowArea*.59);
        diffuseColor.rgb*=.84+.16*smoothstep(.05,2.,band.y);
     }else{
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.51,.50,.465),mix(.38,.04,dark));
     }
   `)
 }
 return m
}
export function district(parent,settings={},treeModel=null,streetTrees=[]){
 const root=new T.Group(),mat=massMaterial(),batches={},enabled={}
 parent.add(root);root.name='周边 · 视野与日照'
 const cfg={power:areas.power.height,icbc:areas.icbc.height,school:areas.school.height,mall:areas.mall.height,...settings}
 const walls=perimeter(),enclosure=wallMesh(walls)
 root.add(enclosure)
 const towers=batches.power=transmission()
 const distant=batches.horizon=skyline()
 root.add(towers,distant,distantLawn(lawn))
 let list,buildings
 const roofs={}
 function update(){
   cfg.mall=Math.min(cfg.mall,areas.mall.max)
   buildings=blocks(cfg.school,cfg.mall,cfg.icbc)
   towers.setHeight(cfg.power)
   towers.visible=enabled.power=cfg.powerOn!==false
   list=buildings.concat(walls)
   for(const key of Object.keys(areas)){
     if(key==='horizon'){distant.visible=enabled.horizon=cfg.horizonOn!==false;continue}
     if(key==='power')continue
     const subset=buildings.filter(b=>b.area===key)
     let mesh=batches[key]
     if(!mesh){
       const geo=new T.BoxGeometry()
       geo.setAttribute('levels',new T.InstancedBufferAttribute(new Float32Array(subset.length),1))
       mesh=batches[key]=new T.InstancedMesh(geo,key==='metro'?new T.MeshLambertMaterial():key==='mall'?businessMaterial():residenceMaterial(key)??mat,subset.length)
       mesh.name=areas[key].name
       mesh.receiveShadow=mesh.castShadow=true
       // The split gatehouse has one shared canopy and glazed reveals
       // in boundaries.js. Skip the standard flat entrance on each wing.
       addRelief(mesh,key,key==='west'?subset.filter(b=>b.id!==13):subset)
       urbanDetails(mesh,key,subset)
       westDetails(mesh,key,subset)
       if(key==='keshi')workshopRoofs(mesh,subset)
       root.add(mesh)
     }
     if(subset[0]?.rise){
        const pitched=subset.filter(b=>b.rise)
        if(!roofs[key])mesh.add(roofs[key]=ridgeRoofs(pitched))
        roofs[key].userData.rows=pitched
     }
     const levels=mesh.geometry.getAttribute('levels')
     mesh.userData.rows=subset
     subset.forEach((b,i)=>{
       const matrix=new T.Matrix4().makeRotationY(b.yaw)
       matrix.scale(new T.Vector3(b.w,b.top-b.base,b.d)).setPosition(b.x,(b.top+b.base)/2,b.z)
       mesh.setMatrixAt(i,matrix)
       mesh.setColorAt(i,new T.Color(key==='mall'?(b.f<=3?0xcfae85:b.z<330?0xd3cabc:0xb6b4ab):areas[key].tone))
       levels.setX(i,b.f)
     })
     levels.needsUpdate=mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
     mesh.computeBoundingSphere()
     mesh.visible=enabled[key]=cfg[key+'On']!==false
   }
 }
 update()
 const detailLevels=Object.values(batches).flatMap(mesh=>mesh.children.map(o=>o.userData.lod).filter(Boolean))
 const fences=boundaries(root,enabled)
 detailLevels.push(fences.detail)
 const {field,trunks,treeDetail,roadMode}=landscape(root,list,treeModel,streetTrees,fences)
 roadMode(cfg.currentRoad)
 for(const x of towerX)trunks.push([x,lineZ,5.8,'power'])
 enclosure.visible=enabled.icbc;field.visible=enabled.school
 return {root,batches,enabled,cfg,trunks,treeDetail,fences,get buildings(){return buildings},get list(){return list},
    facadeDetail(eye){for(const updateDetail of detailLevels)updateDetail(eye)},
    change(name,value){
      if(name==='currentRoad'){cfg.currentRoad=value;roadMode(value);return}
      if(typeof value==='boolean'){
        cfg[name+'On']=batches[name].visible=enabled[name]=value
        fences.refresh()
        if(name==='school')field.visible=value
        if(name==='icbc')enclosure.visible=value
      }else{cfg[name]=value;update()}
    },
    pick(ray,limit=Infinity){
      if(!root.visible)return
      const targets=Object.values(batches).filter(b=>b.visible&&b.isMesh)
      if(enabled.icbc)targets.push(enclosure)
      for(const key in roofs)if(enabled[key])targets.push(roofs[key])
      if(enabled.power)targets.push(towers.steel)
      const [first]=ray.intersectObjects(targets,false)
      if(first&&first.distance<limit)return first.object.userData.rows[first.instanceId]
    }}
}

// One batch for the white rendered wall, stone foot, coping and pilasters.
// The large pale panels use the same stepped levels as collision and shadow.
function wallMesh(walls){
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),4*walls.length)
 mesh.name='工行 · 园区白墙';mesh.castShadow=mesh.receiveShadow=true
 mesh.userData.rows=[]
 let i=0
 for(const b of walls){
    function box(w,d,lo,hi,color,dx=0){
       const matrix=new T.Matrix4().makeRotationY(b.yaw)
       matrix.scale(new T.Vector3(w,hi-lo,d)).setPosition(b.x+dx*b.c,(lo+hi)/2,b.z-dx*b.s)
       mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color))
       mesh.userData.rows.push(b);i++
    }
    box(b.w,b.d,b.base,b.top,0xf5f4ef)
    box(b.w,.36,b.base,b.base+.4,0xb4b4af)
    box(b.w,.41,b.top-.085,b.top,0xdadad3)
    box(.38,.41,b.base,b.top,0xfffef9,-b.w/2+.03)
 }
 return mesh
}

// All surface colours are painted into the same triangulated grade. Draw ground
// triangles in paint order before opaque objects (and after the sky). No
// vertical stack of road strips, polygon offsets or coincident-depth tests.
function landscape(root,rows,treeModel,streetTrees,fences){
 const mat=new T.MeshLambertMaterial({vertexColors:true,depthFunc:T.AlwaysDepth})
 let data=[],colors=[]
 function tri(c,a,b,d){
    facets(a,b,d,(p,q,r)=>{
      if(Math.abs((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]))<1e-6)return
      for(const [x,z] of [p,q,r]){data.push(x,ground(x,z),z);colors.push(c.r,c.g,c.b)}
    })
 }
 function patch(col,...p){
    const c=new T.Color(col)
    for(let i=2;i<p.length;i++)tri(c,p[0],p[i],p[i-1])
 }
 function rect(col,l,t,r,b){patch(col,[l,t],[r,t],[r,b],[l,b])}
 function segment(col,x,z,u,v,w){
   const k=.5*w/Math.hypot(u-x,v-z),a=(v-z)*k,b=(x-u)*k
   patch(col,[x+a,z+b],[u+a,v+b],[u-a,v-b],[x-a,z-b])
 }
 function finish(name,order){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(data,3))
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.computeVertexNormals()
   const m=new T.Mesh(g,mat)
   m.name=name;m.receiveShadow=true;m.renderOrder=order
   root.add(m);data=[];colors=[]
   return m
 }
 const path=0xcdc7b7,park=0x819977,plain=lawn
 // Keep the raised courtyard, ponds, garage and covered street uncovered.
 rect(plain,-1800,-1550,1800,-134)
 rect(plain,-1800,105.991,1800,lawnStart)
 rect(plain,-1800,-134,-155.674,105.991)
 rect(plain,172.235,-134,1800,105.991)
 const north=[...rim,[172.235,-134],[-155.674,-134]]
 for(const [i,j,k] of T.ShapeUtils.triangulateShape(north.map(p=>new T.Vector2(...p)),[]))
   tri(new T.Color(lawn),north[i],north[k],north[j])
 rect(lawn,-155.674,-335,172.235,-134)
 rect(park,-155.674,-382,172.235,-335)
 rect(park,202,-434,465,-412.5)
 rect(park,3,-261,70,-138)
 rect(path,...eastWalk)
 patch(lawn,[-388,-19],[-176,-70],[-176,95],[-186,106],[-387,106])
 patch(lawn,[-387,72],[-368,66],[-387,106],[-412,89])
 rect(lawn,218,-250,463,-161)
 rect(lawn,218,-378,463,-250)
 rect(park,203,-382,218,-162)
 rect(lawn,218,-133,382,97)
 rect(park,382,-133,466,97)
 rect(park,203,136,466,165)
 rect(lawn,219,165,462,486)
 rect(park,-155.7,136,149,202)
 rect(lawn,-155.7,202,13,486)
 rect(0xb2b3a3,13,202,149,486)
 rect(park,149,136,172.2,486)
 rect(park,-388,136,-176,164)
 rect(park,-1290,511.5,755,640)
 rect(lawn,-1290,541,755,561)
 segment(path,-1040,530,760,530,3.4)
 segment(path,-1040,569,760,569,3.4)
 parkPlan({rect,patch,segment,lawnStart})
 footbridges(root)
 water(root)
 patch(0x95a48a,[-482,-381],[-176,-381],[-176,-160],[-445,-160])
 const paths=[
   [-443,-336,-175,-336,7],[-441,-298,-176,-298,6],[-429,-258,-176,-258,6],
   [-444,-214,-175,-214,7],[-335,-381,-335,-160,8],[-258,-336,-258,-214,6],
   [-186,-381,-186,-161,6],[-413,-335,-413,-214,6],
   [-367,23,-175,23,5],[-364,67,-173,67,4],[-269,-42,-269,109,4],
   [202,-353,464,-353,4],[202,-324,464,-324,4],[217,-378,217,-254,4],
   [278,-381,278,-250,3.8],[362,-381,362,-302,4],[452,-381,452,-320,4],
   [217,-294,298,-294,3],[202,-264,459,-264,4],[290,-324,290,-196,4],[339,-262,339,-196,4],[339,-196,422,-196,4],[422,-196,422,-148,5.6],[422,-196,422,-282,3],[422,-282,465,-282,3],[216,-196,280,-196,4],
   [302,-143,302,-42,4],[302,-42,272,-42,4],[272,-42,272,30,4],
   [302,-42,332,-42,4],[332,-42,332,30,4],
   [302,30,302,42,4],[302,64,302,115,5.6],
   [276,42,328,42,4],[276,64,328,64,4],[276,42,276,64,4],[328,42,328,64,4],[201,30,473,30,3.6],[201,-60,378,-60,3],
   [202,290,474,290,4],[282,238,282,492,4],[402,132,402,490,4],[202,400,474,400,4],
   [-159,245,10,245,4],[-159,281,10,281,3],[-158,320,20,320,4],
   [20,207,20,490,7],[142,207,142,490,7],[20,461,142,461,6],
   [81,135,81,458,5],[17,318,173,318,6],[17,280,173,280,4],
   [-158,170,-95,184,4],[-95,184,11,154,4],[11,154,94,176,4],[94,176,175,149,4],
   [-157,195,175,195,2.5],[-157,142,175,142,2.5],[-76,134,-76,217,3],
   [-93,-298,-93,-146,5],[-152,-254,157,-254,4],[53,-262,53,-140,3],
   [147,-190,147,-122,3.5],[168,-122,147,-122,4],[25,-122,25,-148,3],
   [13,-146,73,-146,3],[74,-242,74,-145,3],[15,-182,74,-182,2.5],
   [-30,-114,-30,-94,3],[-153,-141,-74,-141,3]
 ]
 eastLandscape({rect,patch,segment,paths})
 westGround({rect,patch,segment,paths})
 // The gate approach is a continuation of the pavement. Streets are
 // painted last so even oblique crossings leave the kerb lines intact.
 paths.push([-776,-745.55,-775.2,-777,4.4],[-775.2,-777,-813,-792,3.6],
    [207,-521,297,-521,5.8],[297,-521,297,-550,5],
    [-202,23,-177,23,8.4],[-200,23,-200,12,5],[-200,12,-247,12,5],
    [-247,12,-247,23,5],[-181,35,-181,23,4],
    [-1288,-310,-1298,-354,6])
 for(const {x,z,c,s,w,kind} of fences.gates){
    const half=kind==='side'?5.4:kind==='longyue'?10:8.5
    const drive=[x-half*s,z-half*c,x+half*s,z+half*c,w-.45]
    paths.push(drive)
    if(kind!=='side')segment(0x998e7c,...drive.slice(0,4),w+.24)
 }
 for(const r of paths)segment(path,...r)
 for(const r of westDrives){
    segment(0xcfc8bd,...r,11.3)
    segment(0x868e8e,...r,7.4)
    paths.push([...r,9])
 }
 for(const b of rows){
    if(b.wall||b.bottom)continue
    const a=b.w/2+1.4
    segment(0xbebcaf,b.x-a*b.c,b.z+a*b.s,b.x+a*b.c,b.z-a*b.s,b.d+3)
    // Low planted strips beside the pedestrian aprons. Leave each
    // portico approach clear and skip the narrow setback pieces.
    if(['west','moon','huahong','one','taoyuan','luxin','silicon','forest','maple','feili'].includes(b.area)&&b.d>3&&b.f>1){
       const turned=b.area!=='west'&&b.d>b.w
       const w=turned?b.d:b.w,d=turned?b.w:b.d
       const c=turned?-b.s:b.c,s=turned?b.c:b.s
       for(const side of [-1,1]){
          const x=b.x+side*s*(d/2+1.9),z=b.z+side*c*(d/2+1.9)
          for(const sign of [-1,1]){
             const l=sign*2.8,r=sign*(w/2-.2)
             if(r*sign>3)segment(0x748967,x+l*c,z-l*s,x+r*c,z-r*s,1.32)
          }
          segment(0xd6cec0,x-s*side*1.7,z-c*side*1.7,x+s*side*1.3,z+c*side*1.3,3.8)
       }
    }
 }
 // Setts at the threshold, flush with the existing ground. Keep the
 // wheel paths continuous across the join to the interior paths.
 for(const {x,z,c,s,w,kind} of fences.gates){
    if(kind==='side')continue
    const apron=(col,u,l,r,width)=>segment(col,x+u*c+s*l,z-u*s+c*l,x+u*c+s*r,z-u*s+c*r,width)
    apron(0xb3aa98,0,-3.8,4.3,w-.6)
    apron(0xd0c6b4,0,-3.5,4,w-.98)
    for(const side of [-1,1])apron(0x958d7f,side*(w/2-.88),-3.5,4,.09)
    for(let j=-5;j<=5;j++)apron(0xb9b19f,0,j*.66-.021,j*.66+.021,w-1.85)
 }
 // Continuous streets across the former model boundary. The T-junctions
 // at -148 stop at the edges of the ICBC site. Its north frontage is far
 // beyond the track, along Jiancaicheng East Road.
 const white=0xe2dfc8
 function paintRoads(current){
 const roads=streets(current),junctions=[]
 // Join the stripes of successive segments on their angle bisector.
 for(const [k,a] of roads.entries()){
   const b=roads[k+1]
   if(a.axis&&a.axis===b?.axis&&a.w===b.w&&Math.hypot(a.x+a.d*a.c-b.x,a.z+a.d*a.s-b.z)<.01){
     const scale=1+a.c*b.c+a.s*b.s
     a.end=b.start=[-(a.s+b.s)/scale,(a.c+b.c)/scale]
   }
 }
 function paint(a,col,start,end,off,width){
   const {x,z,c,s}=a
   if(end<=start)return
   const left=a.start&&start<=0,right=a.end&&end>=a.d
   if(!left&&!right)return segment(col,x+c*start-s*off,z+s*start+c*off,x+c*end-s*off,z+s*end+c*off,width)
   const point=(at,normal,t)=>[x+c*at+normal[0]*t,z+s*at+normal[1]*t]
   const p=t=>point(left?0:start,left?a.start:[-s,c],t)
   const q=t=>point(right?a.d:end,right?a.end:[-s,c],t)
   const l=off-width/2,r=off+width/2
   patch(col,p(l),q(l),q(r),p(r))
 }
 const asphalt=0x696f70,edge=0xb9b9a8
 for(const a of roads){
    paint(a,0xcec9b9,-a.pad,a.d+a.pad,0,a.w)
    paint(a,edge,-a.pad,a.d+a.pad,0,2*a.r+.44)
 }
 for(const a of roads){
    paint(a,asphalt,-a.pad,a.d+a.pad,0,2*a.r)
    for(const b of roads){
       const det=a.c*b.s-a.s*b.c
       if(Math.abs(det)<.20||a.axis&&a.axis===b.axis)continue
       const dx=b.x-a.x,dz=b.z-a.z
       const i=(dx*b.s-dz*b.c)/det,j=(dx*a.s-dz*a.c)/det
       if(i>=-.1&&i<=a.d+.1&&j>=-.1&&j<=b.d+.1){
          if(det>0)junctions.push([a,b,i,j])
          const gap=(b.r+Math.abs(a.c*b.c+a.s*b.s)*a.r)/Math.abs(det)+.55
          const existing=a.cross.find(c=>Math.abs(c[0]-i)<1)
          if(existing)existing[1]=Math.max(existing[1],gap)
          else a.cross.push([i,gap])
       }
    }
 }
 for(const args of junctions)corners(...args,patch)
 for(const a of roads){
    const lane=(l,r)=>markSection(a,paint,l,r)
    let from=0
    for(const [i,k] of a.cross.sort((m,n)=>m[0]-n[0])){
       lane(from,i-k-5)
       for(const side of [-1,1]){
         const p=i+side*(k+2.15)
         if(p-2<0||p+2>a.d)continue
         for(let j=-a.r+.48;j<a.r;j+=.88)paint(a,white,p-1.65,p+1.65,j,.43)
         paint(a,white,p+side*2.25-.18,p+side*2.25+.18,-side*(a.median+a.motor)/2,a.motor-.22)
       }
       from=i+k+5
    }
    lane(from,a.d)
    // Continue the pavement across the verge only at aligned entrances.
    // Do not paint over the cycle lane or any crossing at the corner.
    if(a.tree)for(const g of fences.gates){
       const dx=g.x-a.x,dz=g.z-a.z
       const u=dx*a.c+dz*a.s,v=dz*a.c-dx*a.s,t=Math.abs(v)
       if(t<a.w/2||t>a.w/2+8||Math.abs(g.c*a.c-g.s*a.s)<.94)continue
       const half=g.w/2-.48
       if(u-half<0||u+half>a.d||a.cross.some(([p,gap])=>Math.abs(u-p)<half+gap+4))continue
       paint(a,0xcec9b9,u-half,u+half,Math.sign(v)*(a.r+a.tree/2),a.tree)
    }
 }
 return roads
 }
 // Keep a single traversable surface. Replace only the road section of
 // the vertex array on a mode change, so the two alignments never overlap.
 const roadStart=data.length
 const roads=paintRoads(false)
 let roadLimit=data.length
 // Replacement for the old sports ground. Same centre, 174 × 76 m outer
 // track and adjoining courts; all markings are flush with the pitches.
 function stadium(c,x,z,half,r,horizontal=false){
   const p=[]
   for(const k of [-1,1])for(let j=0;j<=(half?36:35);j++){
      const a=(j/36+(k<0?1:0))*Math.PI
      const u=r*Math.cos(a),v=half*k+r*Math.sin(a)
      p.push(horizontal?[x+v,z-u]:[x+u,z+v])
   }
   patch(c,...p)
 }
 function pitch(x,z,horizontal){
    const grass=0x70905f,ink=0xe8e6d2
    const line=(u,v,U,V)=>horizontal?segment(ink,x+u,z+v,x+U,z+V,.16):segment(ink,x+v,z+u,x+V,z+U,.16)
    for(const i of [-1,1]){
       line(-52,26*i,52,26*i)
       line(i*52,-26,i*52,26)
       line(i*36,-16,i*36,16)
       for(const s of [-1,1])line(i*52,s*16,i*36,s*16)
    }
    stadium(ink,x,z,0,8.3);stadium(grass,x,z,0,8.12)
    line(0,-26,0,26)
 }
 for(const [r,c] of [[40,park],[38,0xb05f4e],[37.85,0xb05f4e],[36.8,white],[36.68,0xb05f4e],[35.6,white],[35.48,0xb05f4e],[34.4,white],[34.28,0xb05f4e],[33,white],[32.8,0x70905f]])
    stadium(c,82.5,-98.46,49,r,true)
 pitch(82.5,-98.46,true)
 for(const z of [-103,-92]){
   rect(0x6d9690,-29,z-5,-4,z+5)
   for(const q of [-28.5,-16.5,-4.5])segment(white,q,z-4.6,q,z+4.6,.13)
   for(const s of [-1,1])segment(white,-28.5,z+s*4.55,-4.5,z+s*4.55,.13)
 }
 const surface=finish('周边 · 连续地面与道路',-500)
 let current=false
 function roadMode(value){
    if(current===!!value)return
    current=!!value
    const g=surface.geometry,old=g.attributes
    data=[];colors=[]
    paintRoads(current)
    const length=data.length
    g.dispose()
    for(const [attr,buffer] of [['position',data],['color',colors]]){
       const before=old[attr].array
       const after=new Float32Array(before.length-roadLimit+roadStart+length)
       after.set(before.subarray(0,roadStart))
       after.set(buffer,roadStart)
       after.set(before.subarray(roadLimit),roadStart+length)
       g.setAttribute(attr,new T.BufferAttribute(after,3))
    }
    roadLimit=roadStart+length
    g.deleteAttribute('normal')
    g.computeVertexNormals();g.computeBoundingSphere()
    data=[];colors=[]
 }
 // Continuous verge below the flat entrance plaza.
 const bank=new T.PlaneGeometry(28.24,146,90,146)
 bank.rotateX(-Math.PI/2);bank.translate(158.12,0,33)
 const vertices=bank.attributes.position
 for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),z=vertices.getZ(i)
    vertices.setY(i,.097+eastOffset(x,z))
 }
 bank.computeVertexNormals()
 const verge=new T.Mesh(bank,new T.MeshLambertMaterial({color:0x84996d}))
 verge.name='东门 · 缓坡绿地';verge.receiveShadow=true;root.add(verge)
 for(let j=0;j<6;j++){
    stadium(white,-47,402,30,45-j*1.3)
    stadium(0xb57259,-47,402,30,44.85-j*1.3)
 }
 stadium(0x70905f,-47,402,30,37);pitch(-47,402,false)
 const field=finish('学校 · 操场示意',-499)
 const trunks=[]
 const existingSouth=streets(true).filter(a=>a.axis==='xiaokou'&&a.w===16)
 const clear=(x,z,ownRoad=null)=>{
    if(fences.barriers.some(a=>{
      const u=x-a.x,v=z-a.z
      return Math.abs(u*a.c-v*a.s)<a.w/2+.65&&Math.abs(u*a.s+v*a.c)<a.d/2+.68
    }))return false
    if(existingSouth.some(a=>{
      const u=x-a.x,v=z-a.z,p=u*a.c+v*a.s
      return p>=-1&&p<=a.d+1&&Math.abs(v*a.c-u*a.s)<a.r+1.6
    }))return false
    if(x> -402&&x< -337&&z> -947&&z< -835)return false
    if(x>737&&x<842&&z>555||x>0&&x<47&&z> -535&&z< -430)return false
    if(x>69&&x<155&&z> -491&&z< -476)return false
    if(x> -1019&&x< -893&&Math.abs(z+742.8-(x+932.2)*.105)<10.85||
       x> -961&&x< -891&&z> -806&&z< -719)return false
    for(const b of rows){
      const u=x-b.x,v=z-b.z
      if(Math.abs(u*b.c-v*b.s)<b.w/2+3&&Math.abs(u*b.s+v*b.c)<b.d/2+3)return false
    }
    for(const a of roads){
      const u=x-a.x,v=z-a.z,p=u*a.c+v*a.s
      if(p< -2||p>=a.d+2)continue
      const offset=Math.abs(v*a.c-u*a.s)
      if(a===ownRoad){
         const edge=a.median/2+a.motor
         if(offset>=edge+.48&&offset<=edge+a.island-.48)continue
         if(offset<a.r+.48)return false
      }else{
         // Reserve the frontage before scattering the neighbouring garden trees.
         const margin=!ownRoad&&(a.axis==='east'||a.axis==='xindu')?a.w/2+2.8:a.r+1.8
         if(offset<margin)return false
      }
    }
    for(const [l,t,r,b,w] of paths){
       const u=r-l,v=b-t,s=Math.max(0,Math.min(1,((x-l)*u+(z-t)*v)/(u*u+v*v)))
       if(Math.hypot(x-l-s*u,z-t-s*v)<w/2+1.15)return false
    }
    // Leave a clear approach from each street viewpoint.
    return !Object.values(stops).some(([,u,v,angle])=>{
       const dx=x-u,dz=z-v,r=Math.hypot(dx,dz)
       return r<2.6||(r<16&&-dx*Math.sin(angle)-dz*Math.cos(angle)>.79*r)
    })
 }
 // Low-detail marker trees only; do not cast unverified tree shadows.
 const trees=[]
 for(let x=-1031;x<755;x+=9)for(const z of [520,538,564]){
    if(towerX.some(t=>Math.abs(t-x)<10)||Math.abs(x-112)<12)continue
    tree(x,z,4.6+Math.cos(x*.34+z))
 }
 let seed=4081
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 function tree(x,z,h){
    if(!clear(x,z))return
    trunks.push([x,z,.38])
    trees.push([x,z,h])
 }
 // Reuse the existing deciduous tree asset for the strip facing the south
 // windows. No texture fetch, no per-tree draw calls. Never shade the site.
 let parkLine
 const parkTrees=[]
 for(let i=0;i<94;i++){
    const x=random()*302-147,z=142+random()*50,h=5.4+random()*4.4
    if(!clear(x,z))continue
    if(treeModel){parkTrees.push([x,z,h]);trunks.push([x,z,.35])}
    else tree(x,z,h)
 }
 // Keep planting positions identical regardless of texture availability.
 const seedAfterPark=seed
 if(parkTrees.length){
    // Use a clean material so the estate's baked GI shader is not run offsite.
    const mat=treeModel.mat.clone()
    const line=new T.InstancedMesh(treeModel.geo,mat,parkTrees.length)
    line.name='南侧绿地 · 示意乔木';line.receiveShadow=true
    parkTrees.forEach(([x,z,h],i)=>{
       const m=new T.Matrix4().makeRotationY(random()*6.28)
       m.scale(new T.Vector3(h*.91,h,h*.86)).setPosition(x,ground(x,z),z)
       line.setMatrixAt(i,m)
       line.setColorAt(i,new T.Color().setRGB(.76+random()*.2,.78+random()*.22,.69+random()*.22))
    })
    parkLine=line
    root.add(line)
 }
 seed=seedAfterPark
 for(const [x,z,w,d,n] of [[-150,-325,308,180,180],[-361,13,175,66,105],[223,-118,225,213,155],[223,175,229,301,240],[290,-329,165,160,90]]){
    for(let i=0;i<n;i++)tree(x+w*random(),z+d*random(),4+random()*5)
 }
 for(let z=144;z<480;z+=9)for(const x of [-149,161,211,454])tree(x,z,6+2*random())
 for(const z of [-427,-418,-378,-356.65,-329,-299,-269]){
    for(let x=208;x<(z<-300?463:278);x+=9)tree(x,z+random()*.34,5+random()*3)
 }
 for(let i=0;i<95;i++)tree(-151+random()*317,-377+random()*40,5+random()*4)
 for(let i=0;i<240;i++)tree(-444+random()*260,-378+random()*214,4+random()*4)
 // Distant park trees use one coarse canopy batch. Only swap the park to
 // the existing street tree LODs when a visitor approaches the south bank.
 plantEast(tree,random)
 plantWest(tree,random)
 // Trunks share a spatial index with the original estate trees. Maintain
 // clear crossings and preserve both the current and future Zhongdong lanes.
 const index=new Map(),cell=(x,z)=>Math.floor(x/6)+1024*Math.floor(z/6)
 function reserve(x,z){
    const id=cell(x,z)
    if(!index.has(id))index.set(id,[])
    index.get(id).push([x,z])
 }
 for(const [x,z] of [...streetTrees,...trunks])reserve(x,z)
 function room(x,z,r){
    const id=cell(x,z)
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
       const row=index.get(id+a+1024*b)
       if(row?.some(([u,v])=>(x-u)**2+(z-v)**2<r*r))return false
    }
    return true
 }
 const understory=[],planes=[],firstRow=trees.length
 let separators=0
 function row(road,side,inner=false){
    const {c,s,cross,r,d,w,axis,island,median,motor}=road
    const plane=axis==='xindu'
    const spacing=inner?7.45:plane?7.85:w>=25?6.65:7.6
    const outer=road.tree?road.tree/2:axis==='east'?1.1:Math.min(2.55,road.walk*.52)
    const off=side*(inner?median/2+motor+island/2:r+outer)
    for(let j=4+random()*2;j<d-3;j+=spacing){
       if(cross.some(([at,gap])=>Math.abs(j-at)<gap+(inner?7:5.5)))continue
       const x=road.x+c*j-s*off,z=road.z+s*j+c*off
       if(!outside(x,z)||
          x> -736&&x< -709&&z> -756&&z< -747||
          x>151&&x<216&&z>-32&&z<34||x>-190&&x<-148&&Math.abs(z+7)<16||
          x> -180&&x<206&&z> -137&&z<137&&!streetTrees.length)continue
       if(!room(x,z,4.45)||!clear(x,z,road))continue
       reserve(x,z)
       const h=(plane?10.85:inner?7.3:w>=25?8.3:7.05)+random()*1.94
       if(plane)planes.push([x,z,h])
       else trees.push([x,z,h,axis==='east'?(inner?1.12:1.26):0])
       if(inner)separators++
       trunks.push([x,z,plane?.53:.4])
       if(w>=23&&random()>.28){
         understory.push([x,z,-Math.atan2(s,c),1.68+random()*1.44,.35+random()*.26])
       }
    }
 }
 for(const road of roads)for(const side of [-1,1]){
    row(road,side)
    // The two 2 m planted strips are between the main and side lanes.
    // No trees on the double centre line, or across a pedestrian crossing.
    if(road.axis==='east'&&road.island)row(road,side,true)
 }
 // Low shrubs stay in the planting strip. They do not block the footway.
 const shrubs=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),understory.length)
 shrubs.name='沿街 · 绿篱';shrubs.receiveShadow=true
 understory.forEach(([x,z,yaw,w,h],i)=>{
   shrubs.setMatrixAt(i,new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(w,h,.79)).setPosition(x,ground(x,z)+.19,z))
   shrubs.setColorAt(i,new T.Color([0x556b3e,0x687f49,0x46673d,0x54753f][i%4]))
 })
 root.add(shrubs)
 const firstPark=trees.length
 // Existing roadside specimens also receive broader crowns. Do not
 // change the scale of garden, campus or riverside tree assets.
 function curb([x,z]){
   return roads.some(a=>{
      const dx=x-a.x,dz=z-a.z,p=dx*a.c+dz*a.s
      return p>=0&&p<=a.d&&Math.abs(dz*a.c-dx*a.s)<a.w/2+4
   })
 }
 const widths=trees.map((t,i)=>t[3]||(i>=firstRow||curb(t)?1.34:1))
 const roadside=trees.filter((_,i)=>widths[i]>1).concat(planes)
 const planeDetail=planeAvenue(root,planes)
 groveShade(root,roadside)
 root.children.at(-1).name='沿街 · 林下明暗'

 plantPark((x,z,h)=>{trunks.push([x,z,.38]);trees.push([x,z,h])})
 groveShade(root,trees.slice(firstPark))
 const parkCloud=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),trees.length-firstPark)
 parkCloud.name='东小口公园 · 远景林带'
 root.add(parkCloud)
 const stems=new T.InstancedMesh(new T.CylinderGeometry(.13,.19,1,5,1,true),new T.MeshLambertMaterial({color:0x685540}),trees.length)
 // Soften the change from leaf cards to coarse crowns in a district view.
 const canopy=new T.IcosahedronGeometry(1,1),pt=canopy.attributes.position
 for(let i=0;i<pt.count;i++){
   const x=pt.getX(i),y=pt.getY(i),z=pt.getZ(i),k=.981+.082*Math.sin(x*8+z*12+y*21)
   pt.setXYZ(i,k*x,k*y,k*z)
 }
 // At a few pixels per tree, use the coarse icosahedron. Keep the
 // original colour, silhouette scale, positions and denser street meshes.
 const coarseCanopy=new T.IcosahedronGeometry(1.09,0)
 const crowns=new T.InstancedMesh(canopy,new T.MeshLambertMaterial(),trees.length)
 trees.forEach(([x,z,h],i)=>{
    stems.setMatrixAt(i,new T.Matrix4().makeScale(1,h*.53,1).setPosition(x,ground(x,z)+h*.265,z))
    const w=.325*h*(widths[i]||1)
    crowns.setMatrixAt(i,new T.Matrix4().makeRotationY(x+z).scale(new T.Vector3(w,h*.31,w)).setPosition(x,ground(x,z)+h*.76,z))
    const color=new T.Color([0x536b41,0x6e8046,0x768953,0x526a47][Math.floor(random()*4)])
    crowns.setColorAt(i,color)
    if(i>=firstPark){
       parkCloud.setMatrixAt(i-firstPark,new T.Matrix4().makeScale(.43*h,.48*h,.42*h).setPosition(x,ground(x,z)+h*.57,z))
       parkCloud.setColorAt(i-firstPark,color)
    }
 })
 crowns.userData.roadside=roadside.length
 crowns.userData.newRows=firstPark-firstRow+planes.length
 crowns.userData.separators=separators
 crowns.userData.planes=planes.length
 crowns.name='周边 · 示意树冠';crowns.receiveShadow=true;root.add(stems,crowns)
 // In street view replace nearby marker trees with the same ash trees as
 // the estate. Compact each distance range into a single instance buffer.
 stems.count=crowns.count=firstPark
 if(!treeModel?.near)return {field,trunks,roadMode}
 const leaves=treeModel.mat.clone()
 const near=new T.InstancedMesh(treeModel.near,leaves,trees.length)
 const mid=new T.InstancedMesh(treeModel.mid,leaves,trees.length)
 const far=new T.InstancedMesh(treeModel.geo,leaves,trees.length)
 // The four rows converge in the same sightline. Keep the lightest
 // leaf mesh through the next junction, with staggered changeovers.
 const avenue=new T.InstancedMesh(treeModel.distant||treeModel.geo,leaves,trees.filter(t=>t[3]).length)
 avenue.name='建材城东路 · 远景行道树'
 avenue.receiveShadow=true
 far.name='周边 · 远景乔木'
 near.name='周边 · 近景乔木';mid.name='周边 · 中景乔木'
 near.receiveShadow=mid.receiveShadow=far.receiveShadow=true
 // Use one extra batch for distant street trees. This keeps the near
 // crowns smooth without drawing 80 faces per background tree.
 const horizonCrowns=new T.InstancedMesh(coarseCanopy,crowns.material,firstPark)
 horizonCrowns.name='周边 · 天际线树冠';horizonCrowns.receiveShadow=true
 root.add(horizonCrowns)
 const groups=[stems,crowns,far,mid,near,avenue,horizonCrowns]
 for(const mesh of groups)mesh.frustumCulled=false
 root.add(far,mid,near,avenue)
 const sources=trees.map(([x,z,h,strip],i)=>{
    const m=new T.Matrix4().makeRotationY(random()*6.28)
    const w=h*(strip?strip+.04:widths[i]>1?1.42:1)
    m.scale(new T.Vector3(w*.82,h,w*.8)).setPosition(x,ground(x,z),z)
    const stem=new T.Matrix4(),crown=new T.Matrix4(),color=new T.Color()
    stems.getMatrixAt(i,stem);crowns.getMatrixAt(i,crown);crowns.getColorAt(i,color)
    const tint=new T.Color().setRGB(.78+random()*.23,.78+random()*.2,.64+random()*.24)
    if(widths[i]>1)tint.multiply(new T.Color().setRGB(.53,.98,.94))
    return {x,z,m,stem,crown,color,tint,range:strip?(605+92*Math.sin(x*2+z))**2:0}
 })
 let last=null,wasTele=false,firstPass=true,lastAspect,lastFov
 const lastRotation=new T.Quaternion()
 const frustum=new T.Frustum(),clip=new T.Matrix4(),treeBounds=new T.Sphere(new T.Vector3(),18)
 const coreMatrix=new T.Matrix4(),coreScale=new T.Vector3()
 function treeDetail(eye,tele,camera){
   if(camera&&!tele){
      const h=camera.position.y*Math.tan(camera.fov*Math.PI/360)/.44523
      if(h>275)crowns.geometry=coarseCanopy
      if(h<240)crowns.geometry=canopy
   }else crowns.geometry=canopy
   const dynamic=eye&&camera&&!tele
   if(!firstPass&&!tele&&!wasTele&&(!eye&&!last||eye&&last&&last.distanceToSquared(eye)<16&&
       (!dynamic||lastFov===camera.fov&&lastAspect===camera.aspect&&Math.abs(lastRotation.dot(camera.quaternion))>.998)))return
   firstPass=false
   wasTele=!!tele
   last=eye?.clone()
   planeDetail(eye)
   // The zoom shows a narrow slice of trees at very high magnification.
   // Keep the detailed silhouettes there and skip the rest of the district.
   if(tele||dynamic){
      const lens=tele||camera
      lens.updateMatrixWorld()
      frustum.setFromProjectionMatrix(clip.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse))
      lastRotation.copy(lens.quaternion);lastFov=lens.fov;lastAspect=lens.aspect
   }
   const inPark=eye&&Math.abs(eye.x)<185&&Math.abs(eye.z-169)<56&&eye.y<28
   if(parkLine)parkLine.geometry=inPark?treeModel.mid:treeModel.geo
   for(const mesh of groups)mesh.count=0
   parkCloud.visible=!tele&&(!eye||eye.z<415||eye.y>245)
   const count=parkCloud.visible?firstPark:sources.length
   const along=eye&&eye.y<170&&Math.abs(eye.z+402+Math.max(0,-eye.x-928)*.35)<186
   for(let k=0;k<count;k++){
      const t=sources[k]
      const d=eye?(t.x-eye.x)**2+(t.z-eye.z)**2+eye.y**2:Infinity
      if(tele||dynamic){
         // Margin covers 4 m of travel, a turn between updates and the reflected view.
         treeBounds.radius=tele?18:25+.21*Math.sqrt(d)
         treeBounds.center.set(t.x,5,t.z)
         if(!frustum.intersectsSphere(treeBounds))continue
      }
      // As the outer twigs become too small to resolve, grow the existing
      // coarse crown inside them. One stem and one crown at most per tree.
      const layered=along&&!tele&&d<t.range
      if(layered&&d>154**2){
         const f=T.MathUtils.smoothstep(Math.sqrt(d),154,Math.sqrt(t.range))
         const size=.13+.87*Math.pow(f,.32)
         coreMatrix.copy(t.crown).scale(coreScale.setScalar(size))
         crowns.setColorAt(crowns.count,t.color)
         crowns.setMatrixAt(crowns.count++,coreMatrix)
      }
      if(tele||d<232**2||(k>=firstPark&&d<398**2)){
         const group=d<29**2?near:tele||d<88**2?mid:far
         group.setColorAt(group.count,t.tint)
         group.setMatrixAt(group.count++,t.m)
      }else if(layered){
         avenue.setColorAt(avenue.count,t.tint)
         avenue.setMatrixAt(avenue.count++,t.m)
      }else{
         stems.setMatrixAt(stems.count++,t.stem)
         const batch=eye&&d>535**2&&k<firstPark?horizonCrowns:crowns
         batch.setColorAt(batch.count,t.color)
         batch.setMatrixAt(batch.count++,t.crown)
      }
   }
   for(const mesh of groups){
      mesh.visible=mesh.count>0
      if(!mesh.count)continue
      for(const attr of [mesh.instanceMatrix,mesh.instanceColor])if(attr){
         attr.clearUpdateRanges()
         attr.addUpdateRange(0,attr.itemSize*mesh.count)
         attr.needsUpdate=true
      }
   }
 }
 near.visible=mid.visible=far.visible=avenue.visible=horizonCrowns.visible=false
 return {field,trunks,treeDetail,roadMode}
}
