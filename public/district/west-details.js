import * as T from 'three'
import {westAreas} from './xisanqi.mjs?v=2403'

import {elevations,houses,chengyuan,mixc,mapleEntrance,whiteHouse} from './west-fronts.js?v=2403'

// One material program for all western blocks. Repeat windows in metres, with
// screen-space filtering so the office fins resolve into a tint at distance.
const style={mix:1,retail:2,business:3,office:4,research:5,homes:6,old:7,villas:8,brick:9,hall:10,shed:11,school:12,feili:13,cheng:14,salon:15,pier:16}
function skin(){
 const material=new T.MeshLambertMaterial()
 material.customProgramCacheKey=()=> 'xisanqi-streets'
 material.onBeforeCompile=s=>{
   const vary='varying vec4 facade; varying vec3 bay;\n'
   s.vertexShader=vary+'attribute float levels; attribute float kind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float span=abs(normal.x)>.5?length(instanceMatrix[2].xyz):length(instanceMatrix[0].xyz);
     float pitch=kind>13.5?3.53:kind>12.5?3.35:kind<5.5?1.68:kind<8.5?3.4:kind<11.5?4.6:3.15;
     facade=vec4(uv.x*max(1.,floor(span/pitch+.5)),uv.y*levels,normal.y,kind);
     bay=vec3(uv.x*span,levels,span);
   `)
   s.fragmentShader=vary+`
   float panelMask(float d,float limit,float aa){
      return 1.-smoothstep(limit-aa,limit+aa,d);
   }
   `+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float code=facade.w;
     vec2 g=facade.xy, q=fract(g), e=abs(q-.5), footprint=fwidth(g);
     vec2 aa=clamp(footprint*.6,vec2(.001),vec2(.45));
     float randCell=fract(sin(dot(floor(g),vec2(7.823,32.271)))*1478.75);
     vec3 glass=mix(vec3(.053,.096,.127),vec3(.227,.312,.354),randCell*.5+.42*q.y);
     vec3 wall=vec3(.68,.65,.57), cap=vec3(.412,.438,.44);
     float w=.45,h=.34;
     float low=1.-step(1.,g.y);
     float band=panelMask(e.y,.415,aa.y);
     if(code>14.5){
       wall=code>15.5?vec3(.683,.608,.494):vec3(.873,.851,.774);
       float joint=panelMask(abs(fract(g.y*(code>15.5?10.:7.))-.5),.48,aa.y*6.);
       wall*=.86+.14*joint;
       w=0.;h=0.;cap=wall;
     }else if(code<1.5){
       wall=mix(vec3(.51,.525,.565),vec3(.745,.737,.708),step(.59,fract(bay.x*.013)));
       float joint=panelMask(e.x,.484,aa.x)*panelMask(abs(fract(g.y*1.5)-.5),.477,aa.y*1.5);
       wall*=.75+.25*joint;
       w=.483;h=.49*low;
       cap=vec3(.46,.475,.47);
       glass*=vec3(.86,1.09,1.13);
     }else if(code<2.5){
       wall=mix(vec3(.79,.689,.517),vec3(.485,.12,.056),step(.66,fract(bay.x*.09)));
       if(bay.y>5.)wall=vec3(.73,.612,.455);
       w=bay.y>5.?.32:.45; h=mix(.24,.446,low);
     }else if(code<3.5){
       wall=mix(vec3(.721,.662,.535),vec3(.246,.216,.19),step(.92,fract(bay.x/9.)));
       h=.284; w=.395;
     }else if(code<5.5){
       vec3 metal=code<4.5?vec3(.708,.654,.529):vec3(.66,.7,.72);
       wall=mix(vec3(.103,.166,.195),metal,1.-panelMask(e.x,.375,aa.x));
       h=.392; w=.425;
       glass*=vec3(.88,1.12,1.19);
       if(code<4.5&&bay.y<4.)cap=vec3(.224,.335,.167);
     }else if((code<8.5&&abs(code-7.)>.4)||code>12.5){
       bool office=code>13.5;
       bool english=code>12.5&&!office;
       float stone=english?max(low,step(.56,fract(floor(g.x)*.135))):code>7.5?low:step(.64,fract(.15+floor(g.x)/5.));
       vec3 brick=english?vec3(.314,.13,.087):vec3(.325,.126,.096);
       if(english&&bay.y>5.){
          brick=vec3(.281,.12,.079);
          stone=max(low,step(.51,fract((floor(g.x)+1.)/4.)));
       }
       wall=office?vec3(.735,.353,.28):mix(brick,english?vec3(.704,.599,.478):vec3(.845,.766,.64),stone);
       vec2 courses=vec2(bay.x/.26,g.y*34.);
       courses.x+=.5*mod(floor(courses.y),2.);
       vec2 seam=abs(fract(courses)-.5);
       float visibility=1.-smoothstep(.17,.79,aa.y*55.);
       wall+=vec3(.1)*visibility*(1.-stone)*smoothstep(.398,.5,max(seam.x,seam.y));
       h=office?.226:.292;
       w=office?.31:english?.254:.323;
       if(bay.z<17.)w=.149;
       glass*=office?vec3(.51,.81,1.):vec3(.8,.8,.78);
       float bar=max(panelMask(e.x,.013,aa.x),panelMask(abs(q.y-.65),.012,aa.y));
       glass=mix(glass,office?vec3(.04,.068,.086):english?vec3(.09,.078,.062):vec3(.62,.579,.505),bar);
       if(!office)wall=mix(wall,vec3(.86,.8,.685),panelMask(e.x,w+.058,aa.x)*panelMask(e.y,h+.055,aa.y));
       cap=office?vec3(.385,.35,.315):vec3(.065,.077,.09);
     }else if(code<8.5){
       wall=bay.y>8.?mix(vec3(.255,.117,.077),vec3(.76,.646,.508),step(.34,fract((floor(g.x)+.5)/6.))):vec3(.718,.693,.609);
       float balcony=step(.53,fract(floor(g.x)*.25+.18));
       wall=mix(wall,vec3(.46,.297,.193),.37*(1.-band)+.24*low);
       cap=vec3(.385,.35,.315);
       h=.27+.062*balcony; w=.27+.14*balcony;
       if(bay.z<18.)w=.132;
       glass*=.69+.31*smoothstep(.023-aa.x,.023+aa.x,e.x);
     }else if(code<11.5){
       wall=code<9.5?vec3(.465,.178,.092):code<10.5?vec3(.398,.322,.235):vec3(.62,.664,.678);
       cap=code<9.5?vec3(.32,.272,.245):code<10.5?vec3(.205,.234,.24):vec3(.597,.666,.682);
       h=code<9.5?.309:.172; w=.367;
       glass*=vec3(.995,.937,.89);
     }else{
       wall=vec3(.705,.421,.303);h=.313;w=.384;
     }
     float pane=panelMask(e.x,w,aa.x)*panelMask(e.y,h,aa.y);
     float frame=panelMask(e.x,w+.024,aa.x)*panelMask(e.y,h+.025,aa.y);
     if(code>14.5||(code<1.5&&low<.5)){pane=0.;frame=0.;}
     vec3 paint=mix(wall,vec3(.23,.245,.232),frame);
     paint=mix(paint,glass,pane);
     // Resolve subpixel window arrays as coverage, including random
     // variations between individual panes that would otherwise sparkle.
     float distant=smoothstep(.17,.66,max(footprint.x,footprint.y));
     vec3 meanWall=(code>3.5&&code<5.5)?vec3(.235,.275,.294):wall;
     vec3 meanPane=vec3(.132,.192,.231);
     paint=mix(paint,mix(meanWall,meanPane,4.*w*h),distant);
     paint*=.89+.11*min(1.,g.y);
     if(abs(facade.z)>.5)paint=cap;
     diffuseColor.rgb=paint;
   `)
 }
 return material
}

