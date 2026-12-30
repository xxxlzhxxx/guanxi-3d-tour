import * as T from 'three';
import {springCenters,streetCenters,streetSpacing} from './gate-fountain.js?v=2403';
import {courtLights} from './courtyard-lights.js?v=2603';
import {splitSurface,makeMirrors} from './pond-mirror.js?v=2506';

// Build a feathered shoreline mask from the horizontal triangles, in metres.
function shoreline({obj,box}){
    const g=obj.geometry,pos=g.attributes.position,idx=g.index;
    const w=box.max.x-box.min.x,d=box.max.z-box.min.z;
    const scale=Math.min(28,960/Math.max(w,d)),pad=24;
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(w*scale)+2*pad;canvas.height=Math.ceil(d*scale)+2*pad;
    const c=canvas.getContext('2d');
    c.fillStyle='#fff';c.beginPath();
    for(let i=0;i<idx.count;i+=3){
        for(let j=0;j<3;j++){
            const k=idx.getX(i+j),x=pad+(pos.getX(k)-box.min.x)*scale,y=pad+(pos.getZ(k)-box.min.z)*scale;
            if(j)c.lineTo(x,y);else c.moveTo(x,y);
        }
        c.closePath();
    }
    c.fill();
    const soft=document.createElement('canvas');
    soft.width=canvas.width;soft.height=canvas.height;
    const b=soft.getContext('2d');b.fillStyle='#000';b.fillRect(0,0,soft.width,soft.height);
    b.filter='blur('+(.44*scale)+'px)';b.drawImage(canvas,0,0);
    const map=new T.CanvasTexture(soft);map.flipY=false;
    return {map,uv:new T.Vector4(scale/soft.width,scale/soft.height,(pad-box.min.x*scale)/soft.width,(pad-box.min.z*scale)/soft.height)};
}

