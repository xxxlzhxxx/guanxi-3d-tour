import * as T from 'three'
import {ground} from './grade.mjs'

const TAU=Math.PI*2
const V=(...xyz)=>new T.Vector3(...xyz)
const polar=(a,r,y)=>V(r*Math.cos(a),y,r*Math.sin(a))
function generator(seed){
  return ()=>((seed=seed*16807%2147483647)/2147483647)
}

// One leafy spray, shared by the whole avenue. Cutouts keep the gaps
// between the palmate leaves visible without blending/sorting every tree.
function spray(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const p=canvas.getContext('2d'),rand=generator(937)
  function twig(x,z,u,v,w){
    p.beginPath();p.moveTo(x,z);p.lineTo(u,v)
    p.lineWidth=w;p.strokeStyle='#998848';p.stroke()
  }
  function leaf(x,z,angle,r){
    p.save();p.translate(x,z);p.rotate(angle);p.scale(r,r)
    p.beginPath()
    const half=[[0,.14],[.35,.26],[.34,.15],[.77,.06],[.57,-.14],[.73,-.57],[.41,-.44],[.24,-.32],[.27,-.67],[.16,-.59],[0,-1.05]]
    for(const [u,v] of half)p.lineTo(u,v)
    for(const [u,v] of half.reverse())p.lineTo(-u,v)
    p.closePath()
    p.fillStyle=['#d4e7b1','#f1f4bf','#c0d59e','#b2cb89','#e8f9d3'][Math.floor(rand()*5)]
    p.fill()
    for(const [u,v] of [[0,-.97],[.65,-.51],[-.65,-.51],[.67,.04],[-.67,.04]]){
      p.beginPath();p.moveTo(0,.06);p.lineTo(u,v);p.lineWidth=.028
      p.strokeStyle='rgba(252,255,180,.55)';p.stroke()
    }
    p.restore()
  }
  twig(128,250,120,56,3)
  for(let j=0;j<4;j++)for(const sign of [-1,1]){
    const y=223-43*j+sign*7,x=126+sign*(j===3?45:77)
    twig(124,y,x,y-41,2)
    for(let i=0;i<3;i++)leaf(124+(x-124)*(.42+i*.29),y-12-i*15,
      sign*(.26+i*.46+rand()*.4),32+rand()*12)
  }
  leaf(120,59,-.13,46);leaf(106,188,-2.36,37)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}

// Local-space patches continue around the trunk and its forks. Their
// physical size does not depend on the distance from the world origin.
function bark(){
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide})
  mat.onBeforeCompile=s=>{
    const decl='varying vec3 barkPoint;\n'
    s.vertexShader=decl+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nbarkPoint=position;')
    s.fragmentShader=decl+`
    float speck(vec3 p){
      p=fract(p*.1031);
      p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    float fleck(vec3 p){
      vec3 f=fract(p),i=floor(p); f=f*f*(3.-2.*f);
      vec3 a=vec3(1.,0.,0.),b=a.zxy,c=a.yzx;
      return mix(mix(mix(speck(i),speck(i+a),f.x),mix(speck(i+b),speck(i+a+b),f.x),f.y),
                 mix(mix(speck(i+c),speck(i+a+c),f.x),mix(speck(i+b+c),speck(i+1.),f.x),f.y),f.z);
    }
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=barkPoint*vec3(6.,4.2,6.);
      float n=.59*fleck(p)+.27*fleck(2.9*p)+.14*fleck(9.3*p);
      vec3 base=mix(vec3(.18,.153,.11),vec3(.34,.34,.22),smoothstep(.39,.41,n));
      base=mix(base,vec3(.65,.59,.42),smoothstep(.533,.55,n));
      base=mix(base,vec3(.81,.78,.65),smoothstep(.618,.635,n));
      diffuseColor.rgb*=base*(.5+.48*smoothstep(.02,2.9,barkPoint.y));
    `)
  }
  return mat
}

function geometry(position,normal,color,uv,index){
  const g=new T.BufferGeometry()
  for(const [name,arr,size] of [['position',position,3],['normal',normal,3],['color',color,3],['uv',uv,2]])
    if(arr)g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
  if(index)g.setIndex(index)
  if(!normal)g.computeVertexNormals()
  return g
}

