import {assetFetch as fetch,packedGLB} from './packed.js';
import * as T from 'three';

// See bake.cpp. The camera can move freely. Only the light configuration is fixed.
const horizon=new T.DataTexture(new Float32Array(2048).fill(-1000),2048,1,T.RedFormat,T.FloatType);
horizon.needsUpdate=true;
export function contextShadow(values){
    horizon.image.data.set(values);
    horizon.needsUpdate=true;
}
const uniforms={districtHorizon:{value:horizon},estateGround:{value:null},estateField:{value:null},estateDepth:{value:null},estateOn:{value:0}};
const vertex=`
    vec4 estatePoint=vec4(transformed,1.);
    #ifdef USE_INSTANCING
        estatePoint=instanceMatrix*estatePoint;
    #endif
    vEstate=(modelMatrix*estatePoint).xyz;
`;
const fragment=`
varying vec3 vEstate;
uniform highp sampler3D estateField;
uniform highp sampler2D estateDepth;
uniform highp sampler2D estateGround;
uniform highp sampler2D districtHorizon;
uniform float estateOn;
const vec3 estateSun=vec3(-.33887731,.42004864,.84185587);
vec3 skyLobe(vec3 q,float face){
    vec3 c=texture(estateField,vec3(q.xy,(q.z+face)/6.)).rgb;
    return c*c*1.65;
}
vec3 bounceLight(vec3 p,vec3 n){
    // Probe centres in metres, with closer vertical spacing near paths and the sunken garden.
    p+=n*vec3(1.18,mix(.68,2.55,smoothstep(7.,12.,p.y)),1.18);
    float level=p.y<=7.5?p.y+4.:p.y<10.5?11.5+(p.y-7.5)/3.:12.5+(p.y-10.5)*.2;
    vec3 q=vec3(p.x+220.,p.z+176.,clamp(level,.5,23.5))/vec3(440.,352.,24.);
    vec3 w=n*n;
    // Flat elevations and paving need just one of the six lobes.
    if(w.y>.9998)return skyLobe(q,n.y<0.?3.:2.);
    if(w.x>.9998)return skyLobe(q,n.x<0.?1.:0.);
    if(w.z>.9998)return skyLobe(q,n.z<0.?5.:4.);
    return w.x*skyLobe(q,n.x<0.?1.:0.)+w.y*skyLobe(q,n.y<0.?3.:2.)+w.z*skyLobe(q,n.z<0.?5.:4.);
}
float directVisibility(vec3 p,vec3 n,float cosine){
    if(cosine<.02)return 0.;
    vec3 right=normalize(cross(vec3(0.,1.,0.),estateSun));
    vec3 up=cross(estateSun,right);
    vec2 extent=vec2(544.,288.),dims=vec2(6144.,3072.);
    vec2 uv=(vec2(dot(p,right),dot(p,up)-24.)/extent+.5)*dims-.5;
    vec2 base=floor(uv),frac=fract(uv);
    vec2 slope=-vec2(dot(n,right),dot(n,up))/max(cosine,.15)*extent/dims;
    float receiver=dot(p,estateSun)+320.035;
    float lit=0.;
    for(int y=0;y<2;y++)for(int x=0;x<2;x++){
        vec2 s=vec2(float(x),float(y)), delta=s-frac;
        vec2 weight=1.-abs(delta);
        vec2 bytes=texelFetch(estateDepth,ivec2(base+s),0).rg;
        float depth=dot(bytes,vec2(2.55,652.8));
        lit+=weight.x*weight.y*smoothstep(-.054,.054,receiver+dot(slope,delta)-depth);
    }
    if(p.x>=-175.67 && p.z<=136.){
        float roof=texture2D(districtHorizon,vec2(dot(p,right)/544.+.5,.5)).r;
        lit*=smoothstep(-.36,.36,dot(p,up)-roof);
    }
    return lit;
}
`;
const shade=`
if(estateOn>.5){
    vec3 Nsite=inverseTransformDirection(normal,viewMatrix);
    vec3 Nplane=normalize(cross(dFdx(vEstate),dFdy(vEstate)));
    if(dot(Nplane,Nsite)<0.)Nplane=-Nplane;
    vec3 bounce=bounceLight(vEstate,Nplane);
    vec3 matte=diffuseColor.rgb*(1.-metalnessFactor);
    float ndl=max(dot(Nsite,estateSun),0.);
    float visibility=directVisibility(vEstate,Nplane,dot(Nplane,estateSun));
    // Retain part of the dynamic sky fill for recessed entrances and thin leaves.
    vec3 fill=reflectedLight.indirectDiffuse;
    vec3 scattered=matte*(.065+sqrt(bounce)*vec3(.43,.429,.435));
    #ifdef ESTATE_LEAF
        vec3 upper=bounceLight(vEstate,vec3(0.,1.,0.));
        scattered=matte*(.23+sqrt(.55*bounce+.45*upper)*vec3(.54,.54,.475));
        ndl=.72*ndl+.28*abs(dot(Nsite,estateSun));
    #endif
    reflectedLight.indirectDiffuse=.28*fill+scattered;
    #ifndef REBUILT_WALK
    if(vEstate.y<5.&&abs(vEstate.x)<200.&&abs(vEstate.z)<160.){
        vec2 ground=texture(estateGround,vEstate.xz/vec2(400.,320.)+.5).rg;
        float height=ground.y*10.2-5.;
        float local=(1.-smoothstep(.065,.58,abs(vEstate.y-height)));
        float amount=local*mix(.5,1.,max(Nplane.y,0.));
        reflectedLight.indirectDiffuse*=mix(1.,max(.27,ground.r*ground.r),amount);
        reflectedLight.indirectSpecular*=mix(1.,ground.r,amount);
    }
    #endif
    reflectedLight.directDiffuse=matte*vec3(1.19,1.01,.78)*ndl*visibility;
    reflectedLight.indirectSpecular*=clamp(.67+.4*bounce.y,.68,1.07);
    reflectedLight.directSpecular*=mix(.06,1.0,visibility);
}
#ifdef ESTATE_LEAF
 #if NUM_DIR_LIGHTS > 0
    // Thin foliage approximation, with a broad diffuse wrap and a soft
    // forward lobe through backlit laminae. Do not light opaque branches.
    vec3 L=directionalLights[0].direction;
    float chlorophyll=diffuseColor.g-diffuseColor.r*.76;
    float autumn=.58*diffuseColor.r-max(diffuseColor.g,diffuseColor.b);
    float lamina=smoothstep(.003,.09,max(chlorophyll,autumn));
    float back=max(0.,-dot(normal,L));
    float forward=pow(max(0.,dot(-L,normalize(vViewPosition))),3.);
    float thru=lamina*(.05+.15*back+.31*forward);
    reflectedLight.indirectDiffuse+=thru*diffuseColor.rgb*vec3(.88,1.,.46)*directionalLights[0].color;
 #endif
#endif
`;
// B already has a full-detail solar depth field. Skip the redundant
// real-time PCF lookup for this light, but keep Three's shading for A.
const lighting=T.ShaderChunk.lights_fragment_begin.replace(
    '( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap',
    '( estateOn < .5 && directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap'
);
function attach(material){
    const foliage=/Seed3D (elm|maple|scholar|shrub|crabapple|ash|peach|ginkgo)|蓬叶|地被|树冠|草叶|草穗|灌木|松针|篱冠|枝叶|浅叶|深叶|绿叶|金叶|红叶/.test(material.name);
    const old=material.onBeforeCompile, key=material.customProgramCacheKey();
    material.onBeforeCompile=function(shader,r){
        old.call(this,shader,r);
        // Courtyard clones can call the same hook on their source.
        if(shader.uniforms.estateField)return;
        Object.assign(shader.uniforms,uniforms);
        shader.vertexShader='varying vec3 vEstate;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n'+vertex);
        shader.fragmentShader=(foliage?'#define ESTATE_LEAF\n':'')+fragment+shader.fragmentShader.replace('#include <lights_fragment_begin>',lighting).replace('#include <aomap_fragment>',shade+'\n#include <aomap_fragment>');
    };
    material.customProgramCacheKey=()=>key+'-estate-v2-'+Number(foliage);
    material.needsUpdate=true;
}
async function pixels(name,size){
    const response=await fetch('./estate-'+name+'.bin');
    const bytes=new Uint8Array(await response.arrayBuffer());
    if(!response.ok||bytes.length!==size)throw Error('全区光照数据不完整');
    return bytes;
}
export async function installEstate(root,stage,renderer){
    const gl=renderer.getContext();
    if(renderer.capabilities.maxTextureSize<6144||gl.getParameter(gl.MAX_3D_TEXTURE_SIZE)<220)
        throw Error('显卡纹理尺寸不足');
    const [gi,sun,contact]=await Promise.all([pixels('gi',220*176*144*4),pixels('sun',6144*3072*2),pixels('ground',2560*2048*2)]);
    const field=new T.Data3DTexture(gi,220,176,144);
    field.minFilter=field.magFilter=T.LinearFilter;
    const ground=new T.DataTexture(contact,2560,2048,T.RGFormat);
    ground.minFilter=ground.magFilter=T.LinearFilter;
    ground.needsUpdate=true;
    uniforms.estateGround.value=ground;
    const map=new T.DataTexture(sun,6144,3072,T.RGFormat);
    map.needsUpdate=field.needsUpdate=true;
    uniforms.estateField.value=field;
    uniforms.estateDepth.value=map;
    const materials=new Set(),buildings=new Set();
    root.traverse(obj=>{
        if(!obj.isMesh)return;
        for(const m of [].concat(obj.material)){
            if(!m.isMeshStandardMaterial||m.transparent)continue;
            materials.add(m);
            for(let p=obj;p;p=p.parent)if(/^B\d\d$/.test(p.name))buildings.add(p.name);
        }
    });
    materials.forEach(attach);
    stage.dataset.estateTowers=buildings.size;
    stage.dataset.estateMaterials=materials.size;
    return enabled=>{uniforms.estateOn.value=Number(enabled);};
}