function pondMaterial(p,clock,sky){
    const src=p.obj.material,m=src.clone(),shallow=src.name.includes('浅滩');
    const pool=p.obj.name.includes('泳池'),fountain=p.obj.name.includes('迎宾前庭');
    const lower=src.name==='水庭池面细波'&&p.h< -4.4;
    const impact=p.obj.userData.springRow,street=p.obj.name.includes('临街圆端');
    const base=street?'vec3(.022,.098,.125)':'vec3(.005,.013,.024)';
    if(fountain){m.transparent=false;m.opacity=1;m.depthWrite=true;}
    const edge=shoreline(p);
    m.metalness=0;m.roughness=.235;m.clearcoat=.03;m.clearcoatRoughness=.22;
    m.ior=1.333;m.envMapIntensity=.14;
    m.color.setHex(pool?0x4a9eaa:shallow?0x619c92:fountain?0x0b1625:lower?0x4098a7:0x397e85);
    m.customProgramCacheKey=()=>'pond40-'+(impact?'spring':street?'street':fountain?'mirror':'garden');
    m.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,{
            pondTime:clock,pondMirror:p.mirror.tex,pondVP:p.mirror.matrix,pondValid:p.mirror.valid,
            pondEdge:{value:edge.map},edgeUV:{value:edge.uv},springXY:{value:springCenters},
            streetRow:{value:new T.Vector4(streetCenters[0].x,streetCenters[0].y,streetSpacing,streetCenters.length-1)},
            skyTop:sky.top,skyRim:sky.rim,pondNight:sky.night,
            waveSize:{value:pool?.48:impact?.79:street?.33:fountain?.135:1}
        });
        shader.vertexShader='varying vec3 pondPoint;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`
            #include <worldpos_vertex>
            pondPoint=(modelMatrix*vec4(transformed,1.)).xyz;`);
        shader.fragmentShader=`
            varying vec3 pondPoint;
            uniform float pondTime,pondValid,waveSize,pondNight;
            uniform sampler2D pondMirror,pondEdge;
            uniform mat4 pondVP;
            uniform vec4 edgeUV,streetRow;
            uniform vec2 springXY[${springCenters.length}];
            uniform vec3 skyTop,skyRim;
        `+shader.fragmentShader
        .replace('#include <map_fragment>',`
            vec2 waterP=pondPoint.xz;
            float t=pondTime;
            vec2 uvA=waterP*vec2(.078,.117)+vec2(.014*t,-.018*t);
            vec2 uvB=mat2(.6,.8,-.8,.6)*waterP*.229-vec2(.012*t,.023*t);
            float path=length(cameraPosition-pondPoint);
            float nearWater=1.-smoothstep(25.,94.,path);
            float inland=texture2D(pondEdge,waterP*edgeUV.xy+edgeUV.zw).r;
            float shore=1.-smoothstep(.44,1.,inland);
            float mottling=texture2D(map,uvA).g+texture2D(map,uvB).g;
            diffuseColor.rgb*=.78+.33*mottling;
            diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.34,1.12,.95),shore);
            vec2 ripple=(texture2D(normalMap,uvA).xy-.5)*.75+(texture2D(normalMap,uvB).xy-.5)*.50;
            ripple+=.052*vec2(sin(dot(waterP,vec2(2.7,3.3))+1.9*t),sin(dot(waterP,vec2(-1.4,5.7))-2.38*t));
            ripple*=waveSize*(.30+.70*nearWater);
            ${impact?`
                float halo=0.,glint=0.;
                for(int i=0;i<${springCenters.length};i++){
                    vec2 delta=waterP-springXY[i];
                    float r=length(delta),phase=r*38.-t*11.5+float(i)*2.41;
                    float fade=exp(-1.82*r)*nearWater;
                    float pulse=(sin(phase+.69*sin(phase*.44))+.36*sin(phase*1.52+t))*fade;
                    ripple+=pulse*.44*delta/max(.02,r);
                    glint+=pow(max(pulse,0.),3.)+.23*exp(-30.*r*r);
                    halo+=exp(-4.*r*r)*(.90+.10*sin(t*6.+float(i)*2.1));
                }
            `:street?`
                // Only the nearest source contributes. Decay to zero before
                // reaching the midpoint, with no seam across the two lobes.
                float i=clamp(floor((waterP.y-streetRow.y)/streetRow.z+.5),0.,streetRow.w);
                vec2 delta=waterP-streetRow.xy-vec2(0.,i*streetRow.z);
                float r=length(delta);
                float fade=(1.-smoothstep(.07,.49*streetRow.z,r))*nearWater;
                float wave=sin(39.*r-t*10.+i*1.61)*fade;
                ripple+=wave*.27*delta/max(r,.025);
                float halo=exp(-13.*r*r)*nearWater;
                float glint=.31*pow(max(wave,0.),3.)+.53*halo;
            `:''}
        `)
        .replace('#include <normal_fragment_maps>',`
            vec3 pondNormal=normalize(vec3(ripple.x*.235,1.,ripple.y*.235));
            normal=normalize(mat3(viewMatrix)*pondNormal);
        `)
        .replace('#include <opaque_fragment>',`
            vec3 eye=normalize(cameraPosition-pondPoint);
            vec3 ray=reflect(-eye,pondNormal);
            vec3 reflected=mix(skyRim,skyTop,pow(clamp(ray.y,0.,1.),.46))*.65;
            vec4 projected=pondVP*vec4(pondPoint,1.);
            vec2 uv=projected.xy/max(.001,projected.w)*.5+.5;
            uv+=ripple*vec2(.020,.047)*(.72+.28*nearWater);
            vec2 border=smoothstep(vec2(.0),vec2(.044),min(uv,1.-uv));
            float available=pondValid*border.x*border.y*step(.001,projected.w)*(1.-smoothstep(55.,88.,path));
            reflected=mix(reflected,texture2D(pondMirror,clamp(uv,.001,.999)).rgb,available);
            float grazing=pow(1.-clamp(dot(pondNormal,eye),0.,1.),3.6);
            float fresnel=mix(.12+.13*available,.83,grazing);
            ${fountain?`
                // Keep the mirror around the raised dish still.
                outgoingLight=mix(${base}*(1.-.84*pondNight)*(.63+.42*mottling),reflected*vec3(.78,.89,1.),
                    mix(.19,.90,pow(grazing,.34))*(.55+.45*available));
                outgoingLight*=1.-shore*.17;
                ${street?`
                  outgoingLight+=vec3(.048,.114,.136)*(1.-pondNight)*smoothstep(.29,1.18,mottling);
                `:''}
                ${impact||street?`
                   outgoingLight+=vec3(.29,.38,.46)*glint+pondNight*vec3(.62,.38,.14)*halo;
                   outgoingLight+=vec3(.2,.26,.31)*clamp(length(ripple)*1.6,0.,1.);
                `:''}
            `:`
                outgoingLight=mix(outgoingLight,reflected,fresnel);
                outgoingLight*=1.-shore*.20;
            `}
            #include <opaque_fragment>
        `);
    };
    return m;
}

export async function courtyardWater(root,stage,renderer,scene){
    const clock={value:.15},sky={top:{value:new T.Color()},rim:{value:new T.Color()},night:{value:0}};
    const layers=[],flow=new Map(),panels=[];
    await courtLights(root,sky,stage);
    root.traverse(o=>{
        if(!o.isMesh)return;
        const role=o.userData.water_flow,m=o.material;
        if(['水庭池面细波','水景','浅水','一期树影水面','曲水松影','曲水浅滩'].includes(m.name))layers.push(o);
        if(role==='fall'||role==='foam'){
            m.depthWrite=false;m.side=T.DoubleSide;m.forceSinglePass=true;o.renderOrder=role==='foam'?3:2;
            flow.set(m,role);
        }
    });
    for(const o of layers)panels.push(...splitSurface(o));
    const mirrors=makeMirrors(scene,renderer,stage,panels);
    for(const p of panels)p.obj.material=pondMaterial(p,clock,sky);
    stage.dataset.waterMaterials=String(new Set(flow.values()).size+1);
    stage.dataset.waterBodies=String(layers.length);
    stage.dataset.waterPlanes=String(panels.length);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let last=-Infinity,inView=false;
    return {
        night:sky.night,time:clock,
        lightChanged(u,sun){
            sky.top.value.copy(u.zenith.value);sky.rim.value.copy(u.horizon.value);
            sky.night.value=1.-T.MathUtils.smoothstep(u.sunDir.value.y,-.065,.14);mirrors.dirty();
        },
        advance(now,camera){
            if(document.hidden)return false;
            if(mirrors.pending(now)&&(!inView||reduced.matches||now-last<48))return true;
            if(!inView||reduced.matches||now-last<48)return false;
            clock.value=(now*.001)%86400;last=now;
            for(const [m,role] of flow){
                const t=clock.value,x=role==='foam'?.079*t:0,y=role==='fall'?-.75*t:0;
                m.map.offset.set(x%1,y%1);
                m.normalMap.offset.set((x*.73)%1,(y*1.17)%1);
            }
            stage.dataset.waterPhase=clock.value.toFixed(3);
            return true;
        },
        reflect(now,camera,detail){inView=mirrors.update(now,camera,detail);}
    };
}
