import * as T from 'three'
import {axis,floor,atelier,loft,rounded,finish} from './entry-craft.js?v=2'

// East is +X. From the gate, first the curly-edged stone basin and its
// raised quatrefoil, then the freestanding stone screen, then the long pool.
const rightAngle=Math.PI/2
const Z=axis,frontX=157.92,rearX=163.02,frontLevel=.532,streetLevel=.128
export const streetSpacing=1.86
export const streetCenters=Array.from({length:10},(_,i)=>new T.Vector2(rearX,Z+(i-4.5)*streetSpacing))
export const springCenters=Array.from({length:5},(_,i)=>new T.Vector2(frontX,Z+(i-2)*.699))

// Parallel offsets keep the bullnose at a constant width through the coves.
function contour(points){
 const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),true)
 const line=Array.from({length:points.length*5},(_,i)=>{
    const t=i/(points.length*5),p=curve.getPoint(t),n=curve.getTangent(t)
    return [p.x,p.z,n.z,-n.x]
 })
 return (s,h)=>line.map(([x,z,nx,nz])=>[x+s*nx,h,z+s*nz])
}

function waterSkin(root,source,X,ring,name,springRow=false){
 const g=new T.BufferGeometry(),pos=[],uv=[]
 for(const [x,y,z] of ring){pos.push(X+x,floor+y,Z+z);uv.push(x/4,z/4)}
 const triangles=T.ShapeUtils.triangulateShape(ring.map(([x,,z])=>new T.Vector2(x,z)),[])
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(triangles.flatMap(([a,b,c])=>[c,b,a]));g.computeVertexNormals()
 const mesh=new T.Mesh(g,source)
 mesh.name='观玺｜迎宾前庭 · '+name
 mesh.userData.navigation_surface='water'
 mesh.userData.springRow=springRow
 root.add(mesh)
}
export function reflectingPool(root,m,source){
 const {put,box,orb:ball,finish:flush}=atelier(root,'观玺｜镜池')
 const porcelain=finish('汉白玉池沿',.07,.255,`
    vec2 p=vec2(P.x+.37*P.z,P.z-.35*P.y);
    float calcite=bands(p*3.2);
    diffuseColor.rgb*=.87+.25*calcite;
 `,`
    float level=smoothstep(.03,.41,P.y);
    outgoingLight*=vec3(.52,.55,.59)+level*vec3(.51,.50,.48);
    outgoingLight+=vec3(.073,.084,.095)*smoothstep(.28,.38,P.y);
 `)
 const stone=0xeee8dc,edge=0x26292f
 const quarter=[[1.969,0],[1.969,2.97],[1.969,4.13],[1.947,4.35],
    [1.656,4.53],[1.432,4.734],[1.37,5.02],[1.31,5.157],[1.09,5.218],[.59,5.218],[0,5.218]]
 const half=quarter.concat(quarter.slice(0,-1).reverse().map(([x,z])=>[-x,z]))
 const front=contour(half.concat(half.slice(1,-1).reverse().map(([x,z])=>[x,-z])))
 const dish=contour(Array.from({length:52},(_,i)=>{
    const a=i*Math.PI/26,r=1-.195*Math.pow(.5-.5*Math.cos(4*a),3)
    return [1.46*r*Math.cos(a),1.94*r*Math.sin(a)]
 }))
 // Long rounded ends as seen in plan. The two lobes share the same
 // surface with a shallow scallop in both banks where they join.
 const rear=(s,h)=>{
    const r=rounded(4.19+2*s,25.26+2*s,1.91+s,h)
    const bank=sign=>Array.from({length:43},(_,i)=>{
       const z=(21-i)*.48
       return [sign*(2.095+s-.208*Math.exp(-z*z*.29)),h,sign*z]
    })
    return [...r.slice(0,22),...bank(-1).reverse(),...r.slice(22),...bank(1).reverse()]
 }
 function mould(X,ring,material,color,profile){
    put(loft(profile.map(args=>ring(...args))),material,color,X)
 }
 mould(frontX,front,porcelain,stone,[[.196,-.05],[.196,.044],[.142,.066],[.142,.222],
    [.204,.255],[.211,.297],[.195,.323],[.17,.337],[.051,.337],[.037,.321],[.037,.269]])
 mould(frontX,front,m.bronze,edge,[[.055,.27],[.055,.323],[.033,.332],[0,.318],[-.01,.261]])
 // A flared stone bowl with a rolled lip. The five spring outlets sit only
 // on its raised water surface, leaving a broad still mirror around it.
 const bowlProfile=[[.80,.255],[.84,.278],[.965,.435],[.997,.454],[1.006,.478],
    [.999,.491],[1.01,.512],[1.003,.531],[.992,.542],[.967,.546],[.957,.525],[.957,.485]]
 const scaleDish=(k,h)=>dish(0,h).map(([x,y,z])=>[x*k,y,z*k])
 mould(frontX,scaleDish,porcelain,stone,bowlProfile)
 mould(rearX,rear,m.ivory,stone,[[.138,-.065],[.152,.12],[.144,.149],[.119,.168],[.038,.168],[.022,.145],[.017,.084]])
 mould(rearX,rear,m.bronze,edge,[[.036,.09],[.032,.145],[.01,.15],[-.01,.124],[-.01,.069]])
 waterSkin(root,source,frontX,front(0,.304),'海棠边镜池')
 waterSkin(root,source,frontX,scaleDish(.965,frontLevel),'花盘涌泉',true)
 waterSkin(root,source,rearX,rear(0,streetLevel),'临街圆端长池')
 const collar=new T.TorusGeometry(.086,.012,6,24)
 for(const p of springCenters)put(collar,m.gilt,0xa0845d,p.x,frontLevel+.003,p.y-axis,1,1,1,rightAngle)
 for(const p of streetCenters)put(collar,m.gilt,0x816848,p.x,streetLevel+.002,p.y-axis,.81,.81,.81,rightAngle)
 for(const s of [-1,1]){
    put(loft([[-.02,.13],[.332,.13],[.362,.119],[.373,.104]].map(([h,w])=>rounded(w,.414,.044,h)),true),m.bronze,0x946e50,frontX,0,s*5.24)
    put(loft([[-.02,.13],[.332,.13],[.362,.119],[.373,.104]].map(([h,d])=>rounded(.414,d,.044,h)),true),m.bronze,0x946e50,frontX+s*1.99)
 }
 const screenX=160.463
 put(loft([[.59,-.05],[.59,.73],[.56,.749],[.627,.767],[.627,.848],[.603,.881],[.543,.893]]
    .map(([w,h])=>rounded(w,14.94+w,.246,h)),true),porcelain,stone,screenX)
 box(m.bronze,edge,screenX-.292,.748,0,.021,.016,15.085)
 for(let i=-3;i<=3;i++)box(m.bronze,0x726454,screenX,.893,i*2.14,.524,.002,.007)
 put(new T.CylinderGeometry(.086,.086,.035,8),m.gilt,0x917451,screenX+.308,.458,0,1,1,1,0,0,rightAngle)
 // Banks are separate from both footprints. Leave open ground at the ends
 // of the screen, with evergreen mounds tapering into the side paths.
 const hedge=root.userData.hedge=[]
 function orb(mat,color,x,y,z,w,h,d){
    y-=.085
    ball(mat,color,x,y,z,w,h,d)
    hedge.push({x,y:y+floor,z:z+axis,w,h,d,color})
 }
 const leaf=finish('前庭常绿地被',0,.94,`
    vec2 uv=vec2(P.x+P.y*.46,P.z+.94*P.y);
    diffuseColor.rgb*=.43+.81*bands(uv*9.)+.42*bands(uv*53.);
 `,`outgoingLight*=.51+.55*smoothstep(.03,.4,P.y);`)
 for(const s of [-1,1]){
    for(let i=0;i<43;i++){
       const z=s*(5.95+i*.277)
       const x=158.19+.19*Math.cos(i*.42)+.58*(i%3)
       const green=[0x5e713c,0x758a49,0x44512b,0x644632][Math.floor(i/6)%4]
       orb(leaf,green,x,.036,z,.54+.12*Math.cos(i),.31+.14*Math.sin(1.7*i),.71)
    }
    for(let i=0;i<12;i++){
       const x=160.08+.27*Math.sin(i*1.3)
       orb(leaf,i%3?0x495f32:0x7b8747,x,.042,s*(8.32+i*.62),.56,.44+.17*Math.sin(i),.79)
    }
    for(const [x,z,r] of [[158.94,6.63,.61],[159.68,7.31,.42],[158.89,11.3,.83],[159.57,13.37,.98],
       [160.74,14.0,.72],[163.1,14.82,.78],[165.6,13.78,.84],[166.56,12.53,.6]]){
        orb(leaf,0x4b6330,x,r*.45,s*z,r,.93*r,r)
    }
 }
 for(let j=0;j<3;j++)for(let i=0;i<46;i++){
    const x=166.15+j*1.07+.35*Math.sin(i*.49+j)
    const z=-15+i*.682+.25*j
    if(j===2&&Math.cos(i*.42+.66)<-.25)continue
    const green=[0x556d33,0x6b8040,0x394d2d,0x799349,0x475b2b][Math.floor((i+j*12)/6)%5]
    orb(leaf,green,x,.006,z,.64+.11*Math.cos(i),.21+.207*Math.sin(i*.48+j)**2,.84)
 }
 // Stagger low clipped islands along the promenade, with lawn gaps
 // between them instead of a continuous solid strip.
 for(const z of [-12.6,-6.2,.9,7.5,13.17]){
    for(let i=-6;i<=6;i++){
       const t=i*.39
       const x=169.01+.53*Math.cos(.96*t+z)
       const g=i%3===0?0x85954b:0x687b31
       orb(leaf,g,x,-.011,z+t,.63+.24*Math.cos(t),.23+.067*Math.cos(t),.65)
    }
    orb(leaf,0x546b34,168.76,.17,z+.14,.56,.59,.57)
 }
 flush()
}