// A pruned plane has a clear foot, an open fork, and several wide lateral
// limbs. Each terminal carries its own volume of leaves, also seen from below.
function specimen(close){
  const rand=generator(522),scatter=generator(431)
  const wood=[],faces=[],foliage=[],normal=[],uv=[],colors=[],indices=[]
  function limb(points,radii,n){
    const first=wood.length/3
    let cross=V(1,0,0)
    points.forEach((p,j)=>{
      const axis=points[Math.min(points.length-1,j+1)].clone().sub(points[Math.max(0,j-1)]).normalize()
      const v=V().crossVectors(axis,cross).normalize()
      cross=V().crossVectors(v,axis)
      for(let i=0;i<n;i++){
        const a=i*TAU/n,r=radii[j]*(1+.055*Math.cos(5*a+j*.63))
        wood.push(...p.clone().addScaledVector(cross,r*Math.cos(a)).addScaledVector(v,r*Math.sin(a)).toArray())
        if(j){
          const l=first+(j-1)*n+i,u=first+(j-1)*n+(i+1)%n
          faces.push(l,u,l+n,u,u+n,l+n)
        }
      }
    })
  }
  function leaves(center,radius){
    const n=close?114:43
    for(let k=0;k<n;k++){
      const y=2*scatter()-1
      const out=polar(scatter()*TAU,Math.sqrt(1-y*y),y)
      const c=center.clone().addScaledVector(out,radius*Math.cbrt(scatter()))
      const a=scatter()*TAU,b=scatter()*2.15-.92
      const size=(close?.265:.42)*radius*(.74+scatter()*.42)
      const right=polar(a,size,0),up=polar(a+Math.PI/2,Math.sin(b)*size,Math.cos(b)*size)
      const shade=new T.Color(scatter()>.39?0x708458:0x8b9d5e)
        .multiplyScalar(T.MathUtils.clamp((c.y-2)*.128,.48,1.03)*(.78+.4*scatter()))
      const i=foliage.length/3
      for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const pos=c.clone().addScaledVector(right,s).addScaledVector(up,t)
        foliage.push(...pos.toArray())
        normal.push(...pos.sub(center).add(V(0,.87,0)).normalize().toArray())
        colors.push(...shade.toArray());uv.push((s+1)/2,(t+1)/2)
      }
      indices.push(i,i+1,i+2,i,i+2,i+3)
    }
  }
  const fork=V(.06,3.45,-.05)
  limb([V(0,-.09,0),V(.025,.28,0),V(-.055,1.53,.05),V(.04,3.09,0),fork],
       [.42,.32,.247,.263,.29],close?16:9)
  for(let j=0;j<5;j++){
    const a=j*TAU/5+.22*rand(),spread=.85+.22*rand()
    const elbow=polar(a-.18,1.06*spread,4.42+.37*rand())
    const joint=polar(a+.07,1.76*spread,5.54+.53*rand())
    limb([fork.clone().add(V(0,-.23,0)),elbow,joint],[.176,.138,.109],close?9:6)
    for(const [da,r,y] of [[-.35,3.24,7.27],[.35,3.56,7.54],[.11,2.67,8.45],[-.27,1.53,9.29]]){
      const tip=polar(a+da,r*spread,y+rand()*.78-.33)
      const mid=joint.clone().lerp(tip,.53).add(polar(a+1.41,.43*rand()-.21,-.19))
      limb([joint.clone().lerp(elbow,.11),mid,tip],[.085,.061,.017],close?6:4)
      if(close)for(const side of [-1,1]){
        const t=tip.clone().add(polar(a+side*1.53,.89,.55))
        limb([mid,tip.clone().lerp(t,.49),t],[.039,.021,.005],4)
      }
      leaves(tip,1.44+rand()*.32)
    }
  }
  leaves(V(0,9.52,-.19),1.69)
  return [geometry(wood,null,null,null,faces),geometry(foliage,normal,colors,uv,indices)]
}

// A single low-poly tree for aerial views, with the same trunk clearance,
// spread and crown height as the two street levels.
function silhouette(){
  const pos=[],norm=[],col=[]
  function add(geo,center,scale,tone){
    const {position,normal}=geo.attributes
    const color=new T.Color(tone)
    for(let j=0;j<position.count;j++){
      const p=V().fromBufferAttribute(position,j)
      pos.push(...p.multiply(scale).add(center).toArray())
      norm.push(...V().fromBufferAttribute(normal,j).divide(scale).normalize().toArray())
      col.push(...color.toArray())
    }
  }
  add(new T.CylinderGeometry(.16,.32,5.92,6,1,true).toNonIndexed(),V(0,2.94,0),V(1,1,1),0xaea189)
  const shell=new T.IcosahedronGeometry(1,0)
  for(let j=0;j<5;j++)
    add(shell,polar(j*TAU/5,2.48,7.68+.34*Math.sin(j*2)),V(3.05,2.64,3.21),j%2?0x576f43:0x576741)
  add(shell,V(.02,8.67,.03),V(3.52,2.89,3.48),0x70864c)
  return geometry(pos,norm,col)
}

export function planeAvenue(root,trees){
  const items=trees.map(([x,z,h])=>{
    const scale=h/11.55
    const matrix=new T.Matrix4().makeRotationY(8.2*x+z).scale(V(scale,scale,scale)).setPosition(x,ground(x,z),z)
    const color=new T.Color().setScalar(.89+.14*Math.sin(12.37*x+z))
    return {x,z,matrix,color}
  })
  function batch(geo,mat,name){
    const m=new T.InstancedMesh(geo,mat,items.length)
    m.name='新都路 · 法国梧桐 · '+name
    m.receiveShadow=true;m.frustumCulled=false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(m)
    return m
  }
  const far=[batch(silhouette(),new T.MeshLambertMaterial({vertexColors:true}),'远景')]
  const levels=[far]
  // Allocate the leaf atlas and the forked trunk only on approach.
  function detail(){
    const stem=bark(),leaf=new T.MeshLambertMaterial({map:spray(),vertexColors:true,side:T.DoubleSide,
      alphaTest:.39,emissive:0x17200f})
    for(const close of [false,true]){
      const [wood,crown]=specimen(close),label=close?'近景':'中景'
      const layers=[batch(wood,stem,label+'树干'),batch(crown,leaf,label+'树冠')]
      // Only local street views cast leaf silhouettes on Xindu Road.
      for(const layer of layers)layer.castShadow=true
      levels.push(layers)
    }
  }
  let distant=false
  function update(eye){
    const near=eye&&eye.y<215&&eye.z< -494&&eye.z> -998&&eye.x> -1120&&eye.x<417
    if(!near&&distant)return
    distant=!near
    if(near&&levels.length===1)detail()
    for(const group of levels)for(const m of group)m.count=0
    for(const {x,z,matrix,color} of items){
      const d=near?(x-eye.x)**2+(z-eye.z)**2+(eye.y-6)**2:Infinity
      const group=levels[d<55**2?2:d<199**2?1:0]
      for(const m of group){
        m.setColorAt(m.count,color)
        m.setMatrixAt(m.count++,matrix)
      }
    }
    for(const group of levels)for(const m of group){
      m.visible=m.count>0
      if(!m.visible)continue
      m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
    }
  }
  update(null)
  return update
}
