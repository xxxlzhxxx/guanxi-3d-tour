import {seatControl,a3Seat} from '../tour/seating.mjs?v=2801'
import {finishCourt} from '../district/court.js?v=3'
import {shapeSite,placePlant} from '../district/grade.mjs'
import {inGateApron} from '../district/property-lines.mjs?v=2801'
import {district} from '../district/scene.js?v=2801'
import {areas} from '../district/blocks.mjs?v=2701'
import {apartmentLights,horizon} from './lighting.js?v=4.1'
import * as T from 'three'
import {interiorReflection} from './reflection.js?v=4.1'
import {GLTFLoader} from '../tour/vendor/GLTFLoader.js'
import {windowPark,readPark,roadside} from './park.js?v=3.2'
import {stacks,canWalk,canPlace,footprint,overlap,deckActive,doorBounds} from './logic.mjs?v=4.1'
const $=id=>document.getElementById(id),canvas=$('stage'),params=new URLSearchParams(location.search)
const loader=new GLTFLoader(),json=async p=>(await fetch(p)).json()
async function bytes(path){
    let file=await fetch(path)
    if(!file.ok)throw Error('模型文件读取失败')
    return await new Response(file.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
async function load(){
    return (await loader.parseAsync(await bytes('room.bin?v=4.1'),'./')).scene
}
Promise.all([json('layout.json?v=4.1'),json('../tour/buildings.json'),load(),loader.loadAsync('trees.glb?v=3.1'),bytes('transport.bin?v=4.1')]).then(start).catch(err=>{
    console.error(err);$('loading').lastElementChild.textContent='加载失败 · '+err.message
})
function start([plan,buildings,model,foliage,transfer]){
const stage=new T.Scene(),camera=new T.PerspectiveCamera(67,1,.026,11500),ortho=new T.OrthographicCamera(-5,5,8,-8,.1,38)
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.02
const sky=new T.Color(0xcddfea),paper=new T.Color(0xe5e5db)
const environmentCanvas = document.createElement('canvas');
environmentCanvas.width = 512;
environmentCanvas.height = 256;
const environmentPaint = environmentCanvas.getContext('2d');
const skyGradient = environmentPaint.createLinearGradient(0, 0, 0, 256);
skyGradient.addColorStop(0, '#a2bad1');
skyGradient.addColorStop(.30, '#c5d6e4');
skyGradient.addColorStop(.49, '#e1e8ec');
skyGradient.addColorStop(.53, '#9b9e93');
skyGradient.addColorStop(.82, '#777a71');
skyGradient.addColorStop(1, '#6e6d63');
environmentPaint.fillStyle = skyGradient;
environmentPaint.fillRect(0, 0, 512, 256);
const skyHighlight = environmentPaint.createRadialGradient(365, 54, 2, 365, 54, 125);
skyHighlight.addColorStop(0, 'rgba(255,248,230,.95)');
skyHighlight.addColorStop(1, 'rgba(255,248,230,0)');
environmentPaint.fillStyle = skyHighlight;
environmentPaint.fillRect(0, 0, 512, 256);
const skyMap = new T.CanvasTexture(environmentCanvas);
skyMap.colorSpace = T.SRGBColorSpace;
skyMap.mapping = T.EquirectangularReflectionMapping;
stage.environment = skyMap;
stage.background=sky;stage.fog=new T.FogExp2(0xe1e7e8,.005)
const hemi=new T.HemisphereLight(0xfff9f4,0xffe7cd,3.46),sun=new T.DirectionalLight(0xfff1d4,2.06)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-7.8,right:7.8,top:7.8,bottom:-7.8,near:.2,far:44})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.015;sun.shadow.bias=-.00019
const fill=new T.DirectionalLight(0xe1ebff,.55)
fill.position.set(1,2,-5)
stage.add(hemi,sun,sun.target,fill,model)
const group={},roofs=[],materials=new Set(),world=new T.Group(),land=new T.Group(),simple=new T.Group()
world.add(land);land.add(simple);stage.add(world)
const siteParams=new URLSearchParams(),cfg={currentRoad:params.get('road')==='current'}
if(cfg.currentRoad)siteParams.set('road','current')
for(const [key,{min,max}] of Object.entries(areas)){
    if(params.get(key)==='0'){cfg[key+'On']=false;siteParams.set(key,0)}
    const h=+params.get(key+'H')
    if(h>=min&&h<=max){cfg[key]=h;siteParams.set(key+'H',h)}
}
canvas.dataset.context=siteParams.toString()
let park,night=false,b,bay,level,sign,mode='walk',gi=true,full=null,useFull=false,dirty=true,x,z,yaw,pitch,height,room='客厅',items={},key='',timer
const doors=plan.doors
const tree=foliage.scene.children[0],coarse=new T.BufferGeometry()
for(const [k,a] of Object.entries(tree.geometry.attributes))coarse.setAttribute(k,a)
coarse.setIndex(tree.userData.coarse)
tree.userData.trees=tree.userData.trees.filter(([x,,z])=>!inGateApron(x,z))
const streetTrees=[]
for(const p of tree.userData.trees){
    const [x,,z]=p
    if(z< -136||!((Math.abs(x+165.67)<8.5||Math.abs(x-187.24)<13.6)&&z<106||Math.abs(z-121)<13.5))continue
    p[3]*=1.32;p[5]*=1.32
    streetTrees.push([x,z])
}
const surroundings=district(land,cfg,{geo:coarse,mat:tree.material},streetTrees),districtEye=new T.Vector3()
const road=roadside(tree.userData.trees)
function previewLevel(o){
    const tile=o.userData.site
    if(tile)o.geometry=tile.distanceToSquared(land.position)<55**2?tree.geometry:coarse
}
const outside={'南阳台':['deckS','sun','客厅'],'北花池':['deckN','north','厨房']}
const active=n=>!outside[n]||deckActive(bay,level,outside[n][0])
const shownRooms=()=>Object.entries(plan.rooms).filter(([name])=>active(name))
const mark=(shadow=false)=>{dirty=true;if(shadow)renderer.shadowMap.needsUpdate=true}
const notice=message=>{clearTimeout(timer);$('notice').textContent=message;$('notice').hidden=false;timer=setTimeout(()=>$('notice').hidden=true,2200)}
for(const child of [...model.children]){
    const {part,roof}=child.userData
    if(roof)roofs.push(child)
    if(part){
        if(!group[part]){
            const a=plan.pieces[part]||doors[part],g=group[part]=new T.Group()
            g.position.set(a.x,0,a.z);model.add(g)
        }
        child.position.sub(group[part].position);group[part].add(child)
    }
    if(!child.isMesh)continue
    const mat=child.material,glass=mat.name==='A3.glass',light=mat.name==='A3.light'
    child.castShadow=!glass&&!light;child.receiveShadow=!glass
    if(materials.has(mat))continue
    materials.add(mat)
    if(glass){mat.transparent=true;mat.depthWrite=false;mat.opacity=.058;mat.side=T.FrontSide}
    if(mat.name==='A3.mirror'){mat.metalness=.32;mat.color.setHex(0xb3c3c3)}
    mat.vertexColors=false
    if(mat.metalness>.4)mat.metalness*=.86
    if(mat.name==='A3.light'){mat.emissive.setRGB(1.9,1.53,1.08)}
    if(mat.name==='A3.oak')mat.color.multiplyScalar(.73)
    if(mat.name==='A3.chrome'||mat.name==='A3.gilt')mat.roughness=.214
    if(mat.map)mat.map.anisotropy=8
    if(mat.normalMap)mat.normalMap.anisotropy=4
}
const reflection=interiorReflection(stage,renderer,model)
const lights=apartmentLights(materials,reflection,plan,transfer),haze=horizon()
stage.add(haze.dome)
function sunlight(){
    const walk=mode==='walk',evening=night&&walk
    lights.time(evening,gi)
    stage.environmentIntensity=evening?.072:.245
    haze.dome.visible=walk;haze.time.value=+evening
    $('period').setAttribute('aria-pressed',evening)
    $('period').textContent=evening?'夜景':'日景'
    $('period').hidden=!walk
    hemi.intensity=evening?(gi?.54:1.16):gi?1.73:2.54
    hemi.color.setHex(evening?0xc8d5fe:0xf3f6ff)
    hemi.groundColor.setHex(evening?0xffd1a0:0xe5e1dd)
    fill.intensity=evening?.09:.32
    sun.intensity=walk?(evening?.095:3.25):.82
    sun.color.setHex(evening?0x94b4e5:0xfff1da)
    stage.fog.color.setHex(evening?0x283451:0xe4e9e9)
    stage.fog.density=evening?.0036:.00185
    mark(true)
}
$('period').onclick=()=>{night=!night;sunlight()}
function shade(){
    $('shade').setAttribute('aria-pressed',gi);$('shade').title=gi?'C++ 间接光已开启 · 按 G 对比':'按 G 启用 C++ 间接光'
    sunlight()
}
$('shade').onclick=()=>{gi=!gi;shade()}
shade()
const labels=Object.keys(plan.stops)
function button(el,text,fn){
    const bt=document.createElement('button');bt.textContent=text;bt.onclick=fn;el.append(bt);return bt
}
const dock=labels.map(n=>button($('rooms'),n,()=>jump(n)))
const fmt=(k,n)=>{const opt=document.createElement('option');opt.value=k;opt.textContent=n;return opt}
function populate(){
    for(const o of buildings)if(stacks(o).length)$('building').append(fmt(o.id,o.id+' 号楼'))
    $('building').value=String(buildings.find(v=>v.id===+params.get('building')&&stacks(v).length)?.id||18)
    choose(true,true)
}
function choose(first=false,init=false){
    seat.clear()
    b=buildings.find(v=>v.id===+$('building').value)
    const opts=stacks(b)
    if(first){
        $('bay').replaceChildren(...opts.map(v=>fmt(v.i,v.unit+' 单元 · '+(v.sign===1?'东户':'西户'))))
        const unit=init&&+params.get('unit')||4,side=init?(params.has('bench')||params.get('flat')==='east'?'east':'west'):(bay?.side||'west')
        $('bay').value=String((opts.find(v=>v.unit===unit&&v.side===side)||opts.find(v=>v.unit===unit)||opts.find(v=>v.side===side)||opts[0]).i)
    }
    bay=opts.find(v=>v.i===+$('bay').value)
    level=Math.min(bay.floors,Math.max(1,init?Math.floor(+params.get('floor')||5):+$('floor').value||5))
    $('floor').replaceChildren(...Array.from({length:bay.floors},(_,i)=>fmt(i+1,i+1+' 层')))
    $('floor').value=String(level)
    if(!init&&mode==='walk')canvas.focus({preventScroll:true})
    if(sign&&sign!==bay.sign)yaw=-yaw
    sign=bay.sign;model.scale.x=sign
    const origin=new T.Vector3(b.position[0],b.base+(level-1)*b.floor_height+.254,-b.position[1])
    origin.add(new T.Vector3(bay.x,0,-(bay.north+bay.south)/2).applyAxisAngle(new T.Vector3(0,1,0),b.angle))
    land.position.copy(origin).negate()
    world.rotation.y=-b.angle;world.position.set(3.5*sign,0,6.45)
    const proto=b.id===18&&bay.unit===4&&level===5&&sign===1
    $('source').textContent=proto?'501 图纸朝向 · 样板间布局':sign<0?'样板间布局 · 录像朝向':'样板间布局 · 图纸朝向'
    $('back').href='../tour/?view=floor&building='+b.id+'&floor='+level+'&unit='+bay.unit+'&flat='+bay.side+'&'+siteParams
    params.set('building',b.id);params.set('floor',level);params.set('unit',bay.unit);params.set('flat',bay.side)
    history.replaceState(null,'','?'+params)
    key='guanxi/a3/v4/'+[b.id,bay.i,level].join('/')
    canvas.dataset.flat=key
    for(const o of model.children)if(o.userData.deck)o.visible=deckActive(bay,level,o.userData.deck)
    dock.forEach(el=>el.hidden=!active(el.textContent))
    for(const d of Object.values(doors)){d.t=0;d.target=0}
    for(const [n,[,key]] of Object.entries(outside)){
        doorUI[key].hidden=!active(n)
        if(!active(n))doors[key].target=doors[key].t=1
    }
    restore()
    doorUpdate(0)
    sun.target.position.set(3.5*sign,0,6.45);sun.position.copy(sun.target.position).add(new T.Vector3(5.2,8,13))
    scenery()
    mini();resize()
    if(!init&&!valid(x,z)){const previous=mode;jump(room);if(previous!=='walk')switchMode(previous)}
    mark(true)
}
$('building').onchange=()=>choose(true);$('bay').onchange=$('floor').onchange=()=>choose()
function scenery(){
    park?.select(b.id,sign)
    simple.visible=!useFull
    if(full)full.visible=useFull
    if(useFull)return
    if(simple.children.length){
        for(const o of simple.children){o.visible=o.userData.block!==b.id;previewLevel(o)}
        return
    }
    const cube=new T.BoxGeometry()
    function batch(rows,geo,host=0,parent=simple){
        const inst=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),rows.length)
        rows.forEach(([x,y,z,w,h,d,c],i)=>{
            inst.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
            inst.setColorAt(i,new T.Color(c))
        });inst.userData.block=host;inst.visible=host!==b.id;parent.add(inst)
    }
    // Leave the northern notch for the shared running track and campus.
    batch([[0,1.48,38,310,.9,136,0x576f55],[-91,1.48,-82,85,.9,104,0x576f55],
        [-28,1.48,-55,43,.9,50,0x576f55],[85,1.48,-37,134,.9,14,0x576f55]],cube)
    for(const o of buildings){
        const rows=[]
        for(const v of o.floor_bays){
            let X=o.position[0]+v.x,Z=-o.position[1]-(v.north+v.south)/2,H=v.floors*3,D=v.north-v.south
            rows.push([X,o.base+H/2,Z,v.width,H,D,0xc3bdac],[X,o.base+H+.3,Z,v.width+.1,.65,D+.5,0x9a8466])
            for(let k=0;k<v.floors;k++)for(let s of [-1,1]){
                const y=o.base+3*k
                for(let a of [-1,1]){
                    rows.push([X+a*v.width*.247,y+1.57,Z+s*(D/2+.05),v.width*.35,2.05,.18,0x476073],
                        [X+a*v.width*.247,y+1.57,Z+s*(D/2+.15),.09,2.05,.12,0x44474b])
                }
                rows.push([X,y+.163,Z+s*(D/2+.15),v.width,.18,.48,0xe9e1cf])
            }
        }
        batch(rows,cube,o.id)
    }
    let seed=4329
    const rand=()=>((seed=seed*16807%2147483647)/2147483647)
    function forest(rows,parent){
        const tiles=new Map()
        for(const row of rows){
            const k=Math.floor(row[0]/45)+':'+Math.floor(row[2]/45)
            if(!tiles.has(k))tiles.set(k,[])
            tiles.get(k).push(row)
        }
        const material=tree.material.clone()
        for(const tile of tiles.values()){
            const patch=new T.InstancedMesh(coarse,material,tile.length)
            const avg=new T.Vector3()
            for(const [X,Y,Z] of tile){avg.x-=X;avg.y-=Y;avg.z-=Z}
            patch.userData.site=avg.divideScalar(tile.length)
            previewLevel(patch)
            tile.forEach(([x,y,z,w,h,d],i)=>{
                const m=new T.Matrix4().makeRotationY(rand()*6.283)
                m.scale(new T.Vector3(w,h,d));m.setPosition(x,y,z)
                patch.setMatrixAt(i,m)
                patch.setColorAt(i,new T.Color().setRGB(.58+rand()*.21,.65+rand()*.24,.53+rand()*.24))
            })
            parent.add(patch)
        }
    }
    forest(tree.userData.trees.filter(p=>p[2]>-136).map(p=>placePlant([...p])),simple)
    // The park belt and distant buildings are shared with the estate viewer.
}
const exterior=$('exterior')
exterior.textContent='加载园景'
exterior.onclick=async()=>{
    if(!full){
        exterior.disabled=true
        try{
            exterior.textContent='准备园景…'
            const loaded=await readPark(loader,f=>exterior.textContent=f===1?'准备园景…':'园景 '+Math.round(f*100)+'%')
            for(const o of [...loaded.children]){
                // Nearby road/track layers in this premerged asset would cover
                // the new pavement, including the old north road's markings.
                const {min,max}=o.geometry.boundingBox
                if(!o.userData.proto&&!o.userData.block&&max.y<.31&&min.y>=0&&
                   (min.z<=-136.45||max.z>=111||min.x<=-158||max.x>=175)){
                    loaded.remove(o);continue
                }
                if(o.userData.placements)o.userData.placements=o.userData.placements.filter(p=>p[2]>-136).map(placePlant)
                const box=o.geometry.boundingBox
                if(!o.userData.proto&&box.max.z>97&&box.max.y<5)road(o)
            }
            shapeSite(loaded)
            const details=finishCourt(loaded,true)
            park=windowPark(loaded,plan.windows)
            loaded.add(details)
            full=loaded
            land.add(full)
        }catch(e){console.error(e);exterior.textContent='重新加载园景';notice('全区园景加载失败，已保留简化园景');return false}
        finally{exterior.disabled=false}
    }
    useFull=!useFull
    if(useFull)params.set('garden','full');else params.delete('garden')
    history.replaceState(null,'','?'+params)
    exterior.textContent=useFull?'全区园景':'简化园景';exterior.setAttribute('aria-pressed',useFull);scenery();mark()
    return useFull
}
function mini(){
    const map=$('mini')
    const point=(x,z)=>[sign>0?x:7-x,z],rect=([x,z,w,d],fill)=>'<rect x="'+(point(x,z)[0]-w/2)+'" y="'+(z-d/2)+'" width="'+w+'" height="'+d+'" fill="'+fill+'" stroke="none"/>'
    let svg=''
    for(const [n,[l,t,r,b]]of shownRooms())svg+=rect([(l+r)/2,(t+b)/2,r-l,b-t],(n===room||n==='客厅'&&room==='客厅窗边'||n==='玄关'&&room==='餐客厅')?'#c5d5ba':'#e8e5d9')
    for(const a of plan.blocks)if(a[1]<0?active('北花池'):a[1]>12.9?active('南阳台'):true)svg+=rect(a,'#bcb8a8')
    for(const d of Object.values(doors))if(d.axis==='slide'){
        const [x,z,w,h]=doorBounds(d,d.target)
        svg+=rect([x,z,Math.max(w,.12),Math.max(h,.12)],d.target?'#993f35':'#527b66')
    }
    for(const p of Object.values(items))svg+=rect(footprint(p),'#bdb7a6')
    for(const [x,z,X,Z,w]of [...plan.walls,...plan.windows])svg+='<path stroke="'+(w?'#3e4e43':'#7fb1ba')+'" stroke-width="'+(w||.09)+'" d="M'+point(x,z)+' L'+point(X,Z)+'"/>'
    map.innerHTML=svg+'<g id="pointer" stroke="none"><path d="M-.61 -.97L0 0 .61 -.97Q0 -1.36 -.61 -.97" fill="#bb7b33" opacity=".47"/><circle r=".245" fill="#a45e24" stroke="white" stroke-width=".07"/></g>'
}
$('mini').onclick=e=>{
    const v=new DOMPoint(e.clientX,e.clientY).matrixTransform($('mini').getScreenCTM().inverse())
    const k=which(sign>0?v.x:7-v.x,v.y);if(k)jump(k)
}
function which(x,z){return shownRooms().find(([, [l,t,r,b]])=>x>=l&&x<=r&&z>=t&&z<=b)?.[0]}
function highlight(n){
    room=n;$('roomname').textContent=n;canvas.dataset.room=n
    dock.forEach(bt=>bt.setAttribute('aria-pressed',bt.textContent===room))
    const selected=dock.find(bt=>bt.textContent===n)
    if(selected&&!$('dock').hidden){
        const list=$('rooms')
        if(selected.offsetLeft<list.scrollLeft||selected.offsetLeft+selected.offsetWidth>list.scrollLeft+list.clientWidth)
            list.scrollLeft=selected.offsetLeft-(list.clientWidth-selected.offsetWidth)/2
    }
    mini()
}
function valid(X,Z){return (Z>=.15||active("北花池"))&&(Z<=12.75||active("南阳台"))&&canWalk(plan,items,X,Z,currentDoors())}
function jump(n){
    if(n==='次卧')n='儿童房' // pre-v4 bookmarks
    if(!Object.hasOwn(plan.stops,n))n='客厅'
    if(!active(n))n=outside[n][2]
    if(outside[n]){
        const d=doors[outside[n][1]]
        d.t=d.target=0;doorUpdate(0)
    }
    let [X,Z,tx,tz,h,p]=plan.stops[n]
    const targetRoom=n==='客厅窗边'?'客厅':n==='餐客厅'?'玄关':n
    if(!valid(X,Z)){
        let found=false
        for(let r=.06;r<2&&!found;r+=.06)for(let a=0;a<6.28;a+=.29){
            let u=X+r*Math.cos(a),v=Z+r*Math.sin(a)
            if(which(u,v)===targetRoom&&valid(u,v)){X=u;Z=v;found=true;break}
        }
        if(!found){notice('通道被挡住，请先收起柜门或挪开家具');return}
    }
    x=X;z=Z;yaw=Math.atan2((x-tx)*sign,z-tz);pitch=-p;height=h
    highlight(n);switchMode('walk')
}


