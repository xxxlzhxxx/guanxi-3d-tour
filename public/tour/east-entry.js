import * as T from 'three'
import {axis,floor,atelier,materials,finish,loft,rounded} from './entry-craft.js?v=2'
import {reflectingPool} from './gate-fountain.js?v=2403'

const ink=0x332927,seal=0x5a402f,gold=0xeac283,light=0xffe5ad,cream=0xe1d7c7
const sides=[-1,1],rightAngle=Math.PI/2

export function entryLawn(){
 const grass=finish('东门草坪',0,.93,`
          vec2 p=P.xz;
          float herbs=bands(p*2.2),blade=mineral(p*vec2(120.,52.));
          float shade=.51+.36*herbs+.26*blade;
          float poolDist=length(vec2(max(abs(p.y)-11.,0.),p.x-163.));
          shade*=.62+.38*smoothstep(2.1,3.28,poolDist);
          diffuseColor.rgb=mix(vec3(.064,.106,.035),vec3(.229,.273,.078),herbs)*shade;
       `)
 grass.vertexColors=false;grass.side=T.DoubleSide
 return grass
}

// Remove the previous folded panels but keep the framed painting and
// garden doors sharing their materials. No mutation of shared glTF buffers.
function retire(root){
 const old=[]
 let water
 root.traverse(o=>{
    if(!o.isMesh)return
    const name=o.name,m=o.material.name
    if(name.startsWith('东主门｜街道侧')&&m==='门庭浅灰花岗岩'){
       // Keep the outer wing footings, discard the obsolete inner plinths.
       const g=o.geometry,ids=[]
       for(let i=0;i<g.index.count;i+=3){
          const a=g.index.getX(i)
          if(Math.abs(g.attributes.position.getZ(a)-axis)>6.2)ids.push(a,g.index.getX(i+1),g.index.getX(i+2))
       }
       o.geometry=g.clone().setIndex(ids)
    }else if(name.startsWith('东门瑞狮')&&m==='瑞狮青白石'){
       o.material=o.material.clone()
       o.material.color.setHex(0xf5efde)
       o.material.emissive.setRGB(.073,.068,.059)
    }else if(name.startsWith('东门外｜G1绿化带')&&m==='草坪'){
       o.material=entryLawn()
    }else if(name.startsWith('东门外｜入口广场')){
       const path=finish('门前米色步道',.025,.74,`
          vec2 q=P.xz/vec2(.51,.36);
          vec2 span=max(fwidth(q),.001);
          vec2 d=abs(fract(q+.5)-.5);
          vec2 gap=(1.-smoothstep(vec2(.002),.015+span*.62,d))*min(vec2(1.),.021/span);
          float joint=max(gap.x,gap.y);
          float grain=bands(q*24.);
          diffuseColor.rgb*=(.92+.14*grain+.04*grainHash(floor(q)))*(1.-.41*joint);
       `)
       path.color.setHex(m==='园路深边石'?0xb59e81:m==='园路暖白石板'?0xf2e1c8:0xe6cdae)
       path.vertexColors=false;path.side=T.DoubleSide
       o.material=path
    }else if(name.startsWith('东门｜实拍石雕')){
       o.material=o.material.clone()
       o.material.color.multiplyScalar(1.52)
       o.material.emissive.setRGB(.085,.08,.074)
    }else if(name.startsWith('东主门｜迎宾前庭')){
       if(m==='浅水')water=o.material
       old.push(o)
    }else if(name.startsWith('东门外｜起伏冬青')||o.userData.fountain_role||/^东门外｜泉壁|^东主门｜观玺门匾/.test(name)){
       old.push(o)
    }else if(name.startsWith('东主门｜街道侧')&&['门庭米金饰面','香槟压边'].includes(m)){
       old.push(o)
    }else if(name.startsWith('东主门｜门厅内装')){
       if(['东门古铜门扇','屋面深铜','檐下灯带','运动木地板'].includes(m))old.push(o)
       if(['古铜阴角','香槟压边'].includes(m)){
          const g=o.geometry,ids=[]
          for(let i=0;i<g.index.count;i+=3){
             const a=g.index.getX(i)
             if(g.attributes.position.getX(a)<142)ids.push(a,g.index.getX(i+1),g.index.getX(i+2))
          }
          o.geometry=g.clone().setIndex(ids)
       }
    }
 })
 for(const o of old)o.removeFromParent()
 return water
}

