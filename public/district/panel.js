import * as T from 'three'
import {areas,hit,winterEnvelope} from './blocks.mjs?v=2701'
import {ground} from './grade.mjs'
import {southRoad} from './navigation.mjs?v=2801'
import {landmarks} from './skyline.js?v=6'
import {district} from './scene.js?v=2801'
import {contextShadow} from '../tour/estate.js?v=2403'

const $=s=>document.querySelector(s)
const title=b=>areas[b.area].name+' · '+b.id+(/^(?:A|B)?\d+$/.test(b.id)?' 号楼':'')
export function surroundings({scene,stage,camera,solar,select,aim,query,tree,streetTrees,toStreet,onChange}){
 const cfg={currentRoad:query.get('road')==='current'}
 for(const k in areas){
   cfg[k+'On']=query.get(k)!=='0'
   const {min,max}=areas[k]
   const n=Number(query.get(k+'H'))
   if(n>=min&&n<=max)cfg[k]=n
 }
 const env=district(scene,cfg,tree,streetTrees)
 const bake=()=>contextShadow(winterEnvelope(env.list,env.enabled))
 bake()
 const toggle=$('#district-toggle'),panel=$('#district-panel'),sun=$('#sun-toggle')
 const pack=()=>Object.keys(areas).reduce((p,k)=>{
    if(!env.enabled[k])p.set(k,'0')
    if(areas[k].height&&areas[k].height!==env.cfg[k])p.set(k+'H',env.cfg[k])
    return p
 },new URLSearchParams(env.cfg.currentRoad?{road:'current'}:{}))
 function open(on){
   if(on&&!$('#sun-panel').hidden)$('#sun-close').click()
   panel.hidden=!on;toggle.setAttribute('aria-expanded',String(on))
 }
 sun.addEventListener('click',()=>open(false))
 $('#district-close').onclick=()=>open(false)
 toggle.disabled=false
 toggle.onclick=()=>open(panel.hidden)
 panel.onkeydown=e=>{if(e.key==='Escape'){open(false);toggle.focus()}e.stopPropagation()}
 const pin=$('#district-pins'),labels=[]
 function tag(key,name,p){
   const destination={xindu:p[0]<-1100?'chengyuan':p[2]<-400?'mixc':'xindu',jinyu:p[2]<-286?'jinyu':'jinyuSouth',
     maple:'maple',bailu:'mapleGate',feili:'lanjue',industry:'industry',campus:'campus',luxin:'luxin',forest:'forest',metro:'metro',hexin:'hexin',taoyuan:p[0]>190?'taoyuanC':p[2]<-550?'taoyuanA':'taoyuan',silicon:'silicon',keshi:'keshi',parkNorth:'riverside',parkCorner:'parkGate',power:'zhongdong',road:'zhongdong',icbc:'icbc',mall:'mall',school:'school',one:'osone',west:'longyue',huahong:'huahong',moon:p[2]<-150?'moonNorth':'moonSouth'}[key]
   const tag=document.createElement(destination?'button':'span')
   if(destination){
      tag.type='button'
      tag.title='步行到这里'
      tag.onclick=()=>{open(false);toStreet(destination)}
   }
   tag.className=key;tag.textContent=name;pin.append(tag)
   labels.push({tag,key,p:new T.Vector3(...p),width:26+13*name.length})
 }
 tag('site','观玺',[0,58,-6])
 tag('xindu','西三旗万象汇',[-860,44,-514])
 tag('xindu','新都购物广场',[-960,29,-245])
 tag('xindu','程远大厦',[-1113,34,-368])
 for(const [key,a] of Object.entries(areas)){
   const line=document.createElement('div')
   line.className='block-line'
   line.innerHTML='<label><input type="checkbox" id="layer-'+key+'"><span>'+a.name+'</span><small>'+a.note+'</small></label>'
   const check=line.querySelector('input')
   check.checked=env.enabled[key]
   let slider
   if(a.height){
      const size=document.createElement('label')
      size.innerHTML='<input aria-label="'+a.name+'模拟高度" type="range" min="'+a.min+'" max="'+a.max+'" value="'+env.cfg[key]+'"><output>'+env.cfg[key]+' m</output>'
      slider=size.querySelector('input')
      slider.disabled=!check.checked
      slider.oninput=()=>{
         size.querySelector('output').value=slider.value+' m'
         change(key,+slider.value)
      }
      line.append(size)
   }
   check.onchange=()=>{
      if(slider)slider.disabled=!check.checked
      change(key,check.checked)
   }
   $('#district-list').append(line)
   if(a.tag&&key!=='taoyuan')tag(key,key==='jinyu'?'金隅科技园一期':key==='maple'?'枫丹丽舍':key==='industry'?'金隅智造工场':key==='campus'?'西小口路研发园':key==='school'?'学校 · 示意':key==='mall'?'商业综合体 · 规划':a.name,a.tag)
 }
 tag('jinyu','金隅科技园二期',[-1268,49,-171])
 const road=$('#road-current')
 road.checked=!!cfg.currentRoad
 road.onchange=()=>change('currentRoad',road.checked)
 tag('taoyuan','富力桃园 A 区',[121,66,-648])
 tag('taoyuan','富力桃园 B 区',[98,42,-510])
 tag('taoyuan','富力桃园 C 区',[349,65,-539])
 tag('hexin','贺新公园',[1082,16,120])
 tag('parkNorth','东小口城市休闲公园',[-62,9,781])
 tag('parkCorner','东小口公园 · 转角桥',[753,8,688])
 for(const {name,x,z,km,top} of landmarks)tag('horizon',name+' · 约 '+km.toFixed(1)+' km',[x,top+12,z])
 tag('road','中东路',[-82,1,southRoad.planned])
 tag('moon','奥海明月 · 北区',[352,36,-222])
 labels.find(l=>l.key==='moon').tag.textContent='奥海明月 · 南区'
 function change(key,value){
    env.change(key,value)
    onChange()
    bake()
    $('#district-picked').hidden=true
    solar.dirty()
    statusKey=''
    stage.dataset.context=pack().toString()
 }
 $('#district-all').onclick=()=>{
   const checked=Object.values(env.enabled).some(Boolean)
   for(const key in areas){
     const el=$('#layer-'+key)
     if(el.checked===checked)el.click()
   }
 }
 $('#district-reset').onclick=()=>{
    if(road.checked)road.click()
    for(const key in areas){
      const check=$('#layer-'+key)
      if(!check.checked)check.click()
      if(areas[key].height){
         const slider=check.closest('.block-line').querySelector('[type=range]')
         slider.value=areas[key].height;slider.oninput()
      }
    }
 }
 for(const b of panel.querySelectorAll('[data-street]'))b.onclick=()=>{open(false);toStreet(b.dataset.street)}
 $('#district-go').onclick=()=>{open(false);select('district')}
 $('#district-guide').onclick=()=>{open(false);select('demo')}
 const follow=$('#follow-sun'),readout=$('#sun-hit'),hint=$('#district-hit')
 const lightFrames={
   moonNorthLook:[422,-163,76],moonSouthLook:[302,101,78],oneFront:[380,463,175],
   district:[-80,0,1910],xisanqiLook:[-1000,0,1240],xinduLook:[-1030,-395,490],
   mixcLook:[-875,-465,287],jinyuLook:[-1230,-321,435],mapleLook:[-1110,-758,530],
   feiliGateLook:[-776,-746,92],taoGateLook:[210,-521,113],gardenGateLook:[-178,23,141],officeGateLook:[-1288,-309,121],
   mapleGateFront:[-927,-751,101],bailuFront:[-928,-779,101],
   mapleFront:[-1163,-554,107],feiliFront:[-716,-764,96],feiliLook:[-430,-847,676],lanjueFront:[-566,-784,117],
   streetsLook:[-1008,-422,275],xinduRoadLook:[-333,-402,294],avenueLook:[-188,-402,392],planeLook:[-723,-741,145],
   mixcFront:[-864,-483,154],chengyuanFront:[-1113,-368,137],chengyuanCourt:[-1113,-368,158],
   siliconGate:[-165.674,-428,94],siliconFront:[-79,-467,165],taoAFront:[112,-641,205],
   northernLook:[80,-556,459],taoBFront:[107,-475,164],taoCFront:[328,-510,247],
   makersLook:[-735,-10,638],campusLook:[-1290,550,460]
 }
 let walkingFocus=null
 let following=query.get('aim')==='sun',statusKey='',prior='',pickedKey=''
 function track(on){
    following=on;follow.setAttribute('aria-pressed',String(on));statusKey=''
 }
 track(following)
 follow.onclick=()=>{track(!following);solar.dirty()}
 const proj=new T.Vector3()
 function frame(view,inspection){
   const west=view==='xisanqiLook',wide=view==='district'||west,remote=view==='skylineLook'
   const closeUp=['oneFront','luxinFront','taoAFront','taoBFront','taoCFront','siliconGate','chengyuanCourt','forestFront','siliconFront','mapleFront','feiliFront','lanjueFront','chengyuanFront','mixcFront','mapleGateFront','bailuFront'].includes(view)
   if(view!==prior){
     prior=view
     const residential=['luxinLook','forestLook','northernLook','infillLook','wireLook','xinduLook','mixcLook','jinyuLook','mapleLook','feiliLook','streetsLook','xinduRoadLook','avenueLook','planeLook','makersLook','campusLook'].includes(view)
     scene.fog.density=west?.00020:wide?.000155:remote?.00039:residential?.00038:.00071
     walkingFocus=null
     if(view!=='walk')solar.wide(wide||view.endsWith('Look')||closeUp,lightFrames[view])
     pin.hidden=!wide&&!remote
     $('#district-picked').hidden=true
     if(view!=='floor')track(false)
   }
   if(view==='walk'){
     const {x,z}=camera.position
     // Avoid rerendering shadows on every step. Recenter well before a
     // walker reaches the old shadow boundary, or after a jump by name.
     if(!walkingFocus||Math.hypot(x-walkingFocus[0],z-walkingFocus[1])>232){
       walkingFocus=[x,z,535]
       solar.wide(true,walkingFocus)
     }
   }
   env.root.visible=!inspection
   env.facadeDetail(camera.position)
   env.treeDetail?.(view==='walk'||view.endsWith('Look')||closeUp?camera.position:null,remote?camera:null,camera)
   if(wide||remote){
     camera.updateMatrixWorld()
     const used=[]
     for(const {p,tag,key,width} of labels){
       if((key==='horizon')!==remote||west&&p.x> -240){tag.hidden=true;continue}
       if(key==='road')p.z=env.cfg.currentRoad?southRoad.current:southRoad.planned
       if(areas[key]?.height)p.y=env.cfg[key]+ground(p.x,p.z)
       proj.copy(p).project(camera)
       const x=(proj.x+1)*.5*stage.clientWidth,y=(1-proj.y)*.5*stage.clientHeight
       tag.hidden=env.enabled[key]===false||Math.abs(proj.z)>1||x<width/2||x>stage.clientWidth-width/2||y<55||y>stage.clientHeight-12||
          used.some(([u,v,w])=>Math.abs(u-x)<(w+width)/2&&Math.abs(v-y)<34)
       if(tag.hidden)continue
       used.push([x,y,width])
       tag.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-110%)'
     }
   }
   const key=[view,stage.dataset.sunVector,stage.dataset.sun,stage.dataset.floorEye,stage.dataset.context].join('/')
   if(key===statusKey)return
   statusKey=key
   const floor=view==='floor'&&stage.dataset.sun==='simulated'
   readout.hidden=hint.hidden=!floor
   $('#district-all').textContent=Object.values(env.enabled).some(Boolean)?'隐藏全部':'显示全部'
   if(!floor){delete stage.dataset.solarBlocker;return}
   const vec=stage.dataset.sunVector.split(',').map(Number)
   const b=hit(env.list,camera.position.toArray(),vec,env.enabled)
   follow.disabled=vec[1]<=0
   if(following&&!follow.disabled)aim(vec)
   const msg=vec[1]<=0?'太阳在地平线下':b?'周边遮挡 · '+title(b):'周边楼栋未挡住太阳'
   hint.textContent=$('#sun-hit strong').textContent=msg
   stage.dataset.solarBlocker=b?b.area+'/'+b.id:''
   readout.classList.toggle('blocked',!!b)
 }
 function picked(ray,limit){
   const b=env.pick(ray,limit),el=$('#district-picked')
   el.hidden=!b
   if(!b)return false
   const detail=areas[b.area].height?'模拟高度 ':b.area==='west'?'':'估高 '
   const size=b.area==='icbc'&&b.id==='主楼'?'约 '+b.w+' × '+b.d+' m　':''
   const height=b.rise?'檐口约 '+b.h+' m　屋脊约 '+(b.h+b.rise).toFixed(1)+' m':detail+Number(b.h.toFixed(2))+' m'
   const value=title(b)+'　'+size+height
   if(value!==pickedKey)el.textContent=value
   pickedKey=value
   return true
 }
 stage.dataset.context=pack().toString()
 if(query.get('panel')==='district')open(true)
 if(query.get('panel')==='sun'&&$('#sun-panel').hidden)sun.click()
 return {frame,picked,track,pack,env}
}