const ivory=0xece7d9,dark=0x384b53,blue=0x547785,stone=0xb3aea1
const quarter=Math.PI/2
function pose(b,u,v,y,w,h,d,angle=0){
 return new T.Matrix4().makeRotationY(b.yaw+angle)
   .scale(new T.Vector3(w,h,d)).setPosition(b.x+u*b.c+v*b.s,b.top+y,b.z-u*b.s+v*b.c)
}
function instances(parent,geometry,entries,label,material=new T.MeshLambertMaterial()){
 if(!entries.length)return
 const mesh=new T.InstancedMesh(geometry,material,entries.length)
 mesh.name=label
 for(const [i,[matrix,color]] of entries.entries()){
   mesh.setMatrixAt(i,matrix)
   mesh.setColorAt(i,new T.Color(color))
 }
 mesh.receiveShadow=true
 parent.add(mesh)
 return mesh
}
// Only front-facing trim receives joints or reflections. Local metres keep
// the masonry and screens on different wings at the same scale.
const finishes=new Map()
for(const [id,colors] of [
 [1,[0x374554,0x2c5166,0x204969,0x52626d,0x86a8b0,0x34748d]],
 [2,[0xa35a47,0x965245,0xd99681,0x8e5040,0x905d49,0x825144,0x865649]],
 [3,[0x315872]],[4,[0xe6e7e4,0xbabcbf]],[5,[0x4a3a35]]
])for(const col of colors)finishes.set(col,id)
function facedTrim(parent,boxes){
 const geo=new T.BoxGeometry(),material=new T.MeshLambertMaterial()
 geo.setAttribute('finish',new T.InstancedBufferAttribute(Float32Array.from(boxes,entry=>finishes.get(entry[1])||0),1))
 material.customProgramCacheKey=()=> 'west-fronts'
 material.onBeforeCompile=s=>{
    const varying='varying vec4 panelUV; varying float facing;\n'
    s.vertexShader=varying+'attribute float finish;\n'+s.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       facing=normal.z>.5?finish:0.;
       panelUV=vec4(uv,uv*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz)));
    `)
    s.fragmentShader=varying+s.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       vec2 m=panelUV.zw;
       vec2 pixel=fwidth(m);
       float f=facing;
       if(f>.5&&f<1.5){
          float u=panelUV.x,v=panelUV.y;
          diffuseColor.rgb*=.63+.55*v;
          diffuseColor.rgb+=vec3(.043,.058,.07)*smoothstep(.38,.62,v-.23*u);
          diffuseColor.rgb*=1.-.21*smoothstep(.82,1.,v);
       }else if(f>1.5&&f<2.5){
          vec2 tile=m/vec2(.245,.082);
          tile.x+=.5*mod(floor(tile.y),2.);
          vec2 q=abs(fract(tile)-.5);
          float grout=max(smoothstep(.46,.5,q.x),smoothstep(.417,.5,q.y));
          float variation=fract(sin(dot(floor(tile),vec2(14.53,29.52)))*4285.52);
          float coverage=1.-smoothstep(.014,.11,pixel.y);
          diffuseColor.rgb+=coverage*(.052*grout+.051*(variation-.5)*diffuseColor.rgb);
       }else if(f>2.5&&f<3.5){
          float u=panelUV.x,v=panelUV.y;
          // Cool fritted corner panels, with darker bays behind the screen.
          float t=fract(sin(dot(floor(m/vec2(2.35,4.15)),vec2(22.33,38.62)))*238.91);
          float sky=smoothstep(.28,.68,v+.18*u);
          diffuseColor.rgb*=.51+sky*.61+t*.15;
          diffuseColor.rgb+=vec3(.105,.126,.145)*exp(-56.*pow(abs(v-.41*u-.27),2.))*(.32+t*.67);
          diffuseColor.rgb*=.74+.26*smoothstep(.0,.18,u);
       }else if(f>3.5&&f<4.5){
          diffuseColor.rgb*=.85+.13*panelUV.y+.02*cos(3.14159*m.x);
       }else if(f>4.5){
          diffuseColor.rgb*=.86+.22*cos(84.*m.y)*(1.-smoothstep(.02,.067,pixel.y));
       }
    `)
 }
 instances(parent,geo,boxes,'西三旗 · 屋顶与立面',material)
}