// Baked high-resolution sign face, with gold leaf, two vertical maker marks,
// vermilion chop and a fine wave border. The frame and finials are solid metal.
function plaque(root){
 if(typeof document==='undefined')return
 const c=document.createElement('canvas')
 c.width=2048;c.height=432
 const b=c.getContext('2d')
 const wash=b.createLinearGradient(0,0,0,432)
 ;['#372c28','#51423b','#483931','#322620'].forEach((v,i)=>wash.addColorStop(i/3,v))
 b.fillStyle=wash;b.fillRect(0,0,2048,432)
 b.strokeStyle='#dbaf69';b.lineWidth=5;b.strokeRect(12,12,2024,408)
 b.lineWidth=3;b.strokeRect(34,34,1980,364)
 b.strokeStyle='#bb914f';b.lineWidth=1.4
 for(const y of [32,418])for(let x=21;x<2048;x+=36)for(let r=5;r<=18;r+=4){
    b.beginPath();b.arc(x,y,r,Math.PI,2*Math.PI);b.stroke()
 }
 const leaf=b.createLinearGradient(0,75,0,345)
 leaf.addColorStop(0,'#f4ce78');leaf.addColorStop(.44,'#ffdf94');leaf.addColorStop(1,'#d19542')
 function letter(ch,x,y,size){
    b.font='600 '+size+'px STKaiti, KaiTi, "Kaiti SC", "Songti SC", STSong, serif'
    b.textAlign='center';b.textBaseline='middle'
    b.shadowColor='#130f0b';b.shadowBlur=6;b.shadowOffsetY=6;b.shadowOffsetX=3
    b.fillStyle=leaf;b.fillText(ch,x,y);b.shadowColor='transparent'
 }
 letter('观',823,230,267);letter('玺',1230,230,267)
 for(const [i,ch] of [...'建发越秀'].entries())letter(ch,409+67*(i>>1),191+67*(i%2),61)
 b.lineWidth=7;b.strokeStyle='#a7452c';b.strokeRect(1530,247,67,66)
 b.font='bold 57px serif';b.fillStyle='#a7452c';b.fillText('玺',1563,283)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const face=new T.Mesh(new T.PlaneGeometry(4.38,.924),new T.MeshBasicMaterial({map,toneMapped:false}))
 face.rotation.y=rightAngle;face.position.set(147.804,floor+6.119,axis)
 face.name='观玺｜描金门匾';root.add(face)
}

// Two narrow leaves in each side portal. Hinge coordinates are in site metres,
// so the glass, pull bars and gilded frames all rotate around the same jamb.
export function sideDoors(group){
 const leaves=group.children.filter(o=>o.userData.hinge)
 const screens=group.children.filter(o=>o.userData.screen)
 return (eye,dt,walking)=>{
    let active=false
    for(const leaf of leaves){
       const {side,end}=leaf.userData.hinge
       const x=Math.abs(eye.x-147.05),u=Math.abs(eye.z-axis-side*4.27)
       const near=walking&&eye.y<floor+3.3&&x<3.9&&u<2.15
       // At running speed the pedestrian can cover the full approach in
       // a few frames. Always clear the passage before crossing the sill.
       const open=near?-side*end*1.54:0
       const next=near&&x<1.62?open:T.MathUtils.damp(leaf.rotation.y,open,9,dt)
       leaf.rotation.y=Math.abs(next-open)<.001?open:next
       if(leaf.rotation.y!==open)active=true
    }
    for(const screen of screens){
       const side=screen.userData.screen,dx=Math.abs(eye.x-147.05)
       const slide=walking&&eye.y<floor+3.3&&dx<3.5&&Math.abs(eye.z-axis-side*7.77)<1.55?side*1.72:0
       const next=slide&&dx<1.1?slide:T.MathUtils.damp(screen.position.z,slide,8,dt)
       screen.position.z=Math.abs(next-slide)<.001?slide:next
       if(screen.position.z!==slide)active=true
    }
    return active
 }
}

