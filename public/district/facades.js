// Procedural finishes on the exact same solids that drive picking and sunlight.
// Horizontal coordinates are in metres, vertical in storeys. Fine divisions
// disappear before a window becomes smaller than a pixel.
import * as T from 'three'

const styles={
 west:{bay:4.15,cap:0xe1d9c7,metal:0xb99365,reveal:0x414449,roof:0xa69e90},
 moon:{bay:3.55,cap:0xb7b5ad,metal:0x777b7e,reveal:0x333840,roof:0x74787b},
 huahong:{bay:3.35,cap:0xe6dec9,metal:0x8e5140,reveal:0x57423c,roof:0x474d59}
}
const varyings=`
varying vec4 front;
varying vec3 sheet;
varying vec3 facadeWorld;
varying vec2 facadeXZ;
`
const tools=`
float inset(float a, float halfWidth, float aa){
  return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(a));
}
float noiseCell(vec2 a){
  vec3 h=fract(a.xyx*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}
`
const finish=`
// Sheet: roof normal, principal elevation, seed (negative for the south face).
float span=front.z;
float units=front.w;
float axis=front.x;
float cellX=axis*units/span;
float storey=front.y;
vec2 cell=vec2(cellX,storey);
vec2 aa=min(vec2(.44),max(fwidth(cell)*.66,vec2(.0007)));
float freq=max(aa.x,aa.y);
float clearView=1.-smoothstep(.09,.34,freq);
float fine=1.-smoothstep(.024,.11,freq);
float edge=min(axis,span-axis);
float sx=fract(cellX)-.5;
float sy=fract(storey);
float col=floor(cellX);
float seed=noiseCell(floor(cell)+sheet.z);
float mainFace=sheet.y;
float groundFloor=1.-step(1.,storey);
float plinth=1.-smoothstep(.13,.18,storey);
float seam=inset(abs(sx)-.5,.007,aa.x)*fine;
float gap=inset(min(sy,1.-sy),.009,aa.y)*fine;
float bay=mod(col,4.);
float solid=1.-mainFace;
float core=step(3.,bay)*step(4.,units);
vec3 shell=diffuseColor.rgb;
vec3 trim=vec3(.045,.052,.057);
float wx,wy,cy;
float middle=abs(axis-span*.5);
float entry=groundFloor*mainFace*inset(middle,1.63,aa.x*3.5);
#ifdef GX_WEST
  // Champagne vertical returns between broad living-room windows.
  vec3 cream=vec3(.69,.64,.544);
  vec3 champagne=vec3(.46,.328,.183);
  shell=mix(cream,champagne,.79*inset(sx,.5,aa.x)*core*mainFace);
  shell=mix(shell,vec3(.25,.216,.171),groundFloor*.85);
  shell=mix(shell,champagne,inset(abs(sx)-.473,.022,aa.x)*mainFace);
  float flank=step(.72,abs(col-(units-1.)*.5));
  wx=mix(.46-.105*core,.143*(1.-flank),solid);
  wy=mix(.392,.336,solid);
  cy=.517;
  float bevel=inset(sy-.076,.024,aa.y);
  shell=mix(shell,champagne,bevel*.95);
  shell=mix(shell,cream,inset(min(sy,1.-sy),.066,aa.y));
  // Grooved panels on solid gables.
  shell*=1.-solid*(.17*inset(edge-1.08,.043,aa.x*4.)+.085*seam);
  trim=vec3(.051,.052,.052);
  // Alternating south-facing suites: panoramic end window, projecting
  // loggia, paired recessed service bays. Match the balcony centres below.
  float suites=max(2.,2.*floor(span/19.8+.5));
  float u=abs(fract(axis/span*suites*.5)*2.-1.);
  if(mainFace>.5&&sheet.z<0.&&span>11.){
    float railZone=1.-step(.22,u);
    seed=noiseCell(vec2(floor(axis/span*suites*2.)+sheet.z,floor(storey)));
    float opening=step(.084,u);
    float returnPier=1.-smoothstep(.018,.027,abs(u-.782));
    shell=mix(vec3(.11,.12,.13),cream,returnPier);
    shell=mix(shell,cream,inset(min(sy,1.-sy),.097,aa.y));
    shell*=1.-.43*railZone*opening;
    sx=fract(axis/span*suites*2.)-.5;
    wx=.488*opening;
    wy=mix(.397,.36,railZone);
    seam=inset(abs(sx)-.5,.007,aa.x)*fine;
    cy=.52;
  }
#elif defined(GX_MOON)
  // Charcoal precast piers, paler banding and inset stair slots.
  float slot=step(2.,bay)*(1.-step(3.,bay))*mainFace;
  shell=mix(vec3(.087,.096,.113),vec3(.029,.034,.042),slot);
  shell=mix(shell,vec3(.16,.164,.166),solid);
  float flank=step(.51,abs(col-(units-1.)*.5));
  wx=mix(.367-.178*slot,.192*(1.-flank),solid);
  float hatch=inset(sx+.332,.087,aa.x)*slot*fine;
  shell=mix(shell,vec3(.045,.049,.054)*(.82+.37*cos(135.*sy)),hatch);
  wy=.326-.056*solid;
  cy=.542;
  shell=mix(shell,vec3(.39,.395,.388),inset(sy-.075,.068,aa.y)*mainFace*(1.-slot));
  shell=mix(shell,vec3(.48,.477,.44),inset(edge,.4,aa.x*3.5));
  shell*=1.-.26*groundFloor;
  trim=vec3(.024,.028,.036);
#else
  // Low-rise slabs, warm masonry base, inset loggias and painted frames.
  float attic=step(5.,storey);
  vec3 plaster=vec3(.81,.766,.64);
  vec3 brick=vec3(.36,.127,.078);
  vec2 courses=vec2(axis*3.9,storey*32.);
  courses.x+=.5*mod(floor(courses.y),2.);
  float mortar=1.-smoothstep(.015,.083,min(fract(courses.x),fract(courses.y)));
  brick*=1.+fine*(.26*(noiseCell(floor(courses))-.5)+.16*mortar);
  shell=mix(brick,plaster,max(attic,mainFace*(1.-core)*.88));
  wx=mix(.384-.235*core,.12*attic*step(.5,col)*(1.-step(units-1.,col)),solid);
  wy=.344-.066*core-.092*solid;
  cy=.518;
  shell=mix(shell,vec3(.08,.064,.063),inset(sy-.09,.05,aa.y)*mainFace*(1.-core));
  seam*=mainFace;
  gap*=mainFace;
  trim=vec3(.074,.077,.073);
#endif
float openBay=step(.01,wx);
float gy=sy-cy;
float cavity=inset(sx,wx+.028,aa.x)*inset(gy,wy+.038,aa.y)*openBay;
float glazing=inset(sx,wx,aa.x)*inset(gy,wy,aa.y)*openBay;
shell*=1.-seam*.21-gap*.28;
shell*=.76+.24*smoothstep(.0,.19,1.-sy);
shell=mix(shell,trim*.53,cavity);
float frameX=inset(abs(sx)-wx*.525,.009,aa.x);
float frameY=inset(gy+wy*.43,.012,aa.y);
float rail=inset(gy-wy*.65,.007,aa.y);
float bars=max(frameX,max(frameY,rail*fine));
shell=mix(shell,trim,glazing);
float door=inset(middle,.932,aa.x*3.5)*inset(sy-.433,.382,aa.y);
shell=mix(shell,trim*.41,entry);
bars=mix(bars,max(inset(middle,.037,aa.x*3.5),inset(sy-.694,.016,aa.y)),entry);
float glass=mix(glazing,door,entry)*(1.-bars);
vec3 eyeDir=normalize(cameraPosition-facadeWorld);
float sky=smoothstep(-.05,.49,-eyeDir.y);
float softSky=smoothstep(-.46,.18,-eyeDir.y);
vec3 tint=mix(vec3(.031,.052,.059),vec3(.158,.249,.329),sky);
tint+=vec3(.043,.063,.082)*softSky;
#ifdef GX_MOON
  tint*=vec3(.76,.73,.77);
#elif defined(GX_HUAHONG)
  tint*=vec3(.89,.82,.75);
#endif
// Curtains and sloped reflections vary by apartment, not by fragment.
// Low-frequency reflections of an opposing row in the glass. Project
// through the pane rather than stamping the same pattern on every window.
vec3 reflected=reflect(-eyeDir,vec3(facadeXZ.x,0.,facadeXZ.y));
float range=42./max(.34,abs(dot(reflected.xz,facadeXZ)));
vec3 opposite=facadeWorld+range*reflected;
float q=dot(opposite.xz,vec2(facadeXZ.y,-facadeXZ.x));
float roofline=16.+28.*noiseCell(vec2(floor(q/47.),29.));
float skyline=(1.-smoothstep(roofline-.65,roofline+.65,opposite.y))*step(.24,fract(q/47.));
float reflection=.50+.35*smoothstep(.06,.28,abs(fract(opposite.y/3.)-.5));
tint*=1.-skyline*(1.-reflection)*.51*clearView;
tint+=vec3(.042,.065,.081)*(1.-smoothstep(.17,.72,abs(dot(facadeXZ,eyeDir.xz))));
float shade=step(.80,seed)*smoothstep(.04,.06,sx+.42-(seed-.80)*2.4);
float pleat=.5+.5*cos(128.*sx);
tint=mix(tint*(.57+seed*.62),vec3(.33,.31,.26)*(.87+.13*pleat*fine),shade*.75);
tint*=.71+.29*smoothstep(0.,.115,wy-gy);
tint*=1.-.38*inset(gy+wy*.74,wy*.24,aa.y);
tint*=1.-.5*entry;
vec3 finishColor=mix(shell,tint,glass);
finishColor=mix(finishColor,trim*.66,plinth*(1.-entry));
vec3 avgWall=mix(diffuseColor.rgb,vec3(.083,.125,.161),mainFace*.50+.075);
#ifdef GX_WEST
  avgWall*=.89;
#endif
if(abs(sheet.x)>.5){
  diffuseColor.rgb=diffuseColor.rgb*.65+vec3(.052);
}else{
  diffuseColor.rgb=mix(avgWall,finishColor,clearView);
}
`

