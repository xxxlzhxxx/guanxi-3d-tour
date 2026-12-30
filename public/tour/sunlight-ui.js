import {panoramaGLSL} from './panorama.js?v=2603';
import * as T from 'three';
import {SITE,solarPosition,dayEvents,seasonDates,clockTime,beijingDate,validDate,directionName} from './solar.js?v=32';
const clamp=T.MathUtils.clamp, smooth=T.MathUtils.smoothstep;
const col=x=>new T.Color(x);
function skyDome(scene){
 const u={skyPanorama:{value:scene.environment},sunDir:{value:new T.Vector3()},zenith:{value:col(0x7faacb)},horizon:{value:col(0xe9e7d9)},glow:{value:col(0xffe5b9)},power:{value:1}};
 const mat=new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,depthTest:false,
 vertexShader:'varying vec3 ray; void main(){ray=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
 fragmentShader:panoramaGLSL+`varying vec3 ray;uniform sampler2D skyPanorama;uniform vec3 sunDir,zenith,horizon,glow;uniform float power;
 void main(){vec3 d=normalize(ray);float z=clamp(d.y,0.,1.),v=clamp(dot(d,sunDir),-1.,1.);
 vec3 sky=mix(horizon,zenith,pow(z,.45));float edge=max(fwidth(v),.000002);
 // Anchor the panorama at the photographed sun azimuth. The simulated
 // solar position, never the HDR highlight, determines the direct light.
 vec2 frame=normalize(sunDir.xz+vec2(.000001));
 vec2 dir=vec2(dot(d.xz,frame),dot(d.xz,vec2(-frame.y,frame.x)));
 vec2 uv=vec2(atan(dir.y,dir.x)*.15915494+.595,asin(z)*.31830989+.5);
 vec3 clouds=panoramaSample(skyPanorama,uv).rgb;
 vec3 weather=clouds/(.80+.34*clouds);
 sky=mix(sky,weather,.64*smoothstep(.015,.25,z)*smoothstep(-.03,.34,sunDir.y));
 float disk=smoothstep(.999989-edge,.999989+edge,v);
 sky+=glow*power*(.32*exp(-16.*(1.-v))+.38*exp(-200.*(1.-v))+5.*disk)*smoothstep(-.007,.003,d.y);
 gl_FragColor=vec4(sky,1.);
 #include <tonemapping_fragment>
 // At zero elevation match the linear fog colour before output encoding.
 gl_FragColor.rgb=mix(horizon,gl_FragColor.rgb,smoothstep(0.,.119,z));
 #include <colorspace_fragment>
 }`});
 const dome=new T.Mesh(new T.SphereGeometry(1,40,24),mat);dome.frustumCulled=false;dome.renderOrder=-1e7;dome.visible=false;scene.add(dome);return {dome,u};
}
export function installSunlight({stage,renderer,scene,model,hemi,sun,fill,facades,water,invalidate}){
 const $=s=>document.querySelector(s),btn=$('#sun-toggle'),panel=$('#sun-panel'),date=$('#sun-date'),time=$('#sun-time'),play=$('#sun-play');
 const {dome,u}=skyDome(scene), orig={sun:sun.position.clone(),sunColor:sun.color.clone(),hemiColor:hemi.color.clone(),earth:hemi.groundColor.clone(),env:scene.environmentIntensity,s:sun.intensity,h:hemi.intensity,f:fill.intensity};
 const query=new URLSearchParams(location.search);
 if(!query.has('sun'))query.set('sun','1');
 if(!query.has('date'))query.set('date','2026-12-20');
 if(!query.has('time'))query.set('time','13:15');
 const center=new T.Vector3(0,14,-5),dir=new T.Vector3();
 const objects=[],casters=[];let treeCount=0;
 model.traverse(o=>{if(!o.isMesh)return;
   const m=o.material, opaque=!m.transparent || (m.alphaTest||0)>.02;
   const residential=/^B\d\d/.test(o.name);
   const solid=residential ? opaque&&!/窗框|横缝|竖缝|细缝|滴水|扶手|压条|压线/.test(o.name)
      : o.userData.solarCanopy || o.userData.navigation_trunk_radius || (!o.isInstancedMesh && opaque && /抬板|挑檐|门厅|门庭|大门|廊|亭|屋面|园墙|围墙|景墙|配套|地库|会所|车库|门楼|单元门|构架|伞面|桥|叠石|景石|树岛|湿岩|驳岸|石狮|岸石|松针|古松|景松|石墙|挡墙|树冠|太湖石|置石|草坡护肩/.test(o.name));
   objects.push(o);if(solid)casters.push(o);
   if(o.userData.treeBatch)treeCount+=o.count;
   else if(o.userData.navigation_trunk_radius)treeCount++;
 });
 stage.dataset.sunCasters=String(casters.length);stage.dataset.canopyShadows=String(treeCount);
 const resolution=Math.min(renderer.capabilities.maxTextureSize,matchMedia('(max-width:720px)').matches?2048:4096);
 sun.shadow.mapSize.set(resolution,resolution);
 Object.assign(sun.shadow.camera,{left:-240,right:240,top:225,bottom:-225,near:1,far:1601});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.000034;sun.shadow.normalBias=.055;sun.shadow.radius=2.32;
 sun.shadow.autoUpdate=false;renderer.shadowMap.type=T.PCFShadowMap;scene.add(sun.target);
 let active=false,timer=null,events=null,savedDate='';
 const today=beijingDate(),rawTime=query.get('time')||'';
 date.value=validDate(query.get('date'))?query.get('date'):today;
 time.value=/^([01]\d|2[0-3]):[0-5]\d$/.test(rawTime)?(Number(rawTime.slice(0,2))*60+Number(rawTime.slice(3))):720;
 function dirty(){sun.shadow.needsUpdate=true;water.lightChanged(u,sun);invalidate();}
 // Cover the entire light ray to distant casters. Only broaden the lateral
 // shadow footprint for the district aerial, preserving close-up resolution.
 let lightDistance=800
 function point(){
   sun.target.position.copy(center)
   sun.position.copy(center).addScaledVector(u.sunDir.value,lightDistance)
 }
 // Fit a single shadow map to the area of interest. The estate and apartment
 // views retain their original texel size. No new render targets for the west.
 function wide(on,focus){
   const [cx,cz,r]=focus??[0,on?65:-5,0]
   center.set(cx,14,cz)
   const x=r||(on?653:240),y=r||(on?643:225)
   lightDistance=Math.max(800,r*1.36)
   Object.assign(sun.shadow.camera,{left:-x,right:x,bottom:-y,top:y,far:lightDistance*2+1})
   sun.shadow.camera.updateProjectionMatrix();point();dirty()
 }
 function defaultLight(){
  scene.environmentRotation.y=0;sun.castShadow=true;sun.shadow.intensity=.88;
  u.sunDir.value.copy(orig.sun).normalize();u.zenith.value.setHex(0x779fc4);
  u.horizon.value.setHex(0xd4e1eb);u.glow.value.copy(orig.sunColor);u.power.value=.79;
  scene.fog.color.copy(u.horizon.value);facades(false,1,{dir:u.sunDir,zenith:u.zenith,horizon:u.horizon,color:u.glow,power:u.power});
  point();dirty();
 }
 function refresh(){
  if(!active)return; const dateValue=date.value; if(!validDate(dateValue))return;
  const minutes=Number(time.value),p=solarPosition(dateValue,minutes),h=p.height;
  if(savedDate!==dateValue){savedDate=dateValue;events=dayEvents(dateValue);for(const k of ['rise','noon','set'])$('#sun-'+k).textContent=clockTime(events[k]);
   const dates=seasonDates(Number(dateValue.slice(0,4)));for(const b of panel.querySelectorAll('[data-season]'))b.setAttribute('aria-pressed',String(dates[Number(b.dataset.season)]===dateValue));}
  const daylight=smooth(h,-6,12), high=smooth(h,0,35),twilight=smooth(h,-8,.5);
  const warmth=1-smooth(h,2,23);
  dir.fromArray(p.vector);u.sunDir.value.copy(dir);point();
  sun.color.copy(col(0xfff3df)).lerp(col(0xffac75),warmth);
  sun.intensity=h>0?3.25*(1-Math.exp(-Math.max(0,Math.sin(h*Math.PI/180))*8)):0;
  sun.castShadow=h>0;sun.shadow.intensity=.945;hemi.intensity=.18+.78*daylight+.23*high;
  hemi.color.copy(col(0x7f98be)).lerp(col(0xddeaff),daylight);
  hemi.groundColor.copy(col(0x343b50)).lerp(col(0xb39f88),daylight);
  fill.intensity=0;scene.environmentIntensity=.014+.405*daylight;

  u.sunDir.value.copy(dir);u.power.value=twilight;u.zenith.value.copy(col(0x151e32)).lerp(col(0x6089b0),daylight);
  u.horizon.value.copy(col(0x232c42)).lerp(col(0xe9b395),twilight).lerp(col(0xbacbd4),smooth(h,-1,15));
  scene.environmentRotation.y=.597-Math.atan2(dir.z,dir.x);
  u.glow.value.copy(sun.color);scene.fog.color.copy(u.horizon.value);
  facades(true,.025+.87*daylight,{dir:u.sunDir,zenith:u.zenith,horizon:u.horizon,color:u.glow,power:u.power});
  const state=h>0?(h<12?'低角度日光':'日间直射'):(h>=-6?'曙暮光':'夜间');
  $('#sun-clock').value=clockTime(minutes);time.setAttribute('aria-valuetext',clockTime(minutes)+' 北京时间');
  $('#sun-az').textContent=directionName(p.azimuth)+' '+Math.round(p.azimuth)%360+'°';$('#sun-alt').textContent=h.toFixed(1)+'°';$('#sun-state').textContent=state;
  btn.querySelector('span').textContent='日照 · '+clockTime(minutes);
  stage.dataset.sunDate=dateValue;stage.dataset.sunTime=clockTime(minutes);stage.dataset.sunVector=p.vector.map(v=>v.toFixed(5)).join(',');stage.dataset.sunHeight=h.toFixed(3);
  stage.dataset.directSun=String(sun.intensity>0);dirty();
 }
 function stop(){if(timer!==null)clearInterval(timer);timer=null;play.textContent='播放一天';play.setAttribute('aria-pressed','false');}
 function open(show){panel.hidden=!show;btn.setAttribute('aria-expanded',String(show));if(!show)stop();}
 function mode(on){
  if(active===on)return;active=on;stage.dataset.sun=on?'simulated':'original';btn.dataset.on=String(on);

  if(on){refresh();return;}
  stop();sun.position.copy(orig.sun);sun.target.position.set(0,0,0);sun.color.copy(orig.sunColor);sun.intensity=orig.s;hemi.color.copy(orig.hemiColor);hemi.groundColor.copy(orig.earth);hemi.intensity=orig.h;fill.intensity=orig.f;scene.environmentIntensity=orig.env;defaultLight();
  btn.querySelector('span').textContent='日照模拟';delete stage.dataset.directSun;invalidate();
 }
 renderer.shadowMap.enabled=true;dome.visible=true;
 for(const o of objects)o.receiveShadow=true;
 for(const o of casters)o.castShadow=true;
 defaultLight();
 stage.dataset.sun='original';btn.disabled=false;
 btn.onclick=()=>{if(panel.hidden){mode(true);open(true);}else open(false);};
 $('#sun-close').onclick=()=>{open(false);btn.focus();};
 $('#sun-off').onclick=()=>{mode(false);open(false);btn.focus();};
 date.onchange=()=>{stop();if(!validDate(date.value))date.value=savedDate||today;refresh();};
 time.oninput=()=>{stop();refresh();};
 for(const b of panel.querySelectorAll('[data-season]'))b.onclick=()=>{stop();date.value=seasonDates(Number((date.value||today).slice(0,4)))[Number(b.dataset.season)];refresh();};
 $('#sun-now').onclick=()=>{stop();const ms=Date.now(),bj=new Date(ms+8*3600000);date.value=beijingDate(ms);time.value=bj.getUTCHours()*60+bj.getUTCMinutes();refresh();};
 play.onclick=()=>{if(timer!==null){stop();return;}time.value=Math.max(0,Math.floor(events.rise)-25);refresh();play.textContent='暂停';play.setAttribute('aria-pressed','true');
  timer=setInterval(()=>{const end=Math.min(1439,Math.ceil(events.set)+25);time.value=Math.min(end,Number(time.value)+10);refresh();if(Number(time.value)>=end)stop();},380);};
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();open(false);btn.focus();}e.stopPropagation();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
 if(query.get('sun')==='1'){mode(true);open(true);}
 return {dirty,wide,example(){
    stop();date.value='2026-12-22';time.value=940
    if(!active)mode(true);else refresh()
    open(true)
 },resetWinter(){
    stop();open(false);date.value='2026-12-20';time.value=795;
    if(!active)mode(true);else refresh();
 }};
}