function sidePair(root,m,s){
 const {bronze,gilt}=m
 const pane=finish('茶晶夹丝玻璃',.1,.23,`
    vec2 uv=P.zy*vec2(58.,47.);
    vec2 thread=smoothstep(vec2(.83),vec2(.995),cos(uv*6.283));
    diffuseColor.rgb*=1.+.16*dot(thread,1.-smoothstep(vec2(.18),vec2(.46),fwidth(uv)));
 `,`outgoingLight+=vec3(.112,.086,.046)*(.46+.54*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.));`)
 Object.assign(pane,{transparent:true,opacity:.47,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
 const cx=147.05
 for(const end of sides){
    const u=4.27+end*1.12
    const {box,finish:flush}=atelier(root,'观玺｜'+(s<0?'北':'南')+'侧对开门'+(end<0?'内扇':'外扇'))
    const mid=s*(u-end*.557),tip=s*(u-end*1.071)
    box(pane,0xa58962,cx,2.79,mid,.028,5.25,1.01)
    for(const j of [0,1]){
       const z=s*(u-end*(.032+j*1.038))
       box(bronze,0x674b36,cx,2.78,z,.091,5.44,.067)
       for(const t of sides)box(gilt,0xbb9969,cx+t*.047,2.78,z,.009,5.425,.014)
    }
    for(const h of [.119,5.454]){
       box(bronze,seal,cx,h,mid,.095,.139,1.109)
       box(gilt,0xb49368,cx+.05,h,mid,.01,.018,1.109)
    }
    for(const t of sides){
       const z=tip+s*end*.04
       for(const h of [.86,1.97]){
          box(bronze,seal,cx+t*.083,h,z,.135,.073,.064)
          box(gilt,gold,cx+t*.149,h,z,.06,.107,.062)
       }
       box(gilt,light,cx+t*.148,1.412,z,.049,1.046,.057)
       box(m.lamp,0xfff3cb,cx+t*.175,1.412,z,.007,1.026,.037)
    }
    const first=root.children.length
    flush()
    for(const leaf of root.children.slice(first)){
       leaf.position.set(cx,floor,axis+s*u)
       leaf.geometry.translate(-cx,-floor,-axis-s*u)
       leaf.userData.hinge={side:s,end}
    }
 }
}

function portal(root,m){
 const {box,orb,finish:flush}=atelier(root,'观玺｜大门')
 const {bronze,gilt,ivory}=m
 const bronzeSkin=finish('缎面古铜',.57,.34,`
    float u=abs(P.z);
    float brushed=bands(vec2(u*128.,P.y*2.2));
    diffuseColor.rgb*=.87+.25*brushed;
 `,`
    vec3 V=normalize(vViewPosition);
    vec3 ray=inverseTransformDirection(reflect(-V,normal),viewMatrix);
    float field=sin(11.*ray.z+u*.38)+.52*cos(18.*ray.z+1.);
    float ribbon=pow(max(.0,.57+.26*field),3.);
    float strip=.34+.66*smoothstep(-.6,.42,ray.y);
    float high=exp(-pow(abs(P.y-2.15)*.69,2.));
    float fin=cos((u-.021)*27.378);
    float highlight=(.025+.16*ribbon)*strip*high*(.93+.15*fin);
    float rim=exp(-3.4*min(abs(P.y-5.46),abs(P.y-.11)));
    float daylight=smoothstep(.0,1.,ray.x);
    outgoingLight*=.65-.27*rim;
    outgoingLight+=diffuseColor.rgb*vec3(.25,.22,.19)
      +highlight*vec3(.88,.96,1.09)*mix(.28,1.,daylight)
      +vec3(.026,.012,.004)*smoothstep(3.6,5.64,P.y);
 `)
 const silk=finish('米金对纹石',.075,.28,`
    vec2 q=vec2(abs(P.z)-4.6,abs(mod(P.y,2.7)-1.35));
    float v=bands(q*vec2(.88,1.28)+P.x*.08),u=bands(q*5.+v);
    float stream=q.x+.69*q.y+1.94*v+.36*u;
    float a=bands(vec2(stream*8.,q.y*1.9));
    float line=pow(max(0.,sin(stream*41.+3.*a)),6.);
    diffuseColor.rgb*=.67+.51*a+.22*u;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.35,.192,.093),.38*line+.56*smoothstep(.42,.72,a));
 `,'outgoingLight+=diffuseColor.rgb*.15;')
 const dark=0x211b1b,rib=0xb28c64
 for(const s of sides){
    box(bronzeSkin,0x694f41,147.048,2.772,1.512*s,.198,5.50,3.013)
    for(const t of sides){
       const x=147.048+.114*t
       for(const u of [.056,2.968]){
          box(bronze,dark,x,2.772,s*u,.047,5.52,.095)
          box(gilt,rib,x+t*.024,2.772,s*(u+(u<1?.043:-.043)),.016,5.48,.011)
       }
       for(const h of [.087,5.462]){
          box(bronze,ink,x,h,s*1.51,.052,.137,3.016)
          box(gilt,rib,x+t*.028,h+(h<1?.06:-.06),s*1.51,.012,.012,2.90)
       }
    }
    for(const u of [3.062,5.47])box(bronze,ink,147.06,2.806,s*u,.24,5.612,.109)
    sidePair(root,m,s)
    // Pale patterned screens slide clear of the existing outer approaches.
    const panel=atelier(root,'观玺｜花格侧屏')
    const porcelain=finish('米白花格',.06,.64,`
       vec2 uv=vec2(P.z+P.y,P.z-P.y)*5.45;
       vec2 t=abs(fract(uv)-.5);
       float line=smoothstep(.40,.49,max(t.x,t.y));
       diffuseColor.rgb*=1.-.32*line*(1.-smoothstep(.12,.55,length(fwidth(uv))));
    `,`outgoingLight+=vec3(.124,.115,.094);`)
    panel.box(porcelain,0xf4eee3,147.04,2.762,s*7.77,.073,5.5,1.66)
    const start=root.children.length
    panel.finish()
    root.children[start].userData.screen=s
    for(const u of [6.92,8.62,9.26]){
       box(bronze,seal,147.061,3.38,s*u,.109,6.769,.072)
       box(gilt,rib,147.119,3.36,s*u,.014,6.68,.017)
    }
    for(const [u,w] of [[8.945,.63]]){
       box(porcelain,0xf3eee3,147.132,2.76,s*u,.039,5.51,w)
       box(bronze,ink,147.051,.067,s*u,.121,.109,w)
    }
    box(bronze,ink,147.051,5.54,s*8.09,.13,.11,2.35)
    box(bronze,ink,147.051,6.712,s*8.09,.14,.093,2.35)
    box(porcelain,0xf3eee3,147.051,6.14,s*8.09,.035,1.14,2.35)
    // Bookmatched stone cheeks set forward of the glass jamb.
    box(silk,0xf8e7c9,147.17,3.42,s*6.19,1.19,6.89,1.37)
    for(const u of [5.54,6.84])box(bronze,seal,147.783,3.39,u*s,.044,6.79,.038)
    for(let j=1;j<5;j++)box(bronze,0x9d815c,147.766,j*1.35,6.19*s,.012,.009,1.41)
    for(const h of [1.16,5.73]){
       box(bronze,seal,147.788,h,s*6.19,.05,.026,1.44)
       for(const t of [-1,0,1])orb(gilt,0xe0bc84,147.828,h-.038*Math.abs(t),s*6.19+t*.071,.029,.121,.061,t*.49)
    }
    for(const base of [0,5.79])for(let j=0;j<21;j++)box(ivory,0xb9a689,147.772,base+j*.044,s*6.19,.015,.011,1.39)
    box(bronze,seal,147.2,.057,s*6.19,1.20,.119,1.53)
 }
 // Return walls follow the two ends of the raised garden slab.
 for(const [z1,z2] of [[-40.,-22.583],[17.464,37.]]){
    const center=(z1+z2)*.5-axis,len=z2-z1
    box(bronze,seal,152.77,4.924,center,.65,.19,len+.34)
    box(gilt,0xc69d68,153.096,4.857,center,.02,.025,len+.35)
    box(bronze,0x544d49,152.97,.109,center,.14,.284,len)
    const middle=(z1<0?z2-4.6:z1+4.6)-axis
    box(silk,0x997e61,152.99,2.52,middle,.105,4.56,2.9)
    for(const d of [-1.46,1.46])box(bronze,seal,153.05,2.52,middle+d,.042,4.61,.057)
    const side=z1<0?z2:z1
    box(bronze,seal,150.33,4.924,side-axis,5.05,.19,.46)
 }
 // Placed clear of the old lintel, in the shadow of a deep, ribbed soffit.
 box(bronze,0x483630,147.126,6.15,0,.625,1.31,11.03)
 box(ivory,cream,146.798,6.052,0,.038,.94,10.99)
 box(bronze,seal,146.769,5.842,0,.027,.018,11.06)
 box(bronze,ink,147.405,5.552,0,.32,.095,11.06)
 box(gilt,0xb89868,147.574,5.555,0,.018,.023,11.03)
 box(bronze,ink,147.613,6.12,0,.374,.99,4.51)
 for(const t of sides){
    box(gilt,0xeac484,147.8,6.12,t*2.218,.056,.984,.056)
    box(gilt,0xd9b477,147.795,6.12+t*.473,0,.034,.032,4.41)
    orb(gilt,gold,147.839,5.656,t*1.59,.029,.067,.064)
 }
 for(let i=0;i<8;i++){
    const x=146.906+i*.277
    box(bronze,0x644e44,x,6.819,0,.274,.135,29.4)
    box(bronze,ink,x+.137,6.745,0,.02,.053,29.46)
 }
 for(const u of [-13,-9.1,-4.46,0,4.46,9.1,13])box(bronze,ink,147.9,6.712,u,2.24,.083,.078)
 flush()
 plaque(root)
 doorInlays(root,m)
}

function doorInlays(root,m){
 const {put,box,line,finish:flush}=atelier(root,'观玺｜铜门花饰')
 const flower=new T.Shape()
 flower.moveTo(-.008,.037);flower.lineTo(.008,.037);flower.lineTo(.013,.026)
 flower.lineTo(.009,.014);flower.lineTo(0,.006);flower.lineTo(-.009,.014);flower.lineTo(-.013,.026);flower.closePath()
 const petal=new T.ExtrudeGeometry(flower,{depth:.004,bevelSegments:1,bevelSize:.0014,bevelThickness:.0017})
 const rows=[1.005,1.905,2.805,3.705,4.605]
 for(const t of sides)for(const s of sides){
    const x=147.048+t*.104
    for(const h of rows){
       box(m.bronze,ink,x,h,1.506*s,.011,.022,2.85)
       box(m.gilt,0xad865f,x+.007*t,h,1.506*s,.009,.010,2.85)
    }
    for(let i=1;i<=12;i++){
       const u=(.021+i*.2295)*s
       box(m.bronze,ink,x,2.77,u,.011,5.22,.018)
       box(m.gilt,0xc09a70,x+.008*t,2.77,u+.004,.014,5.22,.009)
       for(const h of rows)for(let k=0;k<4;k++){
          const a=k*rightAngle
          put(petal,m.gilt,0xe0bb83,x+t*.015,h,u,1.50,1.54,1,a,t*rightAngle)
          put(petal,m.bronze,0x5d4739,x+t*.022,h,u,1.06,1.29,1,a,t*rightAngle)
       }
    }
 }
 // Split jade push plates. The ogee pulls away from the centre stile and
 // returns to it above and below the grip.
 for(const s of sides){
    const path=[[.061,.16],[.061,.59],[.071,.688],[.122,.747],[.31,.77],[.397,.85],
      [.418,1.08],[.418,1.77],[.395,2.028],[.31,2.095],[.133,2.119],[.071,2.157],[.061,2.275],[.061,5.393]]
    for(const [x,r,material,c] of [[147.211,.062,m.bronze,0x261e1c],[147.269,.009,m.gilt,0xc39868]]){
       line(material,c,path.map(([u,h])=>[x,h,u*s]),r)
    }
    box(m.bronze,ink,147.174,1.434,s*.186,.043,1.199,.372)
    const frame=new T.Shape()
    frame.moveTo(.012,-.49);frame.lineTo(.196,-.49)
    frame.quadraticCurveTo(.226,-.485,.226,-.432);frame.quadraticCurveTo(.304,-.432,.304,-.355)
    frame.lineTo(.304,.355);frame.quadraticCurveTo(.304,.432,.226,.432)
    frame.quadraticCurveTo(.226,.485,.196,.49);frame.lineTo(.012,.49);frame.closePath()
    const inset=new T.ExtrudeGeometry(frame,{depth:.038,bevelThickness:.01,bevelSize:.006,bevelSegments:3,curveSegments:6})
    for(const [k,w,c,mat] of [[0,1.1,ink,m.bronze],[1,1.02,gold,m.gilt],[2,.98,0xefe6d2,m.jade],
       [3,.764,seal,m.bronze],[4,.709,gold,m.gilt],[5,.676,0xe8e3d8,m.jade]]){
       put(inset,mat,c,147.19+k*.031,1.442,0,-s*w,w,1,0,rightAngle)
    }
 }
 flush()
}

function hall(root,m){
 const {box,orb,put,finish:flush}=atelier(root,'观玺｜门厅')
 const {jade,bronze,gilt,lamp}=m
 const fluting=new T.CylinderGeometry(.078,.078,6.429,20)
 const top=finish('香槟穹顶',.3,.4,'',`
    float edge=min(3.52-abs(P.x-142.49),10.62-abs(P.z));
    float slot=abs(abs(P.x-142.49)-1.13);
    vec2 q=vec2(abs(abs(P.x-142.49)-2.38),mod(P.z+1.24,2.48)-1.24);
    float spots=exp(-17.*dot(q,q));
    outgoingLight+=vec3(1.,.472,.122)*(.92*exp(-abs(edge)*5.)+.26*exp(-slot*5.))
       +spots*vec3(.28,.16,.055)+vec3(.151,.080,.031);
 `)
 const wall=finish('奶油洞石',.04,.49,'',`
    float d=min(P.y,6.48-P.y);
    float cove=abs(P.y-4.77);
    float side=exp(-2.*abs(abs(P.x-142.49)-3.91));
    float corner=exp(-2.*abs(abs(P.z)-14.36));
    float ceiling=exp(-11.*cove);
    float margin=min(abs(abs(P.x-142.49)-3.55),abs(abs(abs(P.z)-12.435)-1.855));
    outgoingLight*=.94-.31*max(corner,side)-.23*min(corner,side);
    outgoingLight+=vec3(.079,.064,.044)+vec3(.68,.34,.128)*exp(-abs(d)*4.);
    outgoingLight+=vec3(.91,.49,.124)*ceiling*exp(-4.*margin);
 `)
 const polished=finish('星空绿石',.18,.23,`
    vec2 plane=P.xz;
    vec2 tile=fract(plane/1.36);
    vec2 d=min(tile,1.-tile);
    vec2 grainP=vec2(plane.x*.37,plane.y*1.58-plane.x*.78)+.25*floor(plane/1.36);
    float grain=bands(grainP);
    float v=grain+.22*bands(grainP*3.5)+.17*sin(plane.y*3.+plane.x);
    float streak=(1.-smoothstep(.005,.027,abs(v-.76)))*smoothstep(.32,.69,grain);
    diffuseColor.rgb*=.68+.60*grain;
    diffuseColor.rgb+=vec3(.17,.158,.136)*streak;
    diffuseColor.rgb*=.67+.33*smoothstep(.0,.002,min(d.x,d.y));
 `,`
    vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    vec2 hit=P.xz+ray.xz*6.6/max(.02,ray.y);
    float wall=min(abs(abs(hit.x-142.49)-3.52),abs(abs(hit.y)-10.62));
    float soft=exp(-wall*2.)*(1.-smoothstep(10.4,11.4,abs(hit.y)))*(1.-smoothstep(3.4,4.0,abs(hit.x-142.49)));
    outgoingLight+=vec3(.131,.072,.024)*soft+vec3(.073,.060,.039)*exp(-abs(abs(P.z)-13.8)*2.);
    float foot=length(vec2(max(abs(P.x-142.49)-1.47,0.),P.z-12.13));
    outgoingLight*=.29+.71*smoothstep(.32,.91,foot);
    float thresholdGlow=(1.-smoothstep(.0,.85,abs(abs(hit.y)-3.75)))*smoothstep(145.,151.,hit.x);
    outgoingLight+=vec3(.05,.072,.09)*thresholdGlow;
 `)
 box(polished,0x4d5655,142.47,-.006,0,9.23,.012,29.26)
 // Large luminous recess in the middle and lower ivory coffer at each end.
 box(wall,cream,142.47,6.821,0,9.63,.139,29.4)
 box(top,0xb78a60,142.49,6.668,0,7.09,.072,21.28)
 for(const t of sides){
    box(wall,cream,142.49+t*4.059,6.591,0,1.075,.32,21.45)
    box(lamp,0xffbc68,142.49+t*3.524,6.565,0,.037,.037,21.26)
    box(wall,cream,142.49,6.599,t*11.90,9.22,.32,2.60)
    box(lamp,0xffc471,142.49,6.575,t*10.594,7.05,.032,.052)
    box(bronze,0x45372c,142.49+t*1.13,6.588,0,.186,.118,21.20)
    for(let j=-3;j<=3;j++)box(gilt,0xb58c58,142.49+t*1.13+j*.024,6.532,0,.010,.013,21.19)
    for(let j=-4;j<=4;j++){
       for(const [d,k] of [[1.13,t>0?3:1],[2.38,2],[4.14,1]]){
          const h=d>4?6.428:d>2?6.627:6.523
          for(let a=0;a<k;a++){
             const z=j*2.48+(a-(k-1)*.5)*.201
             orb(bronze,ink,142.49+d*t,h,z,.065,.011,.065)
             orb(lamp,0xffedc8,142.49+d*t,h-.012,z,.044,.013,.044)
          }
       }
    }
    for(const x of [138.39,146.41])for(const u of [6.19,9.97]){
       for(let i=-2;i<=2;i++)put(fluting,jade,0x85988b,x,3.21,t*u+i*.122)
       const dir=x<142?1:-1
       box(bronze,ink,x+.119*dir,2.46,t*u,.107,.74,.083)
       box(lamp,0xffd599,x+.241*dir,2.71,t*u,.203,.20,.21)
       for(const dh of [-.112,.112])box(bronze,seal,x+.241*dir,2.71+dh,t*u,.238,.028,.235)
    }
    box(wall,cream,146.52,3.21,t*6.19,.17,6.43,1.35)
    box(wall,cream,142.49,3.19,t*14.466,8.62,6.4,.196)
    box(wall,cream,142.49,6.03,t*12.48,8.72,.747,3.95)
    box(wall,cream,142.49,5.28,t*12.48,8.72,1.014,4.07)
    for(const d of sides){
       box(wall,cream,142.49+4.143*d,2.54,t*12.36,.47,5.013,4.16)
       box(lamp,0xffd08d,142.49+3.892*d,.067,t*12.36,.042,.033,4.28)
       for(const h of [.124,1.23,3.61,4.21])box(bronze,seal,142.49+3.9*d,h,t*12.36,.022,.011,4.14)
    }
    for(const x of [138.93,146.06])box(lamp,0xffcc8b,x,4.769,t*12.44,.041,.026,3.85)
    for(const z of [10.58,14.29])box(lamp,0xffcc8b,142.495,4.768,z*t,7.17,.026,.043)
    for(const x of [140.59,144.39])for(const z of [11.27,13.35])for(let j=-1;j<=1;j++)orb(lamp,0xffe9bd,x+j*.16,4.767,z*t,.041,.014,.041)
 }
 for(let i=-4;i<=4;i++)box(bronze,0x775132,142.49,6.628,i*2.48+1.24,7.04,.011,.013)
 flush()
 reception(root,m,wall)
}

function reception(root,m,wall){
 const {box,orb,line,put,finish:flush}=atelier(root,'观玺｜礼宾')
 const {bronze,gilt,jade,ivory,lamp}=m
 const x=142.49
 const lining=finish('金箔',.42,.39,`
    diffuseColor.rgb*=.68+.57*bands(P.xy*44.);
 `,`
    float corner=abs(abs(P.x-142.49)-1.34);
    float shelf=min(abs(P.y-2.66),min(abs(P.y-2.08),abs(P.y-1.41)));
    float wall=step(13.86,P.z);
    float shine=exp(-.71*abs(P.y-3.25));
    outgoingLight+=vec3(.31,.16,.04)*(.12+.52*shine);
    outgoingLight*=.84-.36*wall*max(exp(-7.*corner),exp(-12.*shelf));
 `)
 box(bronze,ink,x,2.084,14.22,2.89,4.17,.37)
 box(lining,0xc19a60,x,2.058,14.011,2.66,4.06,.05)
 box(lamp,0xffcb76,x,4.015,13.967,2.60,.033,.027)
 for(const s of sides){
    box(wall,cream,x+s*1.817,2.14,14.004,.74,4.28,.73)
    box(bronze,ink,x+s*1.427,2.086,13.665,.074,4.17,.081)
    box(lamp,0xffb96f,x+s*2.205,2.182,14.203,.05,4.364,.038)
    const c=new T.Shape()
    c.moveTo(2.32,.71);c.lineTo(2.32,4.06);c.quadraticCurveTo(2.32,4.33,2.05,4.30)
    c.quadraticCurveTo(2.04,4.57,1.73,4.45);c.lineTo(1.73,3.98)
    c.quadraticCurveTo(2.025,4.08,2.048,3.779);c.lineTo(2.048,1.062)
    c.quadraticCurveTo(2.05,.725,2.32,.71)
    put(new T.ExtrudeGeometry(c,{depth:.055,bevelSize:.019,bevelThickness:.017,bevelSegments:4}),lining,0x967145,x,0,13.57,s)
    for(let j=0;j<3;j++)box(bronze,seal,x+s*(1.083+j*.117),2.41,13.57,.019,3.19,.02)
 }
 for(const h of [1.41,2.08,2.66])box(bronze,ink,x,h,13.763,2.822,.048,.463)
 box(gilt,0xe3bc6a,x,3.25,13.934,1.19,1.142,.059)
 for(const s of sides){
    put(new T.TorusGeometry(.258,.011,8,48),gilt,0xf2d58e,x+.123*s,3.03,13.722)
    for(let j=0;j<4;j++)box(j%2?jade:bronze,j%2?0xb9a271:0x3a4848,x+s*.549+j*.025,2.135+.061*j,13.72,.367,.059,.219)
 }
 box(bronze,ink,x,2.79,13.76,.624,.036,.122)
 line(gilt,0xe4b866,[[x-.45,2.38,13.71],[x-.30,2.35,13.71],[x-.10,2.18,13.7],[x+.19,2.22,13.7],[x+.39,2.4,13.7]],.044)
 for(const [u,c,r] of [[-.67,0xece1c8,.14],[0,0xeac072,.17],[.65,0x252428,.213]]){
    orb(gilt,c,x+u,1.43+r,13.747,r,r,r)
    box(gilt,c,x+u,1.422+1.95*r,13.747,.105,.065,.105)
 }

 const counter=[[.074,0],[.081,.08],[.153,.09],[.535,.10],[.64,.17],[.74,.24],
    [.91,.264],[.985,.23],[1.04,.19],[1.062,.25],[1.101,.266],[1.128,.21],[1.147,.29],[1.196,.318],[1.232,.29],[1.24,.24]]
 put(loft(counter.map(([h,d])=>rounded(3.52+d,.686+d,.206+d*.42,h)),true),jade,0x9fbfb5,x,0,12.13)
 put(loft([.012,.096].map(h=>rounded(3.52,.69,.19,h))),bronze,ink,x,0,12.13)
 const vaseX=x+1.31
 orb(ivory,0xc5d7d1,vaseX,1.392,12.12,.128,.179,.128)
 for(let j=0;j<29;j++){
    const a=j*2.40,l=.30*Math.sqrt(j/29),u=vaseX+l*Math.cos(a),v=12.12+l*Math.sin(a),y=1.92-.46*l+.058*Math.sin(8*j)
    line(ivory,0x465635,[[vaseX,1.45,12.12],[vaseX+.4*(u-vaseX),1.672,12.12+.42*(v-12.12)],[u,y,v]],.007)
    for(let k=0;k<5;k++){
       const t=k*1.257+a,r=.032+.008*Math.sin(3*a)
       orb(ivory,[0xf2d7df,0xb186a6,0x91a166,0xf6f1e0][j%4],u+r*Math.sin(t),y,v+r*Math.cos(t),.028,.034,.028)
    }
    orb(ivory,0xc7a661,u,y+.006,v,.021,.033,.021)
    orb(ivory,0x486337,u-.045*Math.sin(a),y-.073,v-.045*Math.cos(a),.055,.018,.022,.22,a,.55)
 }
 flush()
}

function apron(root){
 const {put,finish:flush}=atelier(root,'观玺｜迎宾铺装')
 // A pale inset in each warm taupe cell, with a small diamond at the
 // junction. Integrate the motif into its average colour at grazing angles.
 const paving=finish('米白海棠拼花',.038,.56,`
    vec2 q=vec2(P.x-147.05,P.z);
    vec2 grid=q/.264;
    vec2 f=abs(fract(grid)-.5);
    float span=max(fwidth(grid.x),fwidth(grid.y));
    vec2 d=f-.243;
    float radius=length(max(d,0.))+min(max(d.x,d.y),0.);
    float blur=clamp(.53*span,.009,.35);
    float inset=1.-smoothstep(.164-blur,.164+blur,radius);
    float petal=1.-smoothstep(.145-blur,.145+blur,dot(.5-f,vec2(1.)));
    float paper=mix(max(inset,petal),.68,smoothstep(.16,.59,span));
    vec3 base=mix(vec3(.257,.157,.084),vec3(.968,.834,.664),paper);
    float side=abs(P.z);
    float frame=max(side-13.04,max(.18-q.x,q.x-9.88-.30*cos(side*1.13)));
    frame=max(frame,side-10.99-.52*q.x);
    float rim=smoothstep(-.024,.024,frame);
    base=mix(base,vec3(.78,.627,.478),rim);
    base*=1.-.32*(1.-smoothstep(.019,.036,abs(frame-.09)));
    float contact=length(vec2(max(0.,abs(q.x-2.15)-.79),max(0.,abs(side-9.92)-.62)));
    float ao=1.-.47*exp(-contact*5.);
    diffuseColor.rgb=base*ao*(.68+.32*smoothstep(.08,2.68,q.x));
 `,`
    outgoingLight+=vec3(.066,.034,.012)*diffuseColor.rgb;
 `)
 const quarter=[[147.1,0],[147.1,11.24],[150.84,13.32],[157.31,13.32]]
 for(let i=0;i<=36;i++){
   const z=(36-i)*.36
   quarter.push([157.31+.29*Math.cos(z*1.13),z])
 }
 const outline=quarter.concat(quarter.slice(1,-1).reverse().map(([x,z])=>[x,-z])).reverse()
 put(loft([-.038,.003].map(h=>outline.map(([x,z])=>[x,h,z])),true),paving,0xffffff)
 flush()
}

export function eastEntry(root){
 const source=retire(root)
 const m=materials()
 const group=new T.Group()
 group.name='观玺｜东门与迎宾水景'
 root.add(group)
 portal(group,m)
 hall(group,m)
 apron(group)
 if(source)reflectingPool(group,m,source)
 group.updateMatrixWorld(true)
 return group
}
