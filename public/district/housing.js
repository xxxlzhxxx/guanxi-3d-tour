// Stack-level instances keep the district cheap even when every row is in view.
// East-west and north-south wings share one metre-based facade convention.
import * as T from 'three'
import {trimDistance} from './facades.js?v=12'

const ONE=1,LUXIN=2,B=3,C=4,SILICON=5,FOREST=6,NURSERY=7,A=8
const finish={
 [ONE]:     [0xded5c5,0x645f5c,0x838183,0xbeb2a1],
 [LUXIN]:   [0xf6e6cc,0x785542,0x918378,0xc69a65],
 [A]:       [0xe7dfcf,0x635e56,0x777d79,0xb0997c],
 [B]:       [0xeee4d3,0x50463e,0x727673,0xaa886b],
 [NURSERY]: [0xf2e5ce,0x636473,0x88847e,0xe2bb84],
 [C]:       [0xeadcca,0x754e44,0x807975,0xaa7460],
 [SILICON]: [0xe6dfd2,0x566470,0x777679,0xd5a565],
 [FOREST]:  [0xe4ddcc,0x66392e,0x3f4248,0x9d5946]
}
const varying=`
 varying vec4 home;
 varying vec4 wallUV;
 varying vec3 homePosition;
 varying vec2 homeNormal;
`
const paint=`
 float trimLine(float dist,float halfWidth,float aa){
    return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(dist));
 }
 vec3 paintHome(){
   float style=floor(home.x+.5), span=abs(home.y), floors=home.z, seed=home.w;
   bool one=style==1.,lux=style==2.,b=style==3.,c=style==4.,old=style==5.,wood=style==6.,a=style==8.;
   bool bay=home.y<0.,gable=wallUV.z<.5;
   vec2 grid=wallUV.xy;
   vec2 aa=max(fwidth(grid)*.52,vec2(.001));
   float footprint=max(aa.x,aa.y);
   float fine=1.-smoothstep(.012,.055,footprint);
   if(abs(wallUV.w)>.5)return vec3(.21,.204,.197);
   float ix=floor(grid.x),level=floor(grid.y),x=fract(grid.x),y=fract(grid.y);
   float n=fract(52.982*fract(dot(vec3(ix,level,seed),vec3(.06711,.005837,.1593))));
   float center=abs(x-.5);
   float edge=min(grid.x,span-grid.x);
   float topBand=step(floors-3.01,grid.y);
   float atBase=1.-step(lux?2.:1.,grid.y);
   vec3 cream=vec3(.759,.678,.555),white=vec3(.858,.827,.77);
   vec3 dark=vec3(.063,.066,.071),sill=cream;
   vec3 body,back;
   float width=.307,bottom=.27,head=.88;
   if(one){
     body=mix(vec3(.548,.501,.431),vec3(.666,.618,.533),seed);
     back=vec3(.143,.128,.118);
   }else if(lux){
     body=mix(vec3(.586,.347,.162),vec3(.685,.433,.215),seed);
     body=mix(body,cream,topBand);
     back=mix(vec3(.23,.106,.061),vec3(.58,.372,.19),topBand);
     width=.29;bottom=.237;
   }else if(a){
     body=mix(vec3(.57,.45,.32),vec3(.71,.622,.49),seed);
     back=vec3(.239,.154,.103);
     width=.31;bottom=.262;head=.855;
   }else if(b){
     body=mix(vec3(.385,.229,.144),vec3(.47,.309,.203),seed);
     back=vec3(.119,.081,.066);width=.344;bottom=.29;head=.85;
   }else if(style==7.){
     body=vec3(.77,.624,.434);back=vec3(.128,.215,.253);
     width=.4;bottom=.284;head=.88;
   }else if(c){
     // Red-brown brick carries through the parapet and bay spandrels.
     body=mix(vec3(.327,.151,.111),vec3(.43,.224,.159),seed);
     back=vec3(.186,.088,.062);width=.312;bottom=.251;head=.858;
     sill=mix(body,cream,.18);
   }else if(old){
     body=seed>.76?vec3(.56,.547,.496):vec3(.654,.361,.115);
     back=vec3(.119,.177,.232);sill=white;width=.278;
   }else{
     body=mix(vec3(.293,.088,.057),vec3(.351,.117,.081),seed);
     back=vec3(.257,.047,.029);width=.264;bottom=.232;sill=white;
   }
   // Low-contrast brick joints and variation at close range.
   vec2 courses=grid*vec2(13.,36.);
   courses.x+=.5*mod(floor(courses.y),2.);
   float brick=fract(52.9*fract(dot(floor(courses),vec2(.06711,.005837))));
   float joints=1.-smoothstep(.015,.097,min(fract(courses.x),fract(courses.y)));
   float masonry=(wood||b||c)?1.:.18;
   body*=1.+masonry*(1.-smoothstep(.006,.023,footprint))*(.14*(brick-.5)+.28*joints);
   float ambient=(.74+.26*smoothstep(.0,min(4.,floors*.6),grid.y))
                  *(.78+.22*smoothstep(0.,.32,floors-grid.y));
   vec3 col=body;
   if(gable){
     // End walls retain mostly solid masonry, a stair window and floor bands.
     if(one){
       col*=1.-fine*.13*max(trimLine(center,.007,aa.x),trimLine(y-.5,.006,aa.y));
       col=mix(col,cream,trimLine(edge-.14,.13,aa.x));
       col=mix(col,body*.68,trimLine(grid.x-span*.37,.23,aa.x));
     }
     if(c||a){
       col=mix(col,back,.86*trimLine(edge-.65,.49,aa.x));
       col=mix(col,cream,trimLine(edge-.14,.098,aa.x));
     }
     if(lux){
       float line=abs(mod(grid.y+.5,4.)-.5);
       col=mix(col,cream,trimLine(line,.06,aa.y));
       col=mix(col,cream,trimLine(line-.16,.019,aa.y)*fine);
     }
     if(old)col=mix(col,white,trimLine(y-.48,.17,aa.y));
     if(!wood)col=mix(col,back,.68*atBase);
     float stripe=abs(grid.x-span*(one?.37:.5));
     float slot=trimLine(stripe,one?.156:.155,aa.x)*trimLine(y-.53,.245,aa.y);
     col=mix(col,dark,slot);
     float stair=trimLine(stripe,.109,aa.x)*trimLine(y-.54,.199,aa.y);
     stair*=1.-.8*trimLine(stripe,.012,aa.x);
     return ambient*mix(col,vec3(.162,.219,.248),stair);
   }
   if(one){
     // One bay in the survey photo is a complete group: two small lights,
     // a wider central light, and twin full-height louvres between them.
     // Coordinates are measured from the centre, mirrored about the jamb.
     float rear=step(.5,-homeNormal.y-homeNormal.x);
     float sideLight=step(.245,center);
     float u=abs(center-.364*sideLight);
     float halfPane=mix(.108,.074,sideLight)-.009*rear;
     float sillY=.223+.061*rear;
     float sy=(sillY+.793)*.5,dy=sy-sillY;
     float jamb=trimLine(center-.498,.031,aa.x);
     float headShadow=trimLine(y-.938,.079,aa.y);
     float lintel=trimLine(y-.122,.057,aa.y);
     col=mix(body,back,.38*atBase);
     col=mix(col,vec3(.092,.082,.071),headShadow*.94);
     col=mix(col,body*1.14,lintel);
     col*=1.-.15*trimLine(y-.061,.014,aa.y);
     col=mix(col,cream,jamb);
     float slot=trimLine(center-.198,.056,aa.x)*trimLine(y-.507,.285,aa.y);
     float slats=.5+.5*cos(75.398*y);
     vec3 metal=mix(vec3(.075,.073,.069),vec3(.467,.45,.398),mix(.29,slats*slats,fine));
     col=mix(col,metal,slot);
     float reveal=trimLine(u,halfPane+.017,aa.x)*trimLine(y-sy,dy+.033,aa.y);
     float panel=trimLine(u,halfPane,aa.x)*trimLine(y-sy,dy,aa.y);
     col=mix(col,vec3(.044,.048,.05),reveal);
     vec3 eye=normalize(cameraPosition-homePosition);
     float sky=smoothstep(-.39,.32,-eye.y);
     vec3 glass=mix(vec3(.057,.081,.099),vec3(.22,.277,.342),sky);
     glass*=.88+.42*(n-.5)+.20*(y-.48);
     glass=mix(glass,vec3(.337,.32,.283),step(.76,n)*.55);
     glass*=1.-.51*smoothstep(.663,.79,y)-.27*smoothstep(halfPane-.023,halfPane,u);
     float bars=trimLine(u-(1.-sideLight)*.038,.005,aa.x);
     float rail=trimLine(y-.421,.012,aa.y);
     glass=mix(glass,vec3(.317,.321,.307),max(rail,bars)*fine);
     col=mix(col,glass,panel);
     col*=.8+.2*smoothstep(.02,.13,.5-center);
     // Filter only when a floor becomes sub-pixel. Preserve solid piers.
     vec3 distant=mix(body,vec3(.132,.147,.169),.49-.36*jamb);
     return ambient*mix(col,distant,smoothstep(.09,.42,footprint));
   }
   if(a){
     float core=1.-step(1.,mod(ix+1.,4.));
     col=mix(col,back,bay?.72:core*.90);
     col=mix(col,cream,trimLine(y-.175,.044,aa.y));
     if(bay){width=.443;bottom=.236;}
     col=mix(col,back,.57*atBase);
   }else if(b){
     // Recessed terracotta brick bays separated by tall, paired ventilation
     // screens. Neither the white grid nor corner glazing of C carries over.
     float stripe=abs(mod(grid.x+2.,4.)-2.);
     col*=.76+.24*smoothstep(.05,.4,stripe);
     col=mix(col,vec3(.106,.097,.09),1.-step(1.99,grid.y));
     if(bay){
       col=mix(body,cream,.19);
       width=.389;bottom=.248;
       col=mix(col,cream,trimLine(center-.44,.034,aa.x));
       col=mix(col,cream,trimLine(y-.175,.032,aa.y));
     }
   }else if(style==7.){
     vec3 panel=mix(vec3(.76,.278,.112),vec3(.066,.336,.375),step(.5,fract(ix*.35)));
     col=mix(col,panel,.82*trimLine(y-.14,.106,aa.y));
   }else if(bay){
     // One continuous profile for the entire vertical stack, including returns.
     width=c?.445:.477;bottom=wood?.162:old?.315:lux?.215:c?.289:.126;head=c?.882:.912;
     col=old?mix(white,back,.42*atBase):(wood||c||lux)?body:back;
     col=mix(col,sill,trimLine(y-bottom+.033,.034,aa.y));
     col*=1.-.32*trimLine(y-.956,.032,aa.y);
   }else if(lux){
     float recess=1.-step(1.,mod(ix+1.,4.));
     col=mix(col,back,recess);
     col=mix(col,cream,trimLine(mod(grid.y+.16,4.)-.16,.035,aa.y));
     col=mix(col,vec3(.205,.107,.064),atBase);
     width-=.076*recess;
   }else if(c){
     float recess=step(2.,mod(ix,3.));
     col=mix(col,back,recess*.68);
     float frame=abs(mod(grid.x+1.5,3.)-1.5);
     col=mix(col,cream,trimLine(frame,.048,aa.x));
     col=mix(col,cream,trimLine(y-.059,.033,aa.y)*trimLine(frame,.49,aa.x));
     col=mix(col,back,atBase*.65);
     width-=.074*recess;
   }else if(old){
     col=mix(col,white,trimLine(y-.50,.175,aa.y));
     col=mix(col,white,1.-step(1.,mod(ix+2.,4.)));
     col=mix(col,back,.86*atBase);
   }else{
     col=mix(col,back,trimLine(center-.47,.023,aa.x));
     col=mix(col,cream,trimLine(y-.185,.02,aa.y));
   }
   float sy=(head+bottom)*.5,wy=(head-bottom)*.5;
   float sash=(old||wood)?.029:.021;
   float border=trimLine(center,width+sash,aa.x)*trimLine(y-sy,wy+sash,aa.y);
   float pane=trimLine(center,width,aa.x)*trimLine(y-sy,wy,aa.y);
   vec3 frame=wood||old?white:lux?vec3(.48,.397,.308):dark;
   // Lighten upward reflections and darken the reflected street at low angles.
   vec3 eye=normalize(cameraPosition-homePosition);
   float sky=smoothstep(-.42,.34,-eye.y);
   float glancing=1.-smoothstep(.12,.78,abs(dot(eye.xz,homeNormal)));
   vec3 glass=mix(vec3(.052,.079,.098),vec3(.174,.254,.308),sky);
   glass*=(((a||b||c)?1.04:.8)+.42*(n-.5)*fine+.28*glancing)*(.86+.2*y);
   // Part-drawn curtains and the recess beneath each head.
   float fold=step(.735,n)*smoothstep(.51,.56,x+(n-.735)*1.4);
   float blind=step(.92,n)*step(.51,y);
   glass=mix(glass,vec3(.393,.364,.319)*(.82+.10*fine*cos(105.*x)),mix(.102,max(fold*.68,blind*.93),1.-smoothstep(.038,.153,footprint)));
   glass*=1.-.47*smoothstep(head-.16,head,y)-.18*smoothstep(width-.09,width,center);
   col*=1.-.23*(1.-smoothstep(.0,.085,abs(y-bottom+.051)))*trimLine(center,width+.05,aa.x);
   float piers=trimLine(center-width*(bay?.50:.39),.014,aa.x);
   if(bay)piers=max(piers,trimLine(center,.012,aa.x));
   float bars=max(piers,trimLine(y-(bay?.383:.686),.013,aa.y));
   glass=mix(glass,frame,bars*mix(.26,1.,fine));
   col=mix(mix(col,frame,border),glass,pane);
   if(!bay){
     float lip=trimLine(center,width+.04,aa.x)*trimLine(y-bottom-.002,.019,aa.y);
     col=mix(col,sill,lip);
     if(old||c){
        float ac=trimLine(x-.79,.118,aa.x)*trimLine(y-.141,.083,aa.y);
        col=mix(col,mix(vec3(.37),white,.55+.24*fine*cos(x*120.)),ac*step(.36,n));
     }
   }
   // When individual storeys shrink below a pixel, retain the main colour.
   vec3 mean=mix(body,vec3(.13,.171,.207),bay?(c?.51:.63):.334);
   float contact=bay?.97:.95;
   return ambient*contact*mix(col,mean,smoothstep(.068,.34,footprint));
 }
`
function cladding(){
 const mat=new T.MeshLambertMaterial()
 mat.customProgramCacheKey=()=>'neighborhoods-28'
 mat.onBeforeCompile=s=>{
   s.vertexShader=varying+'attribute vec4 homeType;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     home=homeType;
     float w=length(instanceMatrix[0].xyz),d=length(instanceMatrix[2].xyz);
     float major=home.y<0.||((d>w)==(abs(normal.x)>.5))?1.:0.;
     float count=major>.5?abs(home.y):max(1.,min(w,d)/3.4);
     home.y=homeType.y<0.?-count:count;
     homePosition=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
     homeNormal=normalize(mat3(instanceMatrix)*normal).xz;
     wallUV=vec4(uv.x*count,uv.y*home.z,major,normal.y);
   `)
   s.fragmentShader=varying+paint+s.fragmentShader.replace('#include <color_fragment>',
     '#include <color_fragment>\n diffuseColor.rgb=paintHome();')
 }
 return mat
}

// Each profile is swept once, not rebuilt per storey. UV follows the returns.
function extrusion(curve){
 const p=[],uv=[]
 const v=(i,h)=>{
   const [x,z]=curve[i]
   p.push(x,h,z)
   uv.push((i/(curve.length-1)*.32+(x+.5)*.68),h)
 }
 for(let i=1;i<curve.length;i++){
   v(i-1,0);v(i,0);v(i,1);v(i-1,0);v(i,1);v(i-1,1)
 }
 for(let i=2;i<curve.length;i++){
   v(0,1);v(i-1,1);v(i,1)
   v(0,0);v(i,0);v(i-1,0)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.computeVertexNormals()
 return g
}
// On the slate roof, each dormer has a recessed sash, sloping cheeks and a
// short projecting gable. The bottom of the cheeks disappears into the roof.
function dormer(){
 const p=[],rgb=[]
 function face(col,a,b,c,d){
   const tint=new T.Color(col)
   for(const v of d?[a,b,c,a,c,d]:[a,b,c]){
     p.push(...v)
     rgb.push(tint.r,tint.g,tint.b)
   }
 }
 const ivory=0xf8eedc,slate=0x45454a
 const rect=(x0,y0,x1,y1,z,tone)=>face(tone,[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z])
 rect(-.86,-.1,.86,1.33,0,ivory)
 face(ivory,[-.86,1.33,0],[.86,1.33,0],[0,1.82,0])
 for(const k of [-1,1]){
    rect(k*.37-.31,.165,k*.37+.31,1.18,.028,0x455663)
    const x=k*.86
    face(0xb7af9f,[x,-.1,0],[x,-.1,-2.84],[x,1.32,-2.84],[x,1.32,0])
    face(slate,[k,1.32,.15],[k,1.32,-2.84],[0,1.88,-3.87],[0,1.88,.15])
    face(0xeae2d7,[k,1.22,.15],[k,1.32,.15],[0,1.88,.15],[0,1.78,.15])
 }
 rect(-.76,.86,.76,.918,.04,ivory)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.computeVertexNormals()
 return g
}

function attach(parent,geometry,parts,label,material,near=false){
 if(!parts.length)return
 const m=new T.InstancedMesh(geometry,material,parts.length)
 m.name=parent.name+' · '+label
 const attr=[]
 parts.forEach(([matrix,color,data],i)=>{
    m.setMatrixAt(i,matrix)
    if(color!==null)m.setColorAt(i,new T.Color(color))
    if(Array.isArray(data))attr.push(...data)
 })
 if(attr.length)geometry.setAttribute('homeType',new T.InstancedBufferAttribute(new Float32Array(attr),4))
 m.receiveShadow=true
 m.computeBoundingSphere()
 if(near)trimDistance(m,parts,178)
 parent.add(m)
}
const styleByArea={one:ONE,luxin:LUXIN,silicon:SILICON,forest:FOREST}
const profiles={
 square:[[-.5,0],[-.5,1],[.5,1],[.5,0]],
 angled:[[-.5,0],[-.37,1],[.37,1],[.5,0]],
 bow:Array.from({length:11},(_,i)=>[-.5*Math.cos(i*Math.PI/10),Math.sin(i*Math.PI/10)])
}
export function addHousing(parent,key,rows){
 if(!styleByArea[key]&&key!=='taoyuan')return
 const blocks=[],caps=[],close=[],stacks={square:[],angled:[],bow:[]},styles=[]
 const material=parent.material=cladding()
 for(const [index,b] of rows.entries()){
    const style=key==='taoyuan'?(b.id.startsWith('A')?A:b.id.startsWith('C')?C:b.id.startsWith('幼儿园')?NURSERY:B):styleByArea[key]
    const [trim,shadow,roof,wall]=finish[style]
    const turned=b.d>b.w,yaw=turned?Math.PI/2:0
    const w=Math.max(b.w,b.d),d=Math.min(b.w,b.d)
    const {base,top}=b,H=top-base,mid=(base+top)/2
    const seed=((index*31+13)%83)/83,f=b.f-(style===FOREST?1:0),step=H/f
    const count=style===ONE?Math.max(2,Math.round(w/8.35)):style===B?4*Math.max(2,Math.round(w/14)):2*Math.max(2,Math.round(w/6.95))
    const unit=w/count
    const type=[style,count,f,seed]
    styles.push(...type)
    const matrix=(u,y,v,dx,dy,dz,spin=0)=>new T.Matrix4().makeRotationY(yaw+spin)
      .scale(new T.Vector3(dx,dy,dz)).setPosition(b.x+(turned?v:u),y,b.z+(turned?-u:v))
    const box=(x,y,z,sx,sy,sz,color,group=blocks)=>group.push([matrix(x,y,z,sx,sy,sz),color,b])
    const ring=(y,h,tint,lip=.16,group=blocks)=>box(0,y,0,w+2*lip,h,d+2*lip,tint,group)
    const band=(i,h,tint,lip)=>ring(base+i*step,h,tint,lip)
    const cottage=style===FOREST,tall=f>5
    const one=style===ONE,lux=style===LUXIN,classic=style===B,terra=style===C,old=style===SILICON
    const units=classic?count/4:Math.max(1,Math.round(w/(old||cottage?19:27)))
    ring(base+.27,.54,shadow,.12)
    ring(top-.18,.31,shadow,.31)
    ring(top-.02,.16,cottage?roof:trim,cottage?.56:.41)
    if(!cottage){
       // An inset gravel plane and a low parapet leave a visible rim.
       box(0,top+.08,0,w-.52,.1,d-.55,roof)
       for(const side of [-1,1]){
          box(0,top+.23,side*(d/2-.10),w,.42,.20,wall)
          box(side*(w/2-.1),top+.23,0,.2,.42,d-.3,wall)
       }
       for(let u=0;u<units;u++){
          const x=w*((u+.5)/units-.5)
          const head=tall?(terra?2.65:2.13):1.03
          const cw=classic?4.8:Math.min(w*.48,tall?7.85:4.27)
          box(x,top+head*.49,-1.72,cw,head,4.52,lux?trim:wall)
          box(x,top+head,-1.72,cw+.48,.21,5.03,shadow)
          box(x,top+head*.62,.58,cw*.72,head*.42,.17,0x4c5051)
          if(old||classic){
             box(x+cw*.73,top+.53,1.69,1.64,.89,1.9,0xb4a89a)
             box(x+cw*.73,top+1.04,1.69,1.78,.16,2,roof)
          }
       }
    }
    if(lux&&tall){
       band(2,.42,shadow,.28)
       band(f-3,.42,trim,.31)
       for(let j=4;j<f-3;j+=4){
          band(j,.16,trim,.2)
          band(j+.135,.085,trim,.18)
       }
    }
    if(classic)band(2,.32,shadow,.39)
    if(style===A){
       band(1,.39,shadow,.24)
       band(f-1,.31,trim,.32)
       if(b.d>b.w){
          // Return windows on the two narrow tower ends.
          for(const sign of [-1,1])for(const side of [-1,1]){
             box(sign*(w/2+.28),mid,side*d*.267,1.12,H,3.42,wall)
             box(sign*(w/2+.864),mid,side*d*.267,.11,H-.6,2.87,0x475764)
             for(let j=1;j<f;j++)box(sign*(w/2+.91),base+step*j,side*d*.267,.18,.58,3.14,trim)
          }
          box(0,top+1.57,0,w*.63,3.11,d*.54,wall)
          box(0,top+3.21,0,w*.67,.24,d*.57,trim)
       }
    }
    if(terra){
       band(1,.34,trim,.36)
       band(f-1,.26,trim,.25)
       for(const edge of [-1,1])for(const gap of [0,.54]){
          box(edge*(w/2-.41-gap),mid,0,.26,H,d+.66,trim)
       }
    }
    if(old){
       band(1,.27,trim,.26)
       for(let j=2;j<f;j++)band(j,.16,trim,.14)
    }
    for(const sign of [-1,1]){
       const z=d/2,spin=sign<0?Math.PI:0
       const face=(x,y,dz,dx,dy,depth,color,batch)=>box(x,y,sign*(z+dz),dx,dy,depth,color,batch)
       if(classic){
          // Deep cores on the garden side. Slimmer brick piers and louvers
          // on the street face. Use the same four-window pitch as the shader.
          for(let j=0;j<units;j++){
             const x=unit*((j+.5)*4-count/2)
             const dx=sign===1?1.38:2.14
             face(x,mid,.21,dx,H,.48,0x553d32)
             for(const side of [-1,1]){
               face(x+side*(dx/2+.035),mid,.31,.18,H,.78,trim)
               face(x+side*dx*.25,mid,.47,dx*.44,H,.085,0x695046)
             }
             for(let k=1;k<f;k++)face(x,base+k*step,.53,dx,.107,.22,trim,close)
             if(sign<0){
                face(x,mid,1.01,dx+.48,H,2.06,wall)
                face(x,top+.53,.23,dx+.68,1.09,4.03,wall)
                face(x,top+1.12,.22,dx+1,.13,4.54,shadow)
                face(x,mid,2.09,1.31,H-.46,.08,0x473a37)
                for(let k=1;k<f;k++)face(x,base+step*k,2.15,1.17,1.46,.075,0x3b4c53)
             }
          }
          for(let j=0;j<units;j+=2){
            const x=unit*((j+1)*4-count/2)
            face(x,base+2.84,.41,3.9,5.6,1.21,0x584b47)
            face(x,base+1.42,1.07,2.52,2.84,.13,0x273438)
            face(x,base+3.03,1.14,4.72,.29,1.97,shadow)
            face(x,base+5.69,.74,4.04,.47,1.72,trim)
            for(let r=0;r<3;r++)for(let q=0;q<4;q++)
              face(x+(q-1.5)*.83,base+3.59+r*.72,1.05,.748,.637,.12,
                [0x485763,0xa87c57,0x835d42,0x49494a][(q*3+r*r+j)%4],close)
          }
       }else{
       // Paired stone piers and lobby doors. Projected glazing stops above entry.
       face(0,base+1.39,.125,3.72,2.78,.34,shadow)
       face(0,base+1.29,.329,2.21,2.57,.092,0x283947)
       face(0,base+2.74,.73,4.61,.24,1.94,trim)
       face(0,base+2.91,.73,4.71,.122,2.03,shadow)
       for(const s of [-1,1])face(s*1.67,base+1.3,.63,.36,2.61,.84,wall,close)
       face(0,base+1.24,.405,.085,2.48,.087,trim,close)
       }
       if(one){
          for(let i=0;i<=count;i++){
             const x=unit*(i-count/2),end=i===0||i===count
             const depth=end?.54:i%2===0?.41:.31
             face(x,mid,depth/2-.03,end?.54:.38,H,depth+.06,trim)
             if(!end)face(x,mid,depth+.021,.047,H,.062,shadow,close)
          }
          // Raised stone sills and dark reveals. Give the piers a little more
          // depth so that only the sills break at each floor.
          for(let j=0;j<f;j++){
             face(0,base+(j+.12)*step,.064,w-.21,.234,.39,trim)
             face(0,base+(j+.057)*step,.053,w-.28,.051,.308,shadow,close)
          }
       }
       if((terra||lux)&&tall){
          const lift=terra?2.58:1.28
          for(let j=0;j<units;j++){
             const x=w*((j+.5)/units-.5),span=Math.min(13,w/units*.62)
             const tint=trim
             face(x,top+lift,-.78,span+.6,.48,.69,tint)
             for(const s of [-1,1])face(x+s*span/2,top+lift/2,-.78,.55,lift,.62,tint)
             if(lux)face(x,top+lift/2,-.85,span,lift-.26,.46,wall)
             if(terra)for(let p=-2;p<=2;p++)face(x+p*span/6,top+lift/2,-.78,.16,lift,.27,tint,close)
          }
       }
       if(one||style===NURSERY)continue
       for(let i=0;i<count;i++){
          const x=unit*(i+.5-count/2),k=Math.min(i,count-i-1)
          const edge=k===0
          if(cottage&&i%2===0){
             caps.push([matrix(x,top+.471,sign*(z-1.07),1,1,1,spin),null])
          }
          const bow=cottage&&sign>0
          const project=lux?k%4===1:classic?k%4===1:terra?edge||k%4===2:
             old?(k%4===1||k%4===2):bow?(k%5===1||k%5===2):k%4===1
          if(project){
             const depth=bow?1.14:terra?1.01:old?.898:lux?.653:1.08
             const width=unit*(bow?.91:old?.94:terra&&edge?.882:lux?.747:.91)
             const first=old||Math.abs(x)<3?1:0
             const profile=bow?'bow':terra?'angled':'square'
             const data=[style,-1,f-first,seed+(i%3)*.021]
             stacks[profile].push([matrix(x,base+step*first,sign*(z-.026),width,H-step*first,depth,spin),null,data])
             if(!bow){
                face(x,top-.065,depth*.48,width+.17,.22,depth+.22,trim)
                face(x,base+step*first+.068,depth*.48,width+.09,.2,depth+.13,shadow)
             }
             if(terra||classic||lux){
                const pier=terra?.235:classic?.174:.29
                for(const side of [-1,1]){
                   const u=x+side*(width/2+.031)
                   if(lux){
                      face(u,mid-step*1.5,.23,pier,H-step*3,.74,wall)
                      face(u,top-step*1.5,.23,pier,step*3,.74,trim)
                   }else face(u,mid,.19,pier,H,.63,trim)
                }
             }
          }else if(lux&&k%4===3){
             face(x+unit*.41,mid,.109,.28,H,.44,shadow)
          }else if(old||terra){
             for(let j=1+(i%2);j<f;j+=old?2:3){
                const tint=old?0xe8e6dc:0xcdc7b9
                face(x+unit*.31,base+step*(j+.136),.19,.81,.482,.451,tint,close)
                face(x+unit*.31,base+step*(j+.136),.432,.569,.327,.042,0x858780,close)
             }
          }
       }
    }
 }
 parent.geometry.setAttribute('homeType',new T.InstancedBufferAttribute(new Float32Array(styles),4))
 const stone=new T.MeshLambertMaterial()
 attach(parent,new T.BoxGeometry(),blocks,'屋顶与檐线',stone)
 for(const profile in stacks)if(stacks[profile].length)
    attach(parent,extrusion(profiles[profile]),stacks[profile],'凸窗与阳台 · '+profile,material)
 if(caps.length)attach(parent,dormer(),caps,'老虎窗',new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
 attach(parent,new T.BoxGeometry(),close,'百叶与门廊',stone,true)
}

