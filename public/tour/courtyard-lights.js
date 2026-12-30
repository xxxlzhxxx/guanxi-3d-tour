import {panoramaGLSL} from './panorama.js?v=2603';
import * as T from 'three';

// Local spill from the forecourt's luminous fascia, pavilion ceilings and lower
// waterside glazing. These falloffs are illustrative and do not modify solar geometry.
export async function courtLights(root,sky,stage){
    const night=sky.night;
    const probes=[];
    if(new URLSearchParams(location.search).get('reflections')!=='0'){
        const loader=new T.TextureLoader();
        try{
            probes.push(...await Promise.all([0,1].map(async i=>{
                const map=await loader.loadAsync('./pool-glass-'+i+'.webp?v=37');
                map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;
                return {value:map};
            })));
        }catch(e){console.warn('临池全景未载入，保留玻璃本色',e);}
    }
    stage.dataset.poolProbes=String(probes.length);
    const variants=new Map();
    root.traverse(obj=>{
        if(!obj.isMesh||obj.isInstancedMesh||!obj.material.isMeshStandardMaterial)return;
        if(!/^(东主门|东门外|下沉水庭|一期曲水|一期水院亭|主园林|二期水庭|西入口)/.test(obj.name))return;
        const src=obj.material;
        if(obj.userData.fountain_role||obj.userData.navigation_surface==='water'&&!obj.userData.water_flow)return;
        if(/水庭池面细波|曲水松影|曲水浅滩|浅水|一期树影水面/.test(src.name))return;
        if(!variants.has(src)){
            const mat=src.clone(),glass=src.name==='临池浅青玻璃',cascade=!!obj.userData.water_flow;
            const pane=glass&&probes.length===2;
            if(pane){mat.color.setHex(0xaac4c1);mat.roughness=.21;mat.depthWrite=false;mat.forceSinglePass=true;mat.opacity=.30;}
            const baseKey=src.customProgramCacheKey();
            mat.onBeforeCompile=(s,renderer)=>{
                src.onBeforeCompile(s,renderer);
                if(pane)Object.assign(s.uniforms,{wallView:probes[0],endView:probes[1],skyRim:sky.rim,skyTop:sky.top});
                s.uniforms.courtNight=night;
                s.vertexShader='varying vec3 courtCoord;\n'+s.vertexShader.replace('#include <worldpos_vertex>',
                    '#include <worldpos_vertex>\n courtCoord=(modelMatrix*vec4(transformed,1.)).xyz;');
                s.fragmentShader=(pane?panoramaGLSL:'')+`
                varying vec3 courtCoord;
                uniform float courtNight;
                ${pane?'uniform sampler2D wallView,endView; uniform vec3 skyTop,skyRim;':''}
                float poolLight(vec3 center,vec3 range){
                    vec3 d=(courtCoord-center)/range;
                    float falloff=clamp(1.-dot(d,d),0.,1.);
                    return falloff*falloff;
                }
                `+s.fragmentShader.replace('#include <opaque_fragment>',`
                    ${pane?`
                    vec3 eye=normalize(cameraPosition-courtCoord);
                    vec3 wn=normalize(inverseTransformDirection(normal,viewMatrix));
                    vec3 ray=reflect(-eye,wn);
                    bool longWall=abs(wn.z)>abs(wn.x);
                    vec3 probe=longWall?vec3(91.35,-2.245,20.26):vec3(80.1,-2.245,10.8);
                    float dist=mix(24.,clamp((courtCoord.y+4.455)/max(.001,-ray.y),1.,36.),smoothstep(.02,.4,-ray.y));
                    vec3 dir=normalize(courtCoord+ray*dist-probe);
                    vec2 uv=vec2(.5+atan(dir.z,dir.x)*.15915494,.5+asin(clamp(dir.y,-1.,1.))*.31830989);
                    vec4 local=panoramaSample(wallView,endView,longWall,uv);
                    vec3 sky=mix(skyRim,skyTop,pow(max(.0,ray.y),.5));
                    vec3 seen=mix(sky,local.rgb*vec3(1.75,1.72,1.52)*(1.-.948*courtNight),local.a);
                    float f=pow(max(0.,1.-abs(dot(wn,eye))),3.);
                    outgoingLight=mix(outgoingLight,seen,.25+.53*f);
                    outgoingLight+=vec3(.12,.147,.14)*(1.-courtNight);
                    `:''}
                    if(courtNight>.001){
                        float spill=.85*poolLight(vec3(145.,1.105,3.),vec3(10.,6.1,19.))+
                            .70*poolLight(vec3(119.,-.295,14.4),vec3(6.8,4.4,7.2))+
                            .43*poolLight(vec3(8.,4.6,14.),vec3(7.8,4.8,7.8))+
                            .36*poolLight(vec3(68.,4.2,8.),vec3(9.,5.,13.))+
                            .45*poolLight(vec3(-146.,4.,-29.),vec3(8.,5.5,16.));
                        float rocks=poolLight(vec3(111.,-3.655,14.),vec3(8.3,2.8,8.4));
                        outgoingLight+=courtNight*(spill+.32*rocks)*diffuseColor.rgb*vec3(.95,.57,.29);
                        ${glass?'outgoingLight+=courtNight*vec3(.27,.155,.069)*(.78+.22*sin(1.4*courtCoord.x));':''}
                        ${cascade?'outgoingLight+=courtNight*vec3(.12,.136,.128)*diffuseColor.rgb;':''}
                    }
                    #include <opaque_fragment>`);
            };
            mat.customProgramCacheKey=()=>baseKey+'-court38-'+Number(glass)+'-'+Number(cascade)+'-'+Number(pane);
            variants.set(src,mat);
        }
        obj.material=variants.get(src);
    });
}