export function westDetails(parent,key,rows){
 if(!westAreas[key])return
 parent.material=skin()
 parent.geometry.setAttribute('kind',new T.InstancedBufferAttribute(Float32Array.from(rows,b=>/^程远(大厦|南|北)/.test(b.id)?style.cheng:style[b.finish]),1))
 const boxes=[],near=[],sky=[],shrubs=[],details=elevations()
 for(const b of rows){
   const {w,d,h,f,id,finish}=b,W=w/2,D=d/2
   const box=(u,v,y,du,dv,dy,color,group=boxes,angle=0)=>group.push([pose(b,u,v,y,du,dy,dv,angle),color])
   // Side-local coordinates: frontage, east, back, west. Heights relative to top.
   function face(side){
     const span=side%2?d:w,edge=side%2?W:D
     function locate(x,y,z,width,height,depth){
       const a=side*quarter,u=x*Math.cos(a)+(edge+z)*Math.sin(a),v=(edge+z)*Math.cos(a)-x*Math.sin(a)
       return pose(b,u,v,y,width,height,depth,a)
     }
     const trim=(u,y,z,width,height,depth,c,group=boxes)=>group.push([locate(u,y,z,width,height,depth),c])
     function frame(u,y,width,height,dep,col,thick){
       for(const k of [-1,1]){
         trim(u+k*(width-thick)/2,y,dep*.5,thick,height,dep,col)
         trim(u,y+k*(height-thick)/2,dep*.5,width,thick,dep,col)
       }
     }
     return {span,trim,frame,...details.surface(locate)}
   }
   if(finish==='pier')mapleEntrance(b,face,box,near,shrubs)
   else if(finish==='salon')whiteHouse(b,face,box,near)
   else if(finish==='mix'){
     mixc(b,face,box,near)
     if(id==='万象汇西馆'){
       for(const [u,v,r,t] of [[-3,-23,6,10],[-6,-3,5,8],[-10,19,9,11]]){
          sky.push([pose(b,u,v,.51,r+1,1,t+1,.19),ivory],[pose(b,u,v,1.11,r,.45,t,.19),0x688a94])
       }
     }else if(id==='万象汇南馆'){
       for(let j=0;j<4;j++)box(2+8*j,-3,.92,6,13,1.9,stone)
     }
   }else if(id==='程远大厦'){
     chengyuan(b,face,box,near)
   }else if(/^程远(南|北)/.test(id)){
     // Matching masonry, cornices and glazed lower halls on the two returns.
     const hall=id==='程远南厅',terra=0xb56e5f
     box(0,0,.14,w+.94,d+.94,.42,ivory)
     box(0,0,.42,w-.55,d-.55,.22,hall?0x5e6363:0x968c87)
     if(!hall)for(const k of [-1,1]){
        box(k*w*.26,-1,1.08,5,4,1.45,stone)
        box(k*w*.26,-1,1.9,5.3,4.3,.26,ivory)
     }
     for(let j=0;j<4;j++){
       const {span,trim}=face(j),n=Math.round(span/4.65),s=span/n
       trim(0,-h+4.15,.36,span+.72,.47,.96,ivory)
       trim(0,-h+1.98,.22,span,3.96,.64,terra)
       for(let k=0;k<n;k++){
          const x=(k+.5)*s-span/2
          trim(x,2.02-h,.58,s-.49,3.56,.18,0x2f5063)
          trim(x,2.02-h,.705,.086,3.6,.085,0x849398,near)
          trim(x+s*.5,2-h,.61,.29,4.05,.35,ivory)
       }
       if(hall)trim(0,4.38-h,.86,span+.63,.32,1.97,dark)
     }
   }else if(finish==='homes'||finish==='villas'||finish==='feili'){
     houses(b,face,box,near)
   }else if(finish==='office'||finish==='research'){
     const main=finish==='office',trimColor=main?0xd6c5a0:0xd5d9d8
     if(f>3){
       box(0,0,.24,w+.48,d+.48,.6,trimColor)
       box(0,0,.58,w-2,d-2,.16,0x879294)
       box(-w*.12,-d*.07,1.63,w*.43,d*.41,2.1,0xc3c3bb)
       box(w*.24,0,1.18,w*.19,d*.59,1.12,0x788588)
       for(let k=0;k<4;k++)box(w*.24,(k-1.5)*d*.13,1.82,w*.17,d*.082,.2,0xb4bdbc,near)
     }else{
       box(0,0,.23,w*.69,4,.5,stone)
       for(const i of [-1,1])box(i*W*.86,0,.7,3,d*.89,1.5,0x70875d)
     }
     for(let i=0;i<4;i++){
       const {trim,span}=face(i)
       const n=Math.max(3,Math.round(span/(main?5.7:9.1)))
       for(let j=0;j<=n;j++){
         const u=(j/n-.5)*(span-.55)
         trim(u,2.2-h/2,.245,.51,h-3.35,.86,j%3===1?ivory:trimColor)
         if(main)trim(u+.53,2.2-h/2,.31,.153,h-3.5,.69,0x938162,near)
       }
       trim(0,5-h,.41,span+.98,.76,1.16,trimColor)
       trim(0,-1.25,.32,span+1,.41,.95,trimColor)
       if(!main)for(let j=2;j<f;j++)trim(0,-h+j*h/f,.13,span,.52,.52,ivory,near)
       if(i===0||i===1){
         trim(0,4.12-h,2,11.8,.49,4.55,dark)
         trim(0,1.93-h,.29,10.7,3.86,.66,dark)
         if(main)for(const k of [-1,1])trim(k*2.15,1.7-h,.65,3.8,3.4,.1,blue,near)
       }

     }
   }else if(finish==='old'){
     const roof=0x8c8982
     if(f>=10){
       box(0,0,-3.02,w+.67,d+.62,.32,ivory)
       box(0,0,-h+5.98,w+.82,d+.69,.51,stone)
       box(0,0,1.25,w*.48,d*.57,2.4,stone)
       for(const side of [0,2]){
         const {trim}=face(side)
         for(const k of [-1,1]){
           const x=k*w*.264
           trim(x,-h/2,.51,5.76,h,1.09,0x865649)
           trim(x,-h/2,1.105,3.65,h-.74,.21,dark)
           for(let i=1;i<f;i++)trim(x,i*h/f-h,1.23,3.82,.78,.25,0xbeada0)
           trim(x,.12,.82,6.64,.47,1.94,ivory)
         }
       }
     }
     box(0,0,.13,w+.75,d+.81,.42,roof)
     box(0,0,.44,w-.92,d-1.2,.22,0xb5b2a6)
     for(let j=0;j<Math.round(w/21);j++){
        const x=((j+.5)/Math.round(w/21)-.5)*w
        box(x,-D+.6,1.06,4,4,1.28,stone)
        box(x,-D,-h/2,4.6,1.5,h,0xc3b59e,near)
        box(x,D+.7,3.16-h,5,2.26,.47,roof,near)
     }
     for(let j=1;j<f;j++)box(0,D,-h+j*h/f,w,.65,.23,ivory,near)
   }else if(finish==='hall'||finish==='shed'||finish==='brick'){
     const brick=finish==='brick',bright=finish==='shed',edge=bright?0x7a919c:brick?0x634a3e:dark
     box(0,0,.09,w+.71,d+.71,.46,edge)
     box(0,0,.34,w-.9,d-.89,.14,bright?0xabbfc5:brick?0x96827a:0x687779)
     if(!brick){
       for(let j=-D+6;j<D-2;j+=12)box(0,j,.68,w*.87,2.65,.7,bright?0xcdd4d4:0x99acb0)
       for(let x=-W+4;x<W;x+=7)box(x,0,.47,.18,d,.13,0xe1e5e1,near)
     }
     for(let x=-W+1;x<W;x+=9)box(x,D,-h/2,.41,.73,h,brick?0x98553f:stone,near)
     for(const i of [0,3]){
       const {trim,span}=face(i)
       trim(0,3.85-h,1.03,Math.min(span-2,9),.4,2.7,edge)
       trim(0,1.85-h,.11,Math.min(6,span-2),3.7,.26,dark)

     }
   }else{
     const retail=finish==='retail'
     box(0,0,.05,w+.9,d+.9,.61,ivory)
     box(0,0,.37,w-1,d-1,.15,0xa3a099)
     box(w*.14,0,1.16,w*.21,d*.43,1.58,stone)
     for(let i=0;i<4;i++){
       const {trim,span,frame}=face(i)
       trim(0,4.3-h,.72,span+1.3,.72,1.65,retail?0xa14738:dark)
       if(span>26){
         frame(0,-h/2,span*.32,h-.24,.79,retail?ivory:stone,.8)
         trim(0,3.77-h,1.22,11,.55,3.1,stone)
       }
       if((id==='新都北翼'&&i===2)||(id==='新都购物广场'&&i===3)){
         trim(0,1.8-h,1.42,12,3.6,1.27,dark)
         trim(0,3.95-h,2.51,15.4,.48,5.4,retail?0x9f4034:0x778589)
         for(let j=-2;j<=2;j++)trim(j*2.17,1.6-h,2.08,1.98,3.2,.16,0x6b8997)
         for(const k of [-1,1])trim(k*6.85,1.86-h,4.64,.41,3.72,.41,stone)
       }

     }
   }
 }
 facedTrim(parent,boxes)
 const trim=instances(parent,new T.BoxGeometry(),near,'西三旗 · 近景构件')
 if(shrubs.length)instances(trim,new T.IcosahedronGeometry(1,1),shrubs,'东门 · 造型灌木')
 trim.computeBoundingBox()
 trim.userData.lod=eye=>{trim.visible=trim.boundingBox.distanceToPoint(eye)<420}
 instances(parent,new T.CylinderGeometry(1,1,1,32),sky,'万象汇 · 椭圆天窗')
 details.finish(parent)
 const tower=rows.find(b=>b.id==='程远大厦')
 if(tower&&typeof document!=='undefined'){
    const canvas=document.createElement('canvas')
    canvas.width=1024;canvas.height=160
    const pen=canvas.getContext('2d')
    pen.font='bold 146px "Songti SC",serif';pen.textAlign='center';pen.textBaseline='middle'
    pen.fillStyle='#ffcb63';pen.strokeStyle='#834927';pen.lineWidth=6
    Array.from('程远大厦').forEach((ch,i)=>{
       pen.strokeText(ch,128+i*256,84);pen.fillText(ch,128+i*256,84)
    })
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    const plaque=new T.Mesh(new T.PlaneGeometry(22,3.44),new T.MeshLambertMaterial({map,alphaTest:.38,alphaToCoverage:true}))
    plaque.name='程远大厦 · 屋顶金字'
    plaque.position.set(tower.x+(tower.d/2+1.49)*tower.s,tower.top+3.34,tower.z+(tower.d/2+1.49)*tower.c)
    plaque.rotation.y=tower.yaw
    trim.add(plaque)
 }
}
