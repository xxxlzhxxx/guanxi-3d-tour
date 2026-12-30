import {panoramaGLSL} from './panorama.js?v=2603';
import {bindGlass,bindSurfaceAO,glassUniforms} from './facade-detail.js?v=2603';
import * as THREE from 'three';

// Low-frequency local reflections from the exported tower footprints. Cycles traces the actual scene.
export function setFacadeReflections(renderer, towers, roots, daylight,details){
    const probes=[[-95,56],[-67,-54],[45,-12],[103,-52]];
    const W=512,H=256,pmrem=new THREE.PMREMGenerator(renderer);
    // Local architectural silhouettes sit on the same sky as the dome.
    const sun=new THREE.Vector3(-270,325,225).normalize();
    function satinSky(ctx){
        const rgba=ctx.getImageData(0,0,W,H).data,linear=new Float32Array(256);
        for(let n=0;n<256;n++){const v=n/255;linear[n]=v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}
        const out=new Uint16Array(W*H*4);
        for(let y=0;y<H;y++){
            const lat=(.5-(y+.5)/H)*Math.PI,sl=Math.sin(lat),cl=Math.cos(lat);
            for(let x=0;x<W;x++){
                const a=((x+.5)/W-.5)*2*Math.PI,k=4*(y*W+x),dot=Math.cos(a)*cl*sun.x+sl*sun.y+Math.sin(a)*cl*sun.z;
                // The broad sunward sky is visible in satin surfaces at grazing angles.
                const sunward=Math.exp((dot-1)*15)*1.6+Math.exp((dot-1)*125)*9.5;
                const sky= Math.max(0,sl)*.35;
                for(let q=0;q<3;q++)out[k+q]=THREE.DataUtils.toHalfFloat(linear[rgba[k+q]]*(1+sky)+sunward*[1,.94,.83][q]);
                out[k+3]=0x3c00;
            }
        }
        const map=new THREE.DataTexture(out,W,H,THREE.RGBAFormat,THREE.HalfFloatType);
        map.flipY=true;map.mapping=THREE.EquirectangularReflectionMapping;map.needsUpdate=true;
        const target=pmrem.fromEquirectangular(map);map.dispose();return target.texture;
    }
    const satinNames=new Set(['住宅立面香槟铝','住宅金色铝板','住宅穿孔金色铝板','金色铝板折边·住宅','檐底拉丝古金','屋面哑光暖铜']);
    const envs=probes.map(([px,py])=>{
        const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
        const ctx=canvas.getContext('2d');ctx.drawImage(daylight,0,0,W,H);
        for(let ix=0;ix<W;ix++){
            const az=((ix+.5)/W-.5)*Math.PI*2,dx=Math.cos(az),dy=-Math.sin(az);
            const hits=[];
            for(const b of towers){
                const ca=Math.cos(b.angle),sa=Math.sin(b.angle),ox=px-b.position[0],oy=py-b.position[1];
                const x=ox*ca+oy*sa,y=-ox*sa+oy*ca,ux=dx*ca+dy*sa,uy=-dx*sa+dy*ca;
                const xs=[(-b.width/2-x)/(ux||1e-7),(b.width/2-x)/(ux||1e-7)].sort((a,b)=>a-b);
                const ys=[(-b.depth/2-y)/(uy||1e-7),(b.depth/2-y)/(uy||1e-7)].sort((a,b)=>a-b);
                const dist=Math.max(xs[0],ys[0]);if(dist<3||Math.min(xs[1],ys[1])<dist)continue;
                hits.push([dist,b,x+dist*ux,y+dist*uy,Math.abs(xs[0]-dist)<.001]);
            }
            hits.sort((a,b)=>b[0]-a[0]);
            for(const [d,b,x,y,end] of hits){
                const cy=z=>Math.round(H*(.5-Math.atan2(z-17,d)/Math.PI));
                const face=end?y:x,span=end?b.depth:b.width;
                const pier=((face+span*.5)%3.3)<.40;
                ctx.fillStyle=end?'#99968c':pier?'#aca99f':'#596b7c';
                ctx.fillRect(ix,cy(b.roof),1,Math.max(1,cy(3)-cy(b.roof)));
                ctx.fillStyle='#aaaba2';
                for(let z=b.base;z<b.roof;z+=b.floor_height){
                    ctx.fillRect(ix,cy(z+.18),1,Math.max(.44,(cy(z)-cy(z+.55))*.8));
                }
            }
        }
        const map=new THREE.CanvasTexture(canvas);map.mapping=THREE.EquirectangularReflectionMapping;map.colorSpace=THREE.SRGBColorSpace;
        const target=pmrem.fromEquirectangular(map);
        map.mapping=THREE.UVMapping;map.wrapS=THREE.RepeatWrapping;return {rough:target.texture,sharp:map,metal:satinSky(ctx)};
    });
    pmrem.dispose();
    const variants=new Map(),bindings=[],skyLevel={value:1},glassSky=glassUniforms(),originalSky=glassUniforms();
    for(const b of towers){
        const [x,y]=b.position,info=details.get(b.id);
        const distances=probes.map(([a,c])=>Math.hypot(a-x,c-y)),zone=distances.indexOf(Math.min(...distances));
        roots.get(b.id).traverse(mesh=>{
            if(!mesh.isMesh||!mesh.material?.name)return;
            const m=mesh.material,name=m.name;
            const pane=/住宅(低铁|背衬|灰透)|单元门透光玻璃/.test(name);
            const metal=satinNames.has(name),patch=!!mesh.geometry.getAttribute('surfaceUV');
            if(!pane&&!metal&&!info.useAO)return;
            if(pane)mesh.renderOrder=/栏板|单元门/.test(name)?3:2;
            const key=m.uuid+':'+b.id+':'+patch;
            if(!variants.has(key)){
                const mat=m.clone();if(pane||metal){mat.envMap=pane?envs[zone].rough:envs[zone].metal;mat.envMapIntensity=pane?1.45:1.23;}
                if(pane){mat.specularIntensity=1.02;
                    // Backed windows write depth before independent balcony rails.
                    // Keep rail glass and operable doors see-through at every angle.
                    mat.depthWrite=!/栏板|单元门/.test(name);mat.forceSinglePass=true;}
                if(pane&&info.useGlass){
                    bindGlass(mat,b,info,glassSky,skyLevel,name.includes('栏板')||name.includes('单元门透光玻璃')?'guard':name.includes('背衬')?'back':'window');
                }else if(pane){
                    const clearGuard=name.includes('栏板')||name.includes('单元门透光玻璃');
                    // A thin coated pane has both an interior view and a sharp exterior image.
                    // Sample in world space so a pan, orbit or change of floor moves the reflection.
                    const reflection=envs[zone].sharp;
                    mat.onBeforeCompile=shader=>{
                        shader.uniforms.courtReflection={value:reflection};shader.uniforms.solarSkyLevel=skyLevel;
                        shader.vertexShader='varying vec3 paneWorld;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
                            '#include <worldpos_vertex>\n paneWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
                        shader.fragmentShader=panoramaGLSL+'varying vec3 paneWorld; uniform sampler2D courtReflection; uniform float solarSkyLevel;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
                            vec3 toEye=normalize(cameraPosition-paneWorld);
                            vec3 faceWorld=normalize(inverseTransformDirection(normal,viewMatrix));
                            vec3 refl=reflect(-toEye,faceWorld);
                            vec2 pano=vec2(atan(refl.z,refl.x)*0.1591549431+0.5,asin(clamp(refl.y,-1.0,1.0))*0.3183098862+0.5);
                            vec3 outside=panoramaSample(courtReflection,pano).rgb*1.33*solarSkyLevel;
                            float glancing=pow(1.0-clamp(abs(dot(toEye,faceWorld)),0.0,1.0),2.2);
                            outgoingLight=mix(outgoingLight,outside,${clearGuard?'0.14+0.54*glancing':'0.27+0.49*glancing'});
                            diffuseColor.a=${clearGuard?'0.23+0.44*glancing':'clamp(diffuseColor.a+0.11+0.33*glancing,0.0,0.94)'};
                            #include <opaque_fragment>`);
                    };
                    mat.customProgramCacheKey=()=> clearGuard?'guanxi-balcony-v11':'guanxi-window-v11';
                }
                bindSurfaceAO(mat,info,patch,pane);
                if(pane||metal)bindings.push({mat,pane,zone,base:mat.envMapIntensity});variants.set(key,mat);
            }
            mesh.material=variants.get(key);
            if(pane)mesh.renderOrder=name.includes('栏板')?3:2;
        });
    }
    return (simulated,level,sky)=>{skyLevel.value=level;
        const source=sky||originalSky;for(const key of ['dir','zenith','horizon','color'])glassSky[key].value.copy(source[key].value);glassSky.power.value=source.power.value;for(const {mat,pane,zone,base} of bindings){
        mat.envMapIntensity=level*base;if(!pane)mat.envMap=simulated?envs[zone].rough:envs[zone].metal;
    }};
}
