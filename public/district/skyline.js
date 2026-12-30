import * as T from 'three'
import {ground} from './grade.mjs'
import {SITE} from '../tour/solar.js?v=32'

// Short tangent-plane approximation. Rotate once by the same plan angle
// used to project the solar vector. The estate origin is itself approximate.
function locate(name,lat,lon,top){
 const rad=Math.PI/180,a=SITE.trueNorthOnPlan*rad
 const e=(lon-SITE.longitude)*111320*Math.cos((lat+SITE.latitude)*.5*rad)
 const s=(SITE.latitude-lat)*111050
 return {name,x:e*Math.cos(a)-s*Math.sin(a),z:e*Math.sin(a)+s*Math.cos(a),top,km:Math.hypot(e,s)/1000}
}
export const landmarks=[
 locate('奥林匹克塔',40.00651,116.38784,264.8),
 locate('盘古大观',39.98861,116.38056,191.65)
]

// Bisect the bearings from a point above the southern edge of the estate
// so the whole pair fits at the same magnification on a narrow viewport.
export function outlook(x=-60,y=42,z=100){
 const a=landmarks.reduce((sum,p)=>sum+Math.atan2(p.x-x,p.z-z),0)/2
 return [[x,y,z],[x+320*Math.sin(a),y+1.6,z+320*Math.cos(a)]]
}

// Fit the pair more tightly, leaving room for both captions on small screens.
export function outlookFov(width,aspect){
 const margin=Math.min(.52,174/width)
 return Math.max(6.45,T.MathUtils.radToDeg(2*Math.atan(Math.max(.091,.078/(1-margin))/aspect)))
}

