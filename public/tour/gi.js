import {assetFetch as fetch,packedGLB} from './packed.js';
import * as T from 'three';
const X=76,Y=19,Z=84;
export const gi={irradianceVolume:{value:null},enableBounce:{value:0},sunDepth:{value:null},windowShadow:{value:0}};
let fixed, furnished, fixedSun;
export async function loadGI(){
    [fixed,furnished]=await Promise.all(['gi','gi-full'].map(loadField));
    const r=await fetch('./d1/sun.bin');
    const bytes=new Uint8Array(await r.arrayBuffer());
    if(!r.ok||bytes.length!==2048*512*2)throw Error('窗影数据未能载入');
    const map=new T.DataTexture(bytes,2048,512,T.RGFormat);
    map.needsUpdate=true;
    bakedDepth=gi.sunDepth.value=map;
    selectLayout(true);
}
export function selectLayout(full){
    fixedSun=full;dirtyDepth=true;
    gi.irradianceVolume.value=full?furnished:fixed;
    document.getElementById('stage').dataset.giLayout=full?'full':'fixed';
}
async function loadField(key){
    const r=await fetch('./d1/'+key+'.bin');
    if(!r.ok)throw Error('光照数据未能载入');
    const pixels=new Uint8Array(await r.arrayBuffer());
    if(pixels.length!==X*Y*Z*6*4)throw Error('光照尺寸不匹配');
    const map=new T.Data3DTexture(pixels,X,Y,Z*6);
    map.minFilter=map.magFilter=T.LinearFilter;
    map.needsUpdate=true;
    return map;
}
export const sampleGI=`
uniform highp sampler3D irradianceVolume;
uniform float enableBounce;
uniform mat4 toLocal;
uniform sampler2D sunDepth;
uniform float windowShadow;
float sunshine(vec3 p,vec3 n){
    vec3 s=vec3(.33887731,.42004864,.84185587);
    float cosine=dot(n,s);
    vec2 plane=p.xy+(s.xy/s.z)*(12.505-p.z);
    vec2 uv=plane/vec2(14.,2.7);
    if(cosine<.015 || min(uv.x,uv.y)<0. || max(uv.x,uv.y)>1.)return 0.;
    vec2 dims=vec2(2048.,512.);
    float penumbra=clamp((11.8-p.z)*.0048,.008,.024);
    float sum=0.;
    for(int i=0;i<16;i++){
        float a=float(i)*2.399963;
        vec2 ofs=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/16.)*penumbra;
        vec2 cell=floor((uv+ofs/vec2(14.,2.7))*dims);
        vec2 dxy=((cell+.5)/dims-uv)*vec2(14.,2.7);
        float depth=dot(texelFetch(sunDepth,ivec2(clamp(cell,vec2(0.),dims-1.)),0).rg,vec2(1.,256.))*(255./4096.);
        float receiver=p.z-dot(n.xy,dxy)*s.z/max(cosine,.12);
        sum+=smoothstep(-.004,.001,receiver-depth+.003);
    }
    return cosine*sum*(1./16.)*(1.-smoothstep(2.684,2.7,plane.y));
}
vec3 hemiLobe(vec3 uvw,float lobe){
    vec3 c=texture(irradianceVolume,vec3(uvw.xy,(uvw.z+lobe)/6.)).rgb;
    return c*c*1.65;
}
vec3 daylightAt(vec3 p,vec3 n){
    vec3 uvw=(p+.133*n)/vec3(10.7,2.7,11.8);
    uvw=clamp(uvw,vec3(.5)/vec3(76.,19.,84.),1.-vec3(.5)/vec3(76.,19.,84.));
    vec3 w=n*n;
    return w.x*hemiLobe(uvw,n.x<0.?1.:0.)+w.y*hemiLobe(uvw,n.y<0.?3.:2.)+w.z*hemiLobe(uvw,n.z<0.?5.:4.);
}
`;
export const shadeGI=`
if(enableBounce>.5 && insideP.z>0. && insideP.z<11.8) {
    vec3 localNormal=normalize(mat3(toLocal)*wn);
    vec3 irradiance=daylightAt(insideP,localNormal);
    vec3 daylightApprox=vec3(.84,.93,1.)*(.06+.66*vis.y)+vec3(.76,.85,1.)*.58*lightwell;
    vec3 electric=max(vec3(0.),fill-daylightApprox*day);
    vec3 albedo=diffuseColor.rgb*(1.-metalnessFactor*.75);
    vec3 spec=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
    vec3 indirect=irradiance*1.98;
    vec3 sunDiffuse=reflectedLight.directDiffuse;
    if(windowShadow>.5) sunDiffuse=albedo*vec3(1.,.886,.735)*sunshine(insideP,localNormal)*2.15;
    vec3 candidate=(sunDiffuse*1.52+spec*.68)*(.16+.84*ao)
                   +albedo*(.60*electric+indirect+.047)*pow(ao,1.1);
    candidate+=albedo*.09*lamps*max(localNormal.y,0.);
    outgoingLight=mix(outgoingLight,candidate,day*.88);
}
`;
// Once the layout changes, project the current opaque surfaces onto the balcony
// plane. The C++ volume with no movable furniture is then used for sky bounce.
let refreshDepth=()=>{};
let dirtyDepth=true, bakedDepth;
export function trackSun(scene,unit,renderer,toLocal){
    const camera=new T.Camera();
    camera.layers.set(27);
    const target=new T.WebGLRenderTarget(2048,512,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
    const mat=new T.ShaderMaterial({
        uniforms:{toLocal}, side:T.DoubleSide,
        vertexShader:`
            uniform mat4 toLocal; varying float z;
            void main(){
                vec3 p=(toLocal*modelMatrix*vec4(position,1.)).xyz;
                z=p.z;
                vec2 plane=p.xy+vec2(.33887731,.42004864)/.84185587*(12.505-p.z);
                gl_Position=vec4(plane/vec2(7.,1.35)-1.,1.-2.*z/12.505,1.);
            }`,
        fragmentShader:`
            varying float z;
            void main(){
                float h=floor(4096.*z+.5);
                gl_FragColor=vec4(mod(h,256.)/255.,floor(h/256.)/255.,0.,1.);
            }`
    });
    refreshDepth=()=>{
        if(fixedSun){gi.sunDepth.value=bakedDepth;return;}
        if(!dirtyDepth)return;
        const bg=scene.background, override=scene.overrideMaterial, rt=renderer.getRenderTarget();
        const shadow=renderer.shadowMap,auto=shadow.autoUpdate,needed=shadow.needsUpdate;
        const touched=[];
        try{
            unit.traverseVisible(m=>{
                if(!m.isMesh||m.material.transparent||m.userData.slide||m.userData.cabinet||m.material.name==='D1.light')return;
                touched.push([m,m.frustumCulled]);m.layers.enable(27);m.frustumCulled=false;
            });
            scene.background=new T.Color(0);scene.overrideMaterial=mat;
            shadow.autoUpdate=shadow.needsUpdate=false;
            renderer.setRenderTarget(target);renderer.render(scene,camera);
            gi.sunDepth.value=target.texture;
            dirtyDepth=false;
        }finally{
            for(const [m,cull] of touched){m.layers.disable(27);m.frustumCulled=cull;}
            scene.background=bg;scene.overrideMaterial=override;
            shadow.autoUpdate=auto;shadow.needsUpdate=needed;renderer.setRenderTarget(rt);
        }
    };
}

export function compareUI(stage,solar,exterior){
    const buttons=Array.from(document.querySelectorAll('[data-gi]'));
    const shade=document.getElementById('win-effect'), reset=document.getElementById('gi-reset');
    const query=new URLSearchParams(location.search);
    let b=query.get('gi')!=='0', previous='';
    reset.onclick=()=>{b=true;solar.resetWinter();};
    shade.checked=query.get('shadow')!=='0';
    shade.onchange=()=>solar.dirty();
    function choose(on){b=on;solar.dirty();}
    buttons.forEach(btn=>btn.onclick=()=>choose(btn.dataset.gi==='1'));
    window.addEventListener('keydown',e=>{
        if(e.code==='KeyG'&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!buttons[1].disabled
           &&!e.target.matches('input,textarea,[contenteditable="true"]'))choose(!b);
    });
    return (view,flat)=>{
        const winter=stage.dataset.sun==='simulated'&&stage.dataset.sunDate==='2026-12-20'&&stage.dataset.sunTime==='13:15';
        const room=view==='home'&&Number(flat)%2===0;
        const valid=winter&&(!!exterior||room);
        const on=valid&&b;
        const key=[winter,room,view,on].join('/');
        if(previous!==key){
            previous=key;
            reset.hidden=winter;
            shade.parentElement.hidden=!room;
            buttons[1].disabled=!valid;
            buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.gi)===Number(on))));
            document.getElementById('gi-help').textContent=!winter?'其他时刻使用原版':!exterior?'全区地图未载入':view==='home'&&!room?'仅窗外 · G 切换':'按 G 切换';
            exterior?.(on);
            stage.dataset.estateGI=on&&exterior?'1':'0';
            stage.dataset.gi=Number(on);
        }
        gi.enableBounce.value=on&&room?1:0;
        shade.disabled=!on||!room;
        gi.windowShadow.value=on&&room&&shade.checked?1:0;
        if(gi.windowShadow.value)refreshDepth();
        stage.dataset.windowShadow=gi.windowShadow.value?(fixedSun?'baked':'live'):'off';
    };
}
