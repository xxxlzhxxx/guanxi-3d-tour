import {panoramaGLSL} from './panorama.js?v=2603';
import {assetFetch as fetch,packedGLB} from './packed.js';
import * as T from 'three';
const base='./facade-v33/';
async function bundle(name){
 for(let attempt=0;;attempt++)try{
  const response=await fetch(base+name+(name==='glass-atlas.bin'?'?v=36':''));if(!response.ok)throw Error(name+' HTTP '+response.status);
  const b=await response.arrayBuffer(),dv=new DataView(b),n=dv.getUint32(0,true);
  if(n<1||n>128)throw Error('立面数据目录异常');
  const out=[];let off=4+n*4;
  for(let i=0;i<n;i++){const len=dv.getUint32(4+i*4,true);out.push(new Uint8Array(b,off,len));off+=len;}
  if(off!==b.byteLength)throw Error('立面文件不完整');return out;
 }catch(err){if(attempt)throw err;await new Promise(r=>setTimeout(r,180));}
}
export async function loadFacadeDetail(gltf,roots,stage){
 const query=new URLSearchParams(location.search),useAO=query.get('ao')!=='0',useGlass=query.get('reflections')!=='0';
 const [spec,ao,images]=await Promise.all([(await fetch(base+'probes.json')).json(),useAO?bundle('housing-ao.bin'):[],useGlass?bundle('glass-atlas.bin'):[]]);
 const loader=new T.TextureLoader(),sites=[];
 for(let i=0;i<spec.sites.length;i++){const p=spec.sites[i];if(!useGlass){sites.push(p);continue;}
  const url=URL.createObjectURL(new Blob([images[i]],{type:'image/webp'}));
  try{const texture=await loader.loadAsync(url);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=T.RepeatWrapping;texture.anisotropy=4;
   sites.push({...p,texture,desc:new T.Vector4(p.xz[0],p.xz[1],...p.heights)});
  }finally{URL.revokeObjectURL(url);}
 }
 const towers=new Map();let samples=0,primitives=0;
 for(const [id,root] of roots){
  const sides=spec.towers[id],info={north:sites[sides.north],south:sites[sides.south],useGlass,useAO};towers.set(id,info);
  if(!useAO)continue;
  const buffer=await new Response(new Blob([ao[id-1]]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),size=new DataView(buffer).getUint32(0,true),off=4+size;
  const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)));
  if(meta.tower!==id||off+meta.atlasOffset+meta.width*meta.height!==buffer.byteLength)throw Error('立面遮蔽尺寸不符 '+id);
  const tex=new T.DataTexture(new Uint8Array(buffer,off+meta.atlasOffset,meta.width*meta.height),meta.width,meta.height,T.RedFormat);
  tex.colorSpace=T.NoColorSpace;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=4;tex.generateMipmaps=true;tex.needsUpdate=true;info.map=tex;
  const by=new Map(meta.entries.map(e=>[e[0]+'/'+e[1],e]));let got=0;
  root.traverse(mesh=>{if(!mesh.isMesh)return;
   const ix=gltf.parser.associations.get(mesh),e=by.get(ix?.meshes+'/'+ix?.primitives);
   if(!e||mesh.geometry.attributes.position.count!==e[2])throw Error('立面与光照数据不匹配：'+id+'/'+mesh.name);
   const geo=mesh.geometry;geo.setAttribute('surfaceVisibility',new T.BufferAttribute(new Uint8Array(buffer,off+e[3],e[2]),1,true));
   if(e[4]>=0)geo.setAttribute('surfaceUV',new T.BufferAttribute(new Uint16Array(buffer,off+e[4],2*e[2]),2,true));
   got++;
  });if(got!==by.size)throw Error('立面遮蔽覆盖不完整 '+id);
  samples+=meta.patchSamples+meta.vertexSamples;primitives+=got;
 }
 stage.dataset.aoSamples=String(samples);stage.dataset.aoPrimitives=String(primitives);
 stage.dataset.reflectionLocations=String(useGlass?sites.length:0);return towers;
}
export function bindSurfaceAO(mat,info,patches,pane){
 if(!info.useAO)return;
 const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey(),amount=pane?.62:.88;
 mat.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.vertexShader='attribute float surfaceVisibility; varying float vVisibility;\n'+(patches?'attribute vec2 surfaceUV; varying vec2 vSurfaceUV;\n':'')+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vVisibility=surfaceVisibility;'+(patches?'vSurfaceUV=surfaceUV;':''));
  if(patches)shader.uniforms.surfaceAtlas={value:info.map};
  shader.fragmentShader='varying float vVisibility;\n'+(patches?'varying vec2 vSurfaceUV; uniform sampler2D surfaceAtlas;\n':'')+shader.fragmentShader
   .replace('#include <aomap_fragment>',`#include <aomap_fragment>
    float detailVisible=clamp(vVisibility${patches?'*textureLod(surfaceAtlas,vSurfaceUV,clamp(log2(max(length(fwidth(vSurfaceUV)*vec2(textureSize(surfaceAtlas,0))),1.)),0.,2.)).r':''},0.,1.);
    float contactVisibility=mix(1.,detailVisible,${amount.toFixed(2)});
    reflectedLight.indirectDiffuse*=contactVisibility;
    reflectedLight.indirectSpecular*=mix(1.,contactVisibility,.44);
    #ifdef USE_CLEARCOAT
     clearcoatSpecularIndirect*=mix(1.,contactVisibility,.30);
    #endif`);
 };
 mat.customProgramCacheKey=()=>key+'-baked-v33-'+(patches?1:0)+'-'+amount;
}
export function glassUniforms(){
 return {dir:{value:new T.Vector3(-270,325,225).normalize()},zenith:{value:new T.Color(0x78a1c5)},horizon:{value:new T.Color(0xdbe4e5)},color:{value:new T.Color(0xffedd7)},power:{value:.70}};
}
export function bindGlass(mat,b,info,u,level,kind){
 const south=new T.Vector2(Math.sin(b.angle),Math.cos(b.angle)),center=new T.Vector2(b.position[0],-b.position[1]);
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{reflectionN:{value:info.north.texture},reflectionS:{value:info.south.texture},probeN:{value:info.north.desc},probeS:{value:info.south.desc},buildingSouth:{value:south},buildingCenter:{value:center},reflSun:u.dir,reflZenith:u.zenith,reflHorizon:u.horizon,reflWarm:u.color,reflPower:u.power,sceneLevel:level});
  shader.vertexShader='varying vec3 glassWorld;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n glassWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader=panoramaGLSL+`varying vec3 glassWorld;
   uniform sampler2D reflectionN,reflectionS;uniform vec4 probeN,probeS;uniform vec2 buildingSouth,buildingCenter;
   uniform vec3 reflSun,reflZenith,reflHorizon,reflWarm;uniform float reflPower,sceneLevel;
   vec2 paneUV(vec3 d){return vec2(atan(d.z,d.x)*.1591549431+.5,clamp(asin(clamp(d.y,-1.,1.))*.3183098862+.5,.003,.997));}
   vec4 sampleCourtyard(bool southSide,vec3 ray){
    vec4 probe=southSide?probeS:probeN;
    float dist=mix(43.,clamp(-glassWorld.y/min(-.001,ray.y),2.,75.),smoothstep(.1,.57,-ray.y));
    vec3 hit=glassWorld+ray*dist;
    vec2 low=paneUV(normalize(hit-vec3(probe.x,probe.z,probe.y)));
    vec2 high=paneUV(normalize(hit-vec3(probe.x,probe.w,probe.y)));
    vec4 a=panoramaSample(reflectionS,reflectionN,southSide,vec2(low.x,.5+.5*low.y));
    vec4 b=panoramaSample(reflectionS,reflectionN,southSide,vec2(high.x,.5*high.y));
    float t=smoothstep(probe.z,probe.w,glassWorld.y);
    return vec4(mix(a.rgb*a.a,b.rgb*b.a,t),mix(a.a,b.a,t));
   }
   `+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 eye=normalize(cameraPosition-glassWorld),wn=normalize(inverseTransformDirection(normal,viewMatrix)),ray=reflect(-eye,wn);
    float side=dot(wn.xz,buildingSouth);
    bool southSide=abs(side)>.35 ? side>0. : dot(glassWorld.xz-buildingCenter,buildingSouth)>0.;
    vec4 p=sampleCourtyard(southSide,ray);
    float skyY=clamp(ray.y,0.,1.),sunCos=clamp(dot(ray,reflSun),-1.,1.);
    vec3 sky=mix(reflHorizon,reflZenith,pow(skyY,.42));
    sky+=reflWarm*reflPower*(.18*exp(22.*(sunCos-1.))+.50*exp(280.*(sunCos-1.)));
    vec3 outside=sky*(1.-p.a)+p.rgb*sceneLevel*1.25;
    ${info.useAO?'outside*=mix(1.,contactVisibility,.25);':''}
    float f=pow(1.-clamp(abs(dot(wn,eye)),0.,1.),3.2);
    outgoingLight=mix(outgoingLight,outside,${kind==='guard'?'.12+.51*f':kind==='back'?'.30+.54*f':'.40+.50*f'});
    diffuseColor.a=${kind==='guard'?'.22+.43*f':'clamp(diffuseColor.a+.10+.29*f,0.,.95)'};
    #include <opaque_fragment>`);
 };
 mat.customProgramCacheKey=()=>'guanxi-local-glass-v34-'+kind+'-'+Number(info.useAO);
}