// One unbroken lawn from the edge of the park to behind both landmarks.
// Follow the existing grade at the joint and level out before the towers.
// This is only a visual background. It never participates in navigation,
// shadow maps or picking, and stays green when both landmarks are hidden.
export const lawnStart=1024
export function distantLawn(lawn){
 // Continue beyond the east and west edges too. At a grazing angle along
 // Zhongdong Rd, a south-only strip would otherwise end in mid-air.
 const pos=[],idx=[],sections=[-13000,-1760,-155,-32.22,152,1760,13000]
 for(const z of [-13000,-1500,lawnStart,2800,13000]){
   for(const x of sections){
     const k=pos.length/3,n=sections.length
     pos.push(x,z>=-1500&&z<=lawnStart?ground(x,z):0,z)
     if(k<n||k%n===0)continue
     if(z===lawnStart&&Math.abs(x)<=1760&&x>-1760)continue
     idx.push(k-n-1,k-1,k,k-n-1,k,k-n)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setIndex(idx);g.computeVertexNormals()
 const m=new T.MeshLambertMaterial({color:lawn,depthTest:false,depthWrite:false})
 m.onBeforeCompile=s=>{
   const decl='varying vec2 land;\n'
   s.vertexShader=decl+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nland=position.xz;')
   s.fragmentShader=decl+s.fragmentShader.replace('#include <fog_fragment>',`
     #ifdef USE_FOG
       // Match the neighbouring Lambert ground exactly at all four joins.
       // The long south view uses less distance fog only past the park.
       float haze=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
       float toSouth=smoothstep(1024.,3450.,land.y)*smoothstep(.20,.78,land.y/max(1.,length(land)));
       float distant=.18+.12*smoothstep(1800.,8000.,land.y);
       haze=mix(haze,distant,toSouth);
       haze=mix(haze,1.,smoothstep(8200.,11200.,vFogDepth));
       gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,haze);
     #endif
   `)
 }
 const mesh=new T.Mesh(g,m)
 mesh.name='东小口公园以南 · 远景绿地'
 // Draw before the banks and river where the park curves past lawnStart.
 mesh.renderOrder=-501
 return mesh
}

// Preserve true range and normal depth testing. Both buildings are solid
// all the way to grade, including in apartment windows and reflections.
export function skyline(){
 const group=new T.Group()
 group.name='南向天际线'
 const material=new T.MeshLambertMaterial({vertexColors:true})
 material.onBeforeCompile=s=>{
   // At a window the near plane is just 12 cm away. At 7.6 km the
   // default depth precision then loses whole facade bays. Use only the
   // otherwise empty range beyond 2.4 km for local facade depth. Neither
   // XY projection nor the distance used by haze or parallax changes.
   s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     if(projectionMatrix[2].w < 0.0 && -mvPosition.z > 3500.0){
       float nearZ = -projectionMatrix[2].z+projectionMatrix[3].z/2400.0;
       float localZ = -(modelViewMatrix*vec4(transformed-vec3(0.,132.,0.),0.)).z;
       float rangeZ = 78.0 + 134.0*abs(modelViewMatrix[1].z) + 395.0*abs(modelViewMatrix[2].z)*step(6900.,modelMatrix[3].z);
       float t = clamp(0.5+0.49*localZ/rangeZ,0.01,0.99);
       gl_Position.z = mix(nearZ,1.0,t)*gl_Position.w;
     }
   `)
   s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>',`
     #ifdef USE_FOG
       float mist = smoothstep(4200.,8700.,vFogDepth);
       gl_FragColor.rgb = mix(gl_FragColor.rgb,fogColor,.055+.075*mist);
     #endif
   `)
 }
 for(const [i,site] of landmarks.entries()){
   const vertices=[],colors=[],normals=[]
   function add(g,x,y,z,color){
     const {position:p,normal:n}=g.attributes,c=new T.Color(color)
     for(let j=0;j<(g.index?.count??p.count);j++){
       const k=g.index?g.index.getX(j):j
       vertices.push(x+p.getX(k),y+p.getY(k),z+p.getZ(k))
       normals.push(n.getX(k),n.getY(k),n.getZ(k))
       colors.push(c.r,c.g,c.b)
     }
     g.dispose()
   }
   const box=(x,y,z,w,h,d,col)=>add(new T.BoxGeometry(w,h,d),x,y,z,col)
   if(!i){
     // Five inclined, branching crowns seen against one another. The height
     // extrema are documented; the three intermediate levels, spans and
     // the shaft plan are visual estimates, not construction coordinates.
     const steel=0xaab1b7,shadow=0x515c67,glass=0x687681,rim=0xd7dbdc
     const shafts=[[0,9,246.8,20],[-10,-12,229,15],[9,-11,215,14],[22,9,200,13],[-19,10,186,13]]
     function beam(a,b,r,color){
       const dir=new T.Vector3(...b).sub(new T.Vector3(...a))
       const g=new T.CylinderGeometry(r,r,dir.length(),5,1,true)
       g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()))
       add(g,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,color)
     }
     for(const [x,z,h,r] of shafts){
       const stem=(lo,hi,b,t,col,cap=false)=>add(new T.CylinderGeometry(t,b,hi-lo,28,1,!cap),x,(lo+hi)/2,z,col)
       const core=x===0?6.15:4.63
       stem(0,h-24,core+.55,core,steel)
       stem(h-24,h-8,core,core+1.4,shadow)
       stem(h-9,h-6,r*.65,r*.92,shadow)
       stem(h-6,h-5.3,r*.96,r*.98,rim)
       stem(h-5.3,h-1.75,r*.946,r*.985,glass)
       stem(h-1.75,h-.9,r,r,steel)
       stem(h-.9,h,r*.94,r*.94,rim,true)
       for(let k=0;k<10;k++){
         const a=k*Math.PI/5
         const p=(y,radius,theta=a)=>[x+radius*Math.sin(theta),y,z+radius*Math.cos(theta)]
         beam(p(9,core+.51),p(h-24,core),.48,k%2?shadow:rim)
         const fork=p(h-17,core+1.7)
         beam(p(h-24,core),fork,.54,steel)
         for(const t of [-1,1]){
           beam(fork,p(h-5.9,r*.94,a+t*.315),.46,t<0?steel:rim)
           beam(p(h-5.5,r*.96,a+t*.16),p(h-1.67,r*.994,a+t*.16),.16,steel)
         }
       }
       if(x===0){
         stem(h,257.3,1.56,.97,steel)
         // Five 5 m rings, total installation height 18 m above the deck.
         for(let j=0;j<5;j++){
           add(new T.TorusGeometry(2.29,.21,7,28),5.45-j*2.725,j%2?259.76:262.3,z,
             [0x1664a0,0xe1ad2c,0x1f2e34,0x228053,0xd13239][j])
         }
       }
     }
     function link(i,j,y){
       const [x,z]=shafts[i],[u,v]=shafts[j]
       const angle=-Math.atan2(v-z,u-x),length=Math.hypot(u-x,v-z)
       for(const [dy,h,w,color] of [[0,2,2.7,glass],[-1.25,.57,3.15,steel],[1.23,.5,3.15,rim]])
         add(new T.BoxGeometry(length,h,w).rotateY(angle),(x+u)/2,y+dy,(z+v)/2,color)
     }
     for(const y of [52,101,150])for(let j=1;j<=4;j++)link(0,j,y)
     for(const [j,y] of [[4,179],[3,193],[2,197],[2,208],[1,213],[1,222]])link(0,j,y)
     box(0,3.5,0,73,7,45,glass)
     box(0,7.8,0,82,1.7,53,rim)
     for(let x=-34;x<=34;x+=4)box(x,4,-22.6,.7,8,.81,steel)
   }else{
     // Refit of the office tower: inset blue curtain wall, silver window
     // grid, deep square reveal at the crown, no projecting dragon head.
     const silver=0xc5d1d9,edge=0xe4e9eb,blue=0x497592,reveal=0x2d485f,h=site.top
     const w=53,d=51,low=17.8,step=(h-low)/40
     box(0,h/2,0,w,h,d,blue)
     for(const side of [-1,1]){
       for(const end of [false,true]){
         const span=end?w:d,front=(end?d:w)*.5
         const trim=(x,y,z,s,t,q,col)=>end?box(x,y,side*(front+z),s,t,q,col):box(side*(front+z),y,x,q,t,s,col)
         const grid=span/16
         for(let j=-8;j<=8;j++){
            const outer=Math.abs(j)>=5
            const x=j*grid
            if(outer)trim(x,(low+h)/2,.37,.87,h-low,.82,silver)
            else {
               trim(x,low+step*15,.12,.17,step*30,.26,0x82a5b9)
               for(const [a,b] of [[0,2],[28,34],[39,40]])
                 trim(x,low+(a+b)*.5*step,.34,.81,(b-a)*step,.78,silver)
            }
         }
         for(let j=0;j<=40;j++){
           const y=low+j*step
           if(j<=2||j>=28&&j<=34||j>=39)
              trim(0,j===40?h-.6:y,.51,span+1,1.18,.58,silver)
           else {
             for(const k of [-1,1])trim(k*grid*6.5,y,.48,grid*3,1.05,.58,silver)
             if(j<28)trim(0,y,.22,grid*10,.39,.34,0x96b3c5)
           }
         }
         trim(0,low+36.5*step,.29,grid*10,step*4.77,.54,reveal)
         for(let k=-9;k<=9;k++)trim(k*grid*.5,low+36.5*step,.61,.21,step*4.62,.29,0x7195a8)
         for(const k of [-1,1]){
           trim(k*5*grid,low+36.5*step,.64,1.07,5.35*step,1.31,edge)
           trim(0,low+(36.5+k*2.5)*step,.67,span+1.17,1.18,1.42,edge)
         }
         trim(0,low+33*step,.66,span+1.38,.8,.87,0x3e576a)
         for(let k=-4;k<=4;k++)trim(k*6,low/2,.54,1.14,low,1.28,silver)
       }
     }
     box(0,.8,0,66,1.6,60,0x858e94)
     box(0,low-.3,0,59,1.5,55,silver)
     // Attached gallery and the lower northern wings. Kept in the same
     // draw as the office tower. Their heights and lengths are schematic.
     box(0,9,-211,49,18,372,0x526978)
     box(0,17.8,-211,51,1.5,374,silver)
     for(let k=-6;k<=6;k++)box(k*3.87,9,-397.3,1.12,16,1.1,0xafb8b6)
     for(const [z,len,height] of [[-80,83,83],[-171,83,83],[-262,83,83],[-353,84,86]]){
       for(const s of [-1,1]){
         box(24.65*s,10,z,.63,15,len,0x334e5b)
         for(let k=-6;k<=6;k++)box(25*s,10,z+k*6.6,.76,16,1.27,silver)
       }
       box(0,height/2,z,38,height,len,0x8199a6)
       box(0,height+.8,z,44,2.25,len+6,0x505f69)
       box(0,height+2.2,z,39,1.1,len+1,0xbfcbd1)
       for(const side of [-1,1]){
         for(let k=0;k<16;k++)box(side*19.1,20+3.9*k,z,.53,.91,len,silver)
         for(let k=-10;k<=10;k++)box(side*19.16,(height+18)/2,z+k*3.92,.6,height-18,.73,silver)
       }
       for(let k=-4;k<=4;k++)box(k*4.26,(height+18)/2,z-len/2-.19,.7,height-18,.5,silver)
       for(let k=0;k<16;k++)box(0,20+3.9*k,z-len/2-.17,38,.94,.42,silver)
     }
   }
   const g=new T.BufferGeometry()
   for(const [key,array] of Object.entries({position:vertices,color:colors,normal:normals}))
     g.setAttribute(key,new T.Float32BufferAttribute(array,3))
   const mesh=new T.Mesh(g,material)
   mesh.name=site.name
   mesh.renderOrder=-50
   mesh.position.set(site.x,0,site.z)
   mesh.rotation.y=-SITE.trueNorthOnPlan*Math.PI/180
   group.add(mesh)
 }
 return group
}