export function residenceMaterial(key){
 const style=styles[key]
 if(!style)return null
 const m=new T.MeshLambertMaterial()
 m.customProgramCacheKey=()=> 'district-'+key
 m.onBeforeCompile=s=>{
   s.vertexShader=varyings+'attribute float levels;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float w=length(instanceMatrix[0].xyz), d=length(instanceMatrix[2].xyz);
     bool side=abs(normal.x)>.5;
     float span=side?d:w;
     float primary=${key==='moon'?'((d>w)==side)':'!side'}?1.:0.;
     float count=max(1.,floor(span/${style.bay}+.5));
     front=vec4(uv.x*span,uv.y*levels,span,count);
     sheet=vec3(normal.y,primary,(normal.z>0.?-1.:1.)*(abs(instanceMatrix[3].x+instanceMatrix[3].z*.37)+1.));
     facadeXZ=normalize(mat3(instanceMatrix)*normal).xz;
     facadeWorld=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
   `)
   s.fragmentShader='#define GX_'+key.toUpperCase()+'\n'+varyings+tools+s.fragmentShader
     .replace('#include <color_fragment>','#include <color_fragment>\n'+finish)
 }
 return m
}

// An open ribbon rather than a stack of opaque slabs. Only the perimeter
// and the narrow soffit are drawn. A single prototype covers the whole site.
function ribbon(){
 const arc=(path,rx,rz)=>{
   const a=.5-rx,b=.5-rz
   path.moveTo(-a,-.5)
   path.lineTo(a,-.5);path.quadraticCurveTo(.5,-.5,.5,-b)
   path.lineTo(.5,b);path.quadraticCurveTo(.5,.5,a,.5)
   path.lineTo(-a,.5);path.quadraticCurveTo(-.5,.5,-.5,b)
   path.lineTo(-.5,-b);path.quadraticCurveTo(-.5,-.5,-a,-.5)
 }
 const shape=new T.Shape()
 arc(shape,.032,.092)
 const hole=new T.Path()
 hole.moveTo(-.435,-.399);hole.lineTo(-.435,.399)
 hole.lineTo(.435,.399);hole.lineTo(.435,-.399);hole.closePath()
 shape.holes.push(hole)
 return new T.ExtrudeGeometry(shape,{bevelEnabled:false,curveSegments:4,depth:1})
   .rotateX(-Math.PI/2).center()
}

// Rolled edge and smoked balustrade of the projecting south loggias.
// A continuous U-section has no internal faces or transparent sorting.
function loggia(){
 const xyz=[],colors=[],idx=[]
 const path=[[-.5,-.5],[-.5,.16],[-.488,.34],[-.46,.46],[-.42,.5],
             [.42,.5],[.46,.46],[.488,.34],[.5,.16],[.5,-.5]]
 const n=path.length
 const layers=[[-.21,1,0x95734b],[-.155,1.022,0xc9ac7e],[.086,1.022,0xf3e8ce],
               [.155,1,0xdfcba7],[.174,.988,0x353536],[.25,.988,0x536577],
               [.79,.988,0x91a6b6],[.815,1.002,0x363b42],[.918,1.002,0x292728],
               [.941,.995,0x726450],
               [.943,.947,0x574c3e],[.87,.933,0x30302c],[.15,.933,0x303b42]]
 const color=new T.Color()
 for(const [y,k,tone] of layers){
   const start=xyz.length/3
   color.setHex(tone)
   for(const [i,[x,z]] of path.entries()){
     xyz.push(x*k,y,z*k);colors.push(color.r,color.g,color.b)
     const j=start+i
     if(start&&i)idx.push(j-n-1,j-n,j,j-n-1,j,j-1)
   }
 }
 // The last two layers return down inside the rail to an open balcony floor.
 const end=xyz.length/3-n
 for(let i=1;i<n-1;i++)idx.push(0,i+1,i,end,end+i,end+i+1)
 const g=new T.BufferGeometry()
 g.setIndex(idx)
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 return g
}

// Keep each residential layer to at most three extra draws. Parent visibility
// controls the finish. Only the parent box enters ray tests and shadow maps.
export function addRelief(parent,key,rows){
 const palette=styles[key]
 if(!palette)return
 const boxes=[],rings=[],balconies=[]
 const {cap,metal,reveal,roof}=palette
 const west=key==='west',moon=key==='moon'
 for(const b of rows){
   // Pair the narrow north setback with its south section up to the
   // penultimate floor. No fins down a shared wall or duplicate entrance.
   if(west&&b.d<=3)continue
   const extra=west&&rows.find(t=>t.id===b.id&&t.d===3&&t.w===b.w&&Math.abs((b.x-t.x)*b.c-(b.z-t.z)*b.s)<.1)
   const turned=moon&&b.d>b.w
   const yaw=b.yaw+(turned?Math.PI/2:0),c=Math.cos(yaw),s=Math.sin(yaw)
   const w=turned?b.d:b.w,d=turned?b.w:b.d
   const height=b.top-b.base,pitch=height/b.f,units=Math.max(1,Math.round(w/palette.bay))
   const north=extra?3:0
   function piece(x,y,z,width,h,depth,color,group=boxes){
     const m=new T.Matrix4().makeRotationY(yaw)
     m.scale(new T.Vector3(width,h,depth)).setPosition(b.x+c*x+s*z,b.base+y,b.z+c*z-s*x)
     group.push([m,color,b])
   }
   // Entrance portico, fluted vertical dividers and projecting window lips.
   for(const sign of [-1,1]){
     const face=sign*(d/2+(sign<0?north:0))
     const H=sign<0&&extra?height-3:height
     const floors=b.f-(sign<0&&extra?1:0)
     const edge=(x,y,width,h,depth,color)=>piece(x,y,face+sign*(depth/2-.032),width,h,depth,color)
     const pier=west?.31:moon?.38:.28
     for(const i of [-1,1]){
       edge(i*(w/2-pier*.52),H/2,pier,H,west?.19:.26,cap)
       if(west)edge(i*(w/2-.45),H/2,.068,H,.23,metal)
     }
     for(let j=1;j<units;j++){
       if(west&&sign>0&&w>11&&b.f>1)continue
       const x=(j/units-.5)*w
       const primary=west?j%4===0:moon?j%4===2:j%4===3
       if(Math.abs(x)<1.95&&H<3.6)continue
       const low=Math.abs(x)<1.95?pitch:0
       edge(x,(H+low)/2,primary?.34:west?.115:.18,H-low,primary?.29:.186,primary?reveal:west?metal:moon?metal:cap)
       if(primary){
         for(const side of [-1,1])edge(x+side*.222,(H+low)/2,.1,H-low,.32,west?metal:cap)
       }
     }
     if(west&&sign>0&&w>11&&b.f>1){
       const pairs=Math.max(1,Math.round(w/19.8)),span=w/pairs
       for(let p=0;p<pairs;p++){
         const center=(p+.5)*span-w/2
         edge(center,H/2,span*.072,H,.24,0x616469)
         for(const side of [-1,1]){
           edge(center+side*span*.039,H/2,.065,H,.28,metal)
           for(let k=1;k<b.f;k++){
             piece(center+side*span*.24,k*pitch,face+.55,span*.256,1.27,1.16,0xffffff,balconies)
           }
           piece(center+side*span*.24,H-.15,face+.54,span*.27,.35,1.24,0xffffff,balconies)
         }
         const border=center-span/2+.16
         edge(border,H/2,.32,H,.28,cap)
         edge(border+.21,H/2,.086,H,.31,metal)
       }
     }
     if(!west){
       for(let floor=1;floor<floors;floor++){
         const y=floor*pitch
         if(moon){
           const unit=w/units
           for(let start=0;start<units;){
             const end=Math.min(units,start===0?2:start+3)
             edge((start+end)*unit/2-w/2,y,(end-start)*unit-.11,.20,.225,0xa1a3a3)
             start=end+1
           }
         }else edge(0,y,w-.62,.122,.18,cap)
       }
       edge(0,H-.19,w,.38,.34,cap)
       if(moon)edge(0,H-.48,w,.19,.26,reveal)
     }
     const canopy=Math.min(pitch-.19,3.85)
     edge(0,canopy,4.95,.22,1.97,west?metal:reveal)
     edge(0,canopy+.14,5.05,.085,2.02,cap)
     for(const side of [-1,1]){
       edge(side*1.69,canopy/2,.28,canopy,.34,west?metal:cap)
       edge(side*1.26,canopy*.53,.075,canopy*.54,.093,0xffe3b1)
     }
   }
   if(west){
     for(let floor=1;floor<=b.f;floor++){
       const top=floor===b.f,step=top?0:north
       const y=floor*pitch
       piece(0,y-(top?.21:.025),-step/2,w+(top?1.42:.58),top?.42:.245,d+step+(top?1.62:.88),cap,rings)
       piece(0,y-(top?.47:.18),-step/2,w+(top?1.23:.52),top?.1:.071,d+step+(top?1.43:.82),metal,rings)
     }
     if(b.f>1&&w>11){
       // Bronze screen with separate fins below the rounded roof cap.
       const width=w*.77,H=b.f>=11?1.96:1.44
       const z=d/2-.56
       piece(0,height+H*.5,z-1.72,width,H,3.38,0x76614b)
       const count=Math.max(8,Math.round(width/.73))
       for(let j=0;j<count;j++){
         piece(width*((j+.5)/count-.5),height+H*.5,z,.102,H,.45,metal)
       }
       piece(0,height+H,z-1.74,width+.51,.245,4.4,metal,rings)
       piece(0,height+H+.15,z-1.74,width+.57,.088,4.5,cap,rings)
     }
   }
   if(b.rise){
     // Narrow ridge, bargeboards, stairwell stacks and projecting tiled eaves.
     piece(0,height+b.rise,0,w+.93,.17,.29,roof)
     for(const side of [-1,1]){
       piece(0,height-.12,side*(d/2+.18),w+.93,.21,.62,cap)
       for(const end of [-1,1])for(const [y,thick,width,tone] of [[-.145,.24,.47,cap],[.015,.124,.56,roof]]){
          const tilt=side*Math.atan(2*b.rise/d)
          const mat=new T.Matrix4().makeRotationY(yaw).multiply(new T.Matrix4().makeRotationX(tilt))
          mat.scale(new T.Vector3(width,thick,Math.hypot(b.rise,d/2)+.64))
             .setPosition(b.x+end*(w/2+.18),b.top+b.rise/2+y-.1,b.z+side*(d/4+.21))
          boxes.push([mat,tone,b])
       }
       piece(0,height-.107,side*(d/2+.14),w+.94,.115,.81,roof)
     }
     const count=Math.round(w/14)
     for(let i=0;i<count;i++){
        const x=w*((i+.5)/count-.5)
        piece(x,height+2.61,-2.3,.82,1.85,.94,metal)
        piece(x,height+3.58,-2.3,1.07,.11,1.1,cap)
        piece(x,height+3.68,-2.3,1.12,.1,1.15,roof)
     }
     continue
   }
   // Roof inset, parapet, small screened lift overruns. Keep well inside
   // the plan outline, including the narrower sections of stepped roofs.
   piece(0,height+.029,0,w-.75,.058,d-.75,roof)
   for(const side of [-1,1]){
     piece(0,height+.106,side*(d/2-.23),w-.25,.21,.22,cap)
     piece(side*(w/2-.23),height+.108,0,.22,.216,d-.7,cap)
   }
   if(b.f<=1)continue
   const cores=Math.max(1,Math.round(w/23))
   for(let j=0;j<cores;j++){
     const x=w*((j+.5)/cores-.5),z=-d*.12,width=Math.min(w*.51,6.6)
     const h=west?1.35:moon?1.72:.82
     piece(x,height+h*.5,z,width,h,3.8,moon?metal:cap)
     piece(x,height+h*.88,z,width+.05,.29,3.84,reveal)
     piece(x,height+h+.08,z,width+.41,.16,4.11,cap)
     piece(x,height+.34,z+3,width*.83,.68,1.4,reveal)
     piece(x,height+.69,z+3,width*.88,.09,1.5,roof)
   }
 }
 function batch(parts,geometry,label){
   const mesh=new T.InstancedMesh(geometry,new T.MeshLambertMaterial({vertexColors:!!geometry.attributes.color}),parts.length)
   mesh.name=parent.name+' · '+label
   mesh.receiveShadow=true
   parts.forEach(([m,color],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(color))})
   parent.add(mesh)
   mesh.computeBoundingSphere()
   // Instance ranges are contiguous per slab. Keep the distant silhouettes
   // but skip projecting rails when they become a sub-pixel trim line.
   if(parts===boxes)return
   trimDistance(mesh,parts,parts===balconies?184:238)
 }
 batch(boxes,new T.BoxGeometry(),'窗间柱、雨棚及屋面')
 if(rings.length)batch(rings,ribbon(),'弧形层檐')
 if(balconies.length)batch(balconies,loggia(),'圆角阳台')
}

// Trim is batched by building. Update the active ranges only when crossing
// a distance threshold, including a short hysteresis band for walking.
export function trimDistance(mesh,parts,cutoff){
 const matrices=mesh.instanceMatrix.array.slice(),colors=mesh.instanceColor.array.slice()
 const ranges=[]
 for(const [i,[,,b]] of parts.entries()){
   if(ranges.at(-1)?.b!==b)ranges.push({b,first:i,on:true})
   ranges.at(-1).end=i+1
 }
 mesh.userData.lod=eye=>{
   let changed=false
   for(const range of ranges){
     const b=range.b,dy=Math.max(eye.y-b.top,0)
     const on=(eye.x-b.x)**2+(eye.z-b.z)**2+dy*dy<(cutoff+(range.on?10:0))**2
     if(on!==range.on){range.on=on;changed=true}
   }
   if(!changed)return
   let n=0
   for(const {first,end,on} of ranges)if(on){
      mesh.instanceMatrix.array.set(matrices.subarray(first*16,end*16),n*16)
      mesh.instanceColor.array.set(colors.subarray(first*3,end*3),n*3)
      n+=end-first
   }
   mesh.visible=n>0;mesh.count=n
   if(n)mesh.instanceColor.needsUpdate=mesh.instanceMatrix.needsUpdate=true
 }
}
