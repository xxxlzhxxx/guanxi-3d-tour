import * as T from 'three'

// A linear 16-bit sky for the dome and the engine's prefiltered image lighting.
// The low-resolution canvas is only the background for the local tower probes.
export async function daylight(scene,canvas,stage){
 const res=await fetch(new URL('sky-f16.bin?v=1',import.meta.url))
 if(!res.ok)throw Error('天空光资源未载入')
 const raw=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 if(raw.byteLength!==1024*512*8)throw Error('天空光尺寸不匹配')
 const data=new Uint16Array(raw)
 const hdr=new T.DataTexture(data,1024,512,T.RGBAFormat,T.HalfFloatType)
 hdr.mapping=T.EquirectangularReflectionMapping
 hdr.wrapS=T.RepeatWrapping
 hdr.generateMipmaps=true;hdr.minFilter=T.LinearMipmapLinearFilter;hdr.magFilter=T.LinearFilter
 hdr.flipY=true;hdr.needsUpdate=true
 scene.environment=hdr
 const c=canvas.getContext('2d'),pic=c.createImageData(512,256)
 const lut=new Uint8ClampedArray(65536)
 for(let i=0;i<0x7c00;i++)lut[i]=255*(T.DataUtils.fromHalfFloat(i)**(1/2.2))
 for(let i=0;i<512*256;i++){
   const j=8*(i+(i>>9)*512)
   for(let k=0;k<3;k++)pic.data[4*i+k]=lut[data[j+k]]
   pic.data[4*i+3]=255
 }
 c.putImageData(pic,0,0)
 stage.dataset.hdri='1024 × 512 · RGB16F'
}

// Two periodic roughness fields in one small, mip-filtered texture. Green
// tracks brushed metal, red is isotropic stone with several grain sizes.
function grains(){
 const n=256,p=new Uint8Array(n*n*2)
 let seed=13
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)-.5
 function octave(w,h,channel,power){
   const noise=Float32Array.from({length:w*h},random)
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const u=i*w/n,v=j*h/n,x=Math.floor(u),y=Math.floor(v)
     const t=(u-x)**2*(3-2*(u-x)),s=(v-y)**2*(3-2*(v-y))
     const sample=r=>noise[r*w+x]*(1-t)+noise[r*w+(x+1)%w]*t
     const k=(j*n+i)*2+channel
     p[k]+=power*(sample(y)*(1-s)+sample((y+1)%h)*s)
   }
 }
 p.fill(128)
 octave(7,7,0,66);octave(36,36,0,76);octave(256,256,0,100)
 octave(3,88,1,85);octave(12,256,1,95);octave(128,128,1,63)
 const tex=new T.DataTexture(p,n,n,T.RGFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=4;tex.needsUpdate=true
 return tex
}
export function surfaceFinish(root,stage){
 const texture=grains(),seen=new Set()
 let count=0,original=0
 root.traverse(o=>{
    if(!o.isMesh)return
    const m=o.material
    if(!m.isMeshStandardMaterial||seen.has(m)||m.transparent)return
    seen.add(m)
    if(m.roughnessMap){
       original++
       m.roughnessMap.anisotropy=4
       return
    }
    const metal=m.metalness>.36
    if(!metal&&!/石|玉|地砖|铺装|山岩|墙|水泥|砾|铜|檐|铝/.test(m.name))return
    if(/池面|细波|玻璃|水面/.test(m.name))return
    const prev=m.onBeforeCompile,id=m.customProgramCacheKey()
    m.onBeforeCompile=function(s,r){
       prev.call(this,s,r)
       if(s.uniforms.finishGrain)return
       s.uniforms.finishGrain={value:texture}
       const varying='varying vec2 vGrainUV;\n'
       s.vertexShader=varying+s.vertexShader.replace('#include <project_vertex>',`
          #include <project_vertex>
          vec4 gp=vec4(transformed,1.);
          #ifdef USE_INSTANCING
             gp=instanceMatrix*gp;
          #endif
          vec3 site=(modelMatrix*gp).xyz;
          vGrainUV=vec2(site.x+.84*site.z,site.y+.42*site.z-.41*site.x);
       `)
       s.fragmentShader=varying+'uniform sampler2D finishGrain;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          float finishSample=texture2D(finishGrain, vGrainUV*${metal?'vec2(.64,1.28)).g':'1.21).r'};
          roughnessFactor=clamp(roughnessFactor+(finishSample-.5)*${metal?'.23':'.31'},.16,1.);
       `)
    }
    m.customProgramCacheKey=()=>id+'-finish-'+Number(metal)
    m.needsUpdate=true;count++
 })
 stage.dataset.roughnessMaps=original+' + '+count
}

// Keep the display transform out of all linear intermediate targets and the UI.
export function displayFinish(grade){
 const chunks=T.ShaderChunk
 chunks.tonemapping_fragment+=`
   #ifdef TONE_MAPPING
    float gxLuma=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
    gl_FragColor.rgb=mix(vec3(gxLuma),gl_FragColor.rgb,${grade.saturation.toFixed(3)});
    gl_FragColor.rgb*=mix(vec3(.97,1.,1.035),vec3(1.016,1.,.97),smoothstep(.10,.81,gxLuma));
    gl_FragColor.rgb=clamp(gl_FragColor.rgb*(.958+.064*smoothstep(.06,.48,gxLuma)),0.,1.);
   #endif
 `
 // A fixed disk keeps the softness spatially coherent as the camera pans.
 chunks.shadowmap_pars_fragment=chunks.shadowmap_pars_fragment.replace(
  'interleavedGradientNoise( gl_FragCoord.xy ) * PI2','0.781')
}