const doorUI={}
function currentDoors(){return Object.values(doors).map(d=>doorBounds(d,d.t))}
for(const [k,d]of Object.entries(doors)){
    doorUI[k]=button($('doors'),d.label,()=>toggle(k))
}
function toggle(k){
    if(doorUI[k].hidden)return
    const d=doors[k],t=1-d.target
    if(overlap(doorBounds(d,t),[x,z,.34,.34])){notice('请离门扇稍远一些');return}
    if(Object.values(items).some(p=>overlap(doorBounds(d,t),footprint(p)))){notice('家具挡住了门，请先移动家具');return}
    d.target=t;mini();mark(true)
}
function doorUpdate(dt){
    for(const [k,d]of Object.entries(doors)){
        if(d.t===d.target&&dt)continue
        if(dt&&mode==='walk'&&overlap(doorBounds(d,d.target),[x,z,.31,.31])){
            d.target=1-d.target;mini()
        }
        const v=group[k]
        d.t+=Math.sign(d.target-d.t)*Math.min(dt*2.2,Math.abs(d.target-d.t))
        if(d.axis==='slide'){
            v.position.set(d.x+d.dx*d.t,0,d.z+d.dz*d.t)
        }else v.rotation.y=d.angle*d.t
        doorUI[k].innerHTML='<span>'+d.label+'</span><span>'+(d.target?(d.axis==='slide'?'打开':'收起'):(d.axis==='slide'?'关闭':'打开'))+'</span>'
        doorUI[k].setAttribute('aria-pressed',!!d.target)
        mark(true)
    }
}
const pick=$('item')
for(const [k,p]of Object.entries(plan.pieces))pick.append(fmt(k,p.label))
const outline=new T.Box3Helper(new T.Box3(),0xc68b4e)
stage.add(outline);outline.visible=false;outline.material.depthTest=false;outline.renderOrder=20
function highlightPiece(){
    if(!items[pick.value])return
    const [X,Z,w,d]=footprint(items[pick.value])
    outline.box.set(new T.Vector3(X*sign-w/2-.025,1.32,Z-d/2-.025),new T.Vector3(X*sign+w/2+.025,1.32,Z+d/2+.025));mark()
}
pick.onchange=highlightPiece
function updateItem(id,p){
    group[id].position.set(p.x,0,p.z);group[id].rotation.y=p.turn*Math.PI/2
    items[id]=p;lights.place(id,p);highlightPiece();mark(true)
}
function restore(reset=false){
    items=structuredClone(plan.pieces)
    for(const [k,p]of Object.entries(items))updateItem(k,{...p,turn:0})
    let saved={}
    try{if(!reset&&!params.has('bench'))saved=JSON.parse(localStorage.getItem(key)||'{}')}catch{}
    const candidate=Object.fromEntries(Object.entries(items).map(([k,p])=>{
        const {x,z,turn}=saved?.[k]||p;return [k,{...p,x,z,turn}]
    }))
    if(Object.entries(candidate).every(([id,p])=>canPlace(plan,candidate,id,p)))for(const [k,p]of Object.entries(candidate))updateItem(k,p)
    mini()
}
function save(){try{localStorage.setItem(key,JSON.stringify(items))}catch{notice('当前浏览器未允许保存')};mini()}
function place(id,p){
    if(!canPlace(plan,items,id,p)||currentDoors().some(d=>overlap(footprint(p),d)))return false
    updateItem(id,p);return true
}
$('rotate').onclick=()=>{
    const id=pick.value,p=items[id]
    if(place(id,{...p,turn:(p.turn+1)%4}))save();else notice('旋转后会碰到墙或家具')
}
$('reset').onclick=()=>{restore(true);save();notice('已还原本户家具')}
function panel(id){
    for(const n of ['facts','drawer'])$(n).hidden=n!==id||!$(n).hidden
    if(id&&mode==='place')switchMode('plan')
}
$('info').onclick=()=>panel('facts')
$('switches').onclick=()=>panel('drawer')
document.querySelectorAll('[data-close]').forEach(el=>el.onclick=()=>mode==='place'?switchMode('plan'):panel())
document.querySelectorAll('[data-mode]').forEach(el=>el.onclick=()=>switchMode(el.dataset.mode))
function switchMode(m){
    seat.clear()
    mode=m;const walk=m==='walk'
    canvas.dataset.mode=m
    if(walk&&x!=null&&!valid(x,z)){jump(room);return}
    document.querySelectorAll('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.mode===m))
    world.visible=walk
    roofs.forEach(o=>o.visible=walk)
    stage.background=walk?sky:paper
    sunlight()
    $('stick').hidden=$('map').hidden=!walk
    $('placer').hidden=m!=='place';outline.visible=m==='place'
    if(mode==='place')panel()
    $('dock').hidden=!walk
    $('guide').textContent=matchMedia('(pointer:coarse)').matches?'滑动环视　·　左下角摇杆行走':'拖动环视　·　W A S D 或方向键行走　·　点房间切换'
    if(walk)params.delete('mode');else params.set('mode',mode)
    if(room==='餐客厅')params.delete('room');else params.set('room',room)
    history.replaceState(null,'','?'+params)
    keys.clear();resize();mark(true)
}
function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w/h<.83?82:67;camera.updateProjectionMatrix()
    const small=w<=790,extra=small?(mode==='place'?117:40):0,topPad=w<=560?100:59
    const offset=mode==='place'&&!small?Math.min(145,w*.14):0
    const scale=Math.max(1,Math.min((h-topPad-20-extra)/15.96,(w-offset*2-24)/9.65))
    const midx=sign*3.5+offset/scale,midz=6.36+(extra+20-topPad)*.5/scale
    ortho.left=-w/(2*scale);ortho.right=-ortho.left;ortho.top=h/(2*scale);ortho.bottom=-ortho.top
    ortho.position.set(midx,25,midz);ortho.up.set(0,0,-1);ortho.lookAt(midx,0,midz);ortho.updateProjectionMatrix()
    const parent=$('planlabels');parent.replaceChildren()
    const tag=(a,c,n,click)=>{
        const el=click?button(parent,n,()=>jump(n)):document.createElement('span')
        el.textContent=n;el.style.left=(w*.5+(sign*a-midx)*scale)+'px';el.style.top=(h*.5+(c-midz)*scale)+'px'
        parent.append(el)
        return el
    }
    $('legend').hidden=mode!=='plan'
    if(mode==='plan'&&$('overlay').checked){
        const lines=document.createElementNS('http://www.w3.org/2000/svg','svg')
        lines.setAttribute('class','measure')
        lines.setAttribute('viewBox','0 0 '+w+' '+h)
        const X=w/2-midx*scale,Y=h/2-midz*scale
        lines.innerHTML='<g transform="translate('+X+' '+Y+') scale('+(sign*scale)+' '+scale+')" stroke-width=".035" stroke-dasharray=".19 .09">'+
            '<path d="M0 11.11H3.72V11.98H3.92V12.99H0Z" stroke="#ae433b" fill="#ae433b" fill-opacity=".04"/>'+
            '<path d="M1.4 1V0'+(active('北花池')?'V-1H3.7V0':'')+'H6.5V1ZM3.88 12H7V13H3.88Z'+(active('南阳台')?'M.26 13V13.58H4.26V13':'')+'" stroke="#346595" fill="#346595" fill-opacity=".04"/></g>'
        parent.append(lines)
        if(scale>37){
            for(const [x,z,text] of [[2.60,.48,'2.40 m'],[5.15,.48,'2.70 m'],[1.9,12.64,'3.80 m'],[5.40,12.48,'3.20 m']])tag(x,z,text).className='measureText'
        }
    }
    if(mode!=='walk'){
        tag(3.86,-1.21,'北 ↑　5.10 m')
        tag(3.5,13.98,'南　7.00 m')
        tag(7.63,6.45,'12.90 m').style.transform='translate(-50%,-50%) rotate(90deg)'
        if(mode==='plan')for(const [n,[l,t,r,b]]of shownRooms()){
            const u=n==='玄关'?2.64:(l+r)/2
            const label=tag(u,n==='盥洗'?4.46:(t+b)/2,n,true)
            if(outside[n])label.className='outdoor'
        }
    }
    mark()
}
$('overlay').onchange=resize
const keys=new Set(),ray=new T.Raycaster()
const seat=seatControl($('seat-control'),canvas,()=>{keys.clear();mark()})
const movement=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
window.addEventListener('keydown',e=>{
    if(e.isComposing||e.target.isContentEditable||e.target.matches?.('select,textarea,input')||e.ctrlKey||e.altKey||e.metaKey)return
    if(mode==='walk'&&(e.code==='KeyE'||(seat.active&&e.code==='Escape'))){
        e.preventDefault();if(!e.repeat)seat.toggle();return
    }
    if(e.code==='Escape'){panel();switchMode('walk')}
    if(e.code==='KeyG'&&!e.repeat)$('shade').click()
    if(movement.includes(e.code)){e.preventDefault();keys.add(e.code)}
})
window.addEventListener('keyup',e=>keys.delete(e.code))
let dx=0,dz=0,drag=null
window.addEventListener('blur',()=>{keys.clear();drag=null;dx=dz=0})
const stick=$('stick')
function steer(e){
    const r=stick.getBoundingClientRect()
    dx=(e.clientX-r.left-r.width/2)/36;dz=(e.clientY-r.top-r.height/2)/36
    const len=Math.max(1,Math.hypot(dx,dz));dx/=len;dz/=len
    stick.firstElementChild.style.transform='translate('+dx*28+'px,'+dz*28+'px)'
}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)}
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)}
stick.onlostpointercapture=()=>{dx=dz=0;stick.firstElementChild.style.transform=''}
function hit(e){
    const r=canvas.getBoundingClientRect()
    ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},mode==='walk'?camera:ortho)
    const o=ray.ray.origin
    return [o.x*sign,o.z]
}
canvas.onpointerdown=e=>{
    if(drag)return
    panel();canvas.focus();canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY}
    if(mode==='place'){
        const [X,Z]=hit(e)
        const k=Object.keys(items).find(k=>overlap([X,Z,.01,.01],footprint(items[k])))
        if(k){pick.value=k;highlightPiece()}
        drag.x0=X;drag.z0=Z;drag.initial={...items[pick.value]}
    }
}
canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return
    if(mode==='walk'){
        yaw-=(e.clientX-drag.x)*.0047
        pitch=T.MathUtils.clamp(pitch-(e.clientY-drag.y)*.0047,-1.44,1.40);mark()
    }else if(mode==='place'&&drag.initial){
        const [X,Z]=hit(e),p=drag.initial
        drag.blocked=!place(pick.value,{...p,x:p.x+(X-drag.x0),z:p.z+(Z-drag.z0)})
    }
    drag.x=e.clientX;drag.y=e.clientY
}
canvas.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return
    if(mode==='place'){save();if(drag.blocked)notice('已停在最近的可用位置')}
    else if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<5){
        const [a,c]=hit(e)
        if(mode==='plan'){const n=which(a,c);if(n)jump(n)}
        else{
            const match=ray.intersectObject(model,true).find(r=>!r.object.userData.roof&&(!r.object.material.transparent||r.object.userData.part))
            const k=match?.object.userData.part
            if(doors[k]&&match.distance<3.8)toggle(k)
        }
    }
    drag=null
}
canvas.onpointercancel=()=>{drag=null}
function move(dt){
    const side=dx+(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)
    const forward=-dz+(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)
    if(!side&&!forward)return
    const f=dt*1.91/Math.max(1,Math.hypot(side,forward)),c=Math.cos(yaw),s=Math.sin(yaw)
    const X=x+sign*f*(side*c-forward*s),Z=z-f*(forward*c+side*s)
    if(valid(X,z))x=X
    if(valid(x,Z))z=Z
    const n=which(x,z);if(n&&room!==n)highlight(n)
    mark()
}
let benchmark
if(params.has('bench')){
    for(const k of [...params.keys()])if(k!=='bench')params.delete(k)
    import('./bench.js?v=4.1').then(m=>benchmark=m.measure(renderer,jump,()=>exterior.onclick()))
}
let last=performance.now()
function tick(t){
    const dt=Math.min(.054,(t-last)*.001);last=t
    doorUpdate(dt)
    if(mode==='walk'&&!seat.active)move(dt)
    const walking=dx||dz||keys.size
    if(seat.moving||seat.active&&walking)mark()
    benchmark?.(t,(name,phase)=>{
        const [a,b,c,d,h,p]=plan.stops[name]
        x=a;z=b+(name==='客厅'?.76:name==='儿童房'?-.52:name==='厨房'?-.58:name==='书房'?.30:0)*(.5-.5*Math.cos(phase))
        yaw=Math.atan2((a-c)*sign,b-d)+.68*Math.sin(phase)
        pitch=-p+.074*Math.sin(phase*2);height=h;mark()
    })
    if(dirty){
        const eye=seat.frame(dt,{x,z,yaw,pitch,h:height},walking)
        yaw=eye.yaw;pitch=eye.pitch
        if(mode==='walk'&&!seat.active)seat.prompt(a3Seat(eye,sign,items,which))
        camera.position.set(sign*eye.x,eye.h,eye.z);camera.rotation.set(pitch,yaw,0,'YXZ')
        $('pointer').setAttribute('transform','translate('+(sign===1?eye.x:7-eye.x)+' '+eye.z+') rotate('+(-yaw*180/Math.PI)+')')
        if(useFull&&mode==='walk')park.frame(camera,eye.x,eye.z)
        if(mode==='walk')surroundings.facadeDetail(land.worldToLocal(districtEye.copy(camera.position)))
        lights.compose()
        reflection.draw(camera,sign,{...eye,night},mode==='walk')
        renderer.render(stage,mode==='walk'?camera:ortho)
        dirty=false
    }
    requestAnimationFrame(tick)
}
const initialMode=params.get('mode')
populate()
jump(params.get('room')||'餐客厅')
if(['plan','place'].includes(initialMode))switchMode(initialMode)
new ResizeObserver(resize).observe(canvas)
tick(performance.now());$('loading').hidden=true
if(params.get('garden')==='full')exterior.click()
}