// The opaque, aerated heart of each spring is a deforming mesh. Small droplets
// follow independent ballistic arcs around it. Both passes share the water clock.
export function gateFountain(root,stage,water){
 const origin=new T.Vector3(rearX,floor+streetLevel,Z)
 const params=[],positions=[],pts=[],jets=[],index=[]
 let seed=442
 const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
 // Both pools share one indexed draw and a single particle buffer. The
 // street row has shorter, narrower jets and smaller ballistic envelopes.
 for(const [i,{x,y:z}] of [...springCenters,...streetCenters].entries()){
   const low=i>=springCenters.length,N=low?14:22,K=low?10:16
   const base=floor+(low?streetLevel:frontLevel)
   const h=(low?.182:i===2?.332:.227)+.042*rand()
   for(let k=0;k<=K;k++)for(let j=0;j<N;j++){
      const v=k/K,a=2*Math.PI*j/N,n=pts.length/3
      const r=(low?.059:.075)*(.90+.72*Math.exp(-30*v)+.20*Math.sin(v*10.)+.42*rand())*Math.min(1,5*(1-v))
      pts.push(x+r*Math.cos(a),base+h*v-.008,z+r*Math.sin(a))
      jets.push(v,a,i,rand())
      if(k){
        const b=j===N-1?n-N+1:n+1
        index.push(n-N,n,b,b,b-N,n-N)
      }
   }
   for(let j=0;j<(low?102:210);j++){
      const close=j<(low?63:130)
      positions.push(x,base+.002,z)
      params.push(rand()*Math.PI*2,(low?.82:1)*(close?.045+.135*rand():.1+.32*rand()),h*(close?.75+.34*rand():.10+.66*rand()),rand())
   }
 }
 function geometry(pos,data){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('jet',new T.Float32BufferAttribute(data,4))
   g.boundingSphere=new T.Sphere(origin,streetCenters.at(-1).y-Z+.58)
   return g
 }
 const g=geometry(pts,jets);g.setIndex(index)
 const uniforms={ft:water.time,springNight:water.night,px:{value:700}}
 const head=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
   vertexShader:`uniform float ft; attribute vec4 jet; varying float frost;
   void main(){
      float v=jet.x,a=jet.y,t=ft*5.+jet.z*1.8;
      float f=sin(v*23.-t*2.3+jet.w*6.+a);
      vec3 p=position;
      p.y+=v*(.023*sin(t)+.017*f+.015*cos(t*1.81));
      p.xz+=.016*vec2(sin(t+v*7.),cos(t*1.87+v*8.))*v+.014*f*vec2(cos(a),sin(a));
      frost=.72+.18*f+.15*sin(a*3.+v*13.-t*3.)+.15*v;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
   fragmentShader:`uniform float springNight; varying float frost;
   void main(){
     gl_FragColor=vec4(mix(vec3(.75,.94,1.08),vec3(1.,.66,.34),springNight)*frost,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`})
 const foam=new T.Mesh(g,head)
 foam.name='观玺｜花盘与长池涌泉';root.add(foam)
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
   vertexShader:`uniform float ft,px;attribute vec4 jet;varying float opacity;
   void main(){float t=fract(ft/(sqrt(8.*jet.z/9.81))+jet.w);
   float r=.031+jet.y*t;vec3 p=position+vec3(r*cos(jet.x),4.*jet.z*t*(1.-t),r*sin(jet.x));
   vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
   gl_PointSize=clamp(px*(.009+.018*jet.w)/max(.1,-v.z),1.,9.);opacity=(.46+.52*jet.w)*smoothstep(0.,.10,t)*(1.-smoothstep(.91,1.,t));}`,
   fragmentShader:`uniform float springNight;varying float opacity;void main(){vec2 q=(gl_PointCoord-.5)*2.;float r=dot(q,q);if(r>1.)discard;
    gl_FragColor=vec4(mix(mix(vec3(.55,.78,.84),vec3(1.,1.,.98),1.-r),vec3(1.,.83,.57),springNight),opacity*(1.-smoothstep(.5,1.,r)));}`})
 const drops=new T.Points(geometry(positions,params),material)
 drops.name='观玺｜飞溅水珠';drops.renderOrder=4;root.add(drops)
 stage.dataset.fountainOutlets=String(springCenters.length+streetCenters.length)
 stage.dataset.fountainDrops=String(positions.length/3)
 return (camera,inspection)=>{
   const d=origin.distanceToSquared(camera.position)
   foam.visible=!inspection&&d<90**2;drops.visible=!inspection&&d<38**2
   if(!foam.visible)return
   uniforms.px.value=stage.clientHeight*camera.projectionMatrix.elements[5]*.5*devicePixelRatio
   stage.dataset.fountainPhase=water.time.value.toFixed(3)
 }
}
