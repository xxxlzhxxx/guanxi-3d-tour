import * as T from 'three'
import {threshold} from '../district/grade.mjs'

// All building parts use metres above the finished floor and offsets along
// the facade (+south). Bake into site coordinates before any lighting pass.
export const floor=threshold+.014, axis=3.0111
const unit=new T.BoxGeometry(),ball=new T.SphereGeometry(1,16,10)
const color=new T.Color(),p=new T.Vector3(),n=new T.Vector3(),matrix=new T.Matrix4(),normal=new T.Matrix3()
const rot=new T.Euler(),quat=new T.Quaternion(),scale=new T.Vector3()

// Batch by finish, keeping curved profile normals and individual stone colours.
export function atelier(root,label){
 const parts=new Map()
 function put(g,m,col,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    if(!parts.has(m))parts.set(m,{pos:[],nor:[],rgb:[],idx:[]})
    const {pos,nor,rgb,idx}=parts.get(m),offset=pos.length/3
    color.set(col)
    matrix.compose(p.set(x,floor+y,axis+z),quat.setFromEuler(rot.set(rx,ry,rz)),scale.set(w,h,d))
    normal.getNormalMatrix(matrix)
    const a=g.attributes
    for(let i=0;i<a.position.count;i++){
       p.fromBufferAttribute(a.position,i).applyMatrix4(matrix)
       n.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal)
       pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);rgb.push(color.r,color.g,color.b)
    }
    const mirrored=w*h*d<0
    for(let i=0;i<(g.index?.count??a.position.count);i++){
       const j=mirrored?i+2-2*(i%3):i
       idx.push(offset+(g.index?g.index.getX(j):j))
    }
 }
 function line(m,c,path,r){
    const pts=path.map(a=>new T.Vector3(...a))
    put(new T.TubeGeometry(new T.CatmullRomCurve3(pts),Math.max(12,path.length*6),r,8),m,c)
 }
 function finish(){
    for(const [m,{pos,nor,rgb,idx}] of parts){
       const g=new T.BufferGeometry()
       for(const [key,data] of [['position',pos],['normal',nor],['color',rgb]])g.setAttribute(key,new T.Float32BufferAttribute(data,3))
       g.setIndex(idx)
       const mesh=new T.Mesh(g,m)
       mesh.name=label+' · '+m.name
       root.add(mesh)
    }
    parts.clear()
 }
 return {put,line,box:(...v)=>put(unit,...v),orb:(...v)=>put(ball,...v),finish}
}

// Cross-section along closed horizontal contours. Each contour runs from
// east towards south, so its tangent crossed with the vertical points inward.
export function loft(rings,cap=false){
 const g=new T.BufferGeometry(),count=rings[0].length,idx=[]
 for(let i=1;i<rings.length;i++)for(let j=0;j<count;j++){
    const a=(i-1)*count+j,b=(i-1)*count+(j+1)%count
    idx.push(a,a+count,b,b,a+count,b+count)
 }
 if(cap){
    const last=rings.at(-1),start=(rings.length-1)*count
    const contour=last.map(([x,,z])=>new T.Vector2(x,z))
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(contour,[]))idx.push(start+c,start+b,start+a)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(rings.flat(2),3))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}
export function rounded(w,d,r,H){
 const ring=[]
 for(let k=0;k<4;k++)for(let i=0;i<=10;i++){
    const a=(k+i/10)*Math.PI/2
    ring.push([(k===0||k===3?1:-1)*(w/2-r)+r*Math.cos(a),H,(k<2?1:-1)*(d/2-r)+r*Math.sin(a)])
 }
 return ring
}

// Real light probes still illuminate the geometry. Model the shorter range
// materials and concealed lighting at a finer scale than the district bake.
const stoneNoise=`
 float grainHash(vec2 p){
    vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
 }
 float mineral(vec2 p){
    vec2 a=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(grainHash(a),grainHash(a+vec2(1,0)),f.x),
               mix(grainHash(a+vec2(0,1)),grainHash(a+1.),f.x),f.y);
 }
 float bands(vec2 p){
    return mineral(p)*.50+mineral(p*2.2)*.25+mineral(p*5.)*.14+mineral(p*13.)*.07+mineral(p*33.)*.04;
 }
`
export function finish(name,metal,rough,paint='',light=''){
 const m=new T.MeshStandardMaterial({name,vertexColors:true,metalness:metal,roughness:rough})
 if(!paint&&!light)return m
 m.customProgramCacheKey=()=>'gx22-'+name
 m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 entryP;\n'+s.vertexShader.replace('#include <worldpos_vertex>',`
      #include <worldpos_vertex>
      vec4 craftWorld=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        craftWorld=instanceMatrix*craftWorld;
      #endif
      entryP=(modelMatrix*craftWorld).xyz-vec3(0.,${floor.toFixed(4)},${axis});
    `)
    s.fragmentShader='varying vec3 entryP;\n'+(paint.includes('bands(')?stoneNoise:'')+s.fragmentShader
       .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 P=entryP;
        ${paint}
       `).replace('#include <opaque_fragment>',light+'\n#include <opaque_fragment>')
 }
 return m
}
export function materials(){
 const stone=`
    vec2 q=vec2(P.x+.42*P.z,P.y-.61*P.z);
    float v=bands(q*1.7),w=bands(q*5.1+v);
    float vein=1.-smoothstep(.006,.034,abs(v+.16*w-.57));
    diffuseColor.rgb*=.84+.23*v+.10*w;
 `
 const ivory=finish('温润白石',.04,.46,stone+'diffuseColor.rgb+=.027*vein;')
 const jade=finish('青玉',.12,.25,stone+`
    diffuseColor.rgb*=(.59+.62*v+.23*w);
    diffuseColor.rgb+=vec3(.068,.080,.064)*vein;
 `,`outgoingLight+=.22*diffuseColor.rgb;`)
 const gilt=finish('鎏金',.67,.29,'',`
    outgoingLight+=diffuseColor.rgb*(.24+.23*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.));
 `)
 const bronze=finish('深古铜',.53,.34,'','outgoingLight+=diffuseColor.rgb*.16;')
 const lamp=new T.MeshBasicMaterial({name:'暖光',vertexColors:true})
 const clear=finish('超白玻璃',.24,.12)
 Object.assign(clear,{transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
 return {ivory,jade,gilt,bronze,lamp,clear}
}
