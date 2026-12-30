import * as T from 'three'
import {floorContacts} from './contact.js?v=3.1'

// Local axes are shared by the two handed layouts. Only the exterior is world-oriented.
export function apartmentLights(materials,reflection,plan,buffer){
    const contacts=floorContacts(plan,buffer,1024*1024*4)
    const atlas=new T.DataTexture(new Uint8Array(buffer,0,1024*1024*4),1024,1024)
    atlas.minFilter=atlas.magFilter=T.LinearFilter
    atlas.needsUpdate=true
    const night={value:0},ambient={value:1}
    const source=`
    varying vec3 a3Coord;
    varying vec4 a3Probe;
    varying vec2 a3Surface;
    uniform sampler2D a3Transfer;
    uniform sampler2D a3Contacts;
    uniform float a3Night, a3GI, a3Fabric, a3Smooth;
    vec4 a3Room(vec2 p) {
        if(p.y<3.80)return p.x<3.8?vec4(1.4,0.,3.8,3.8):vec4(3.8,0.,6.5,3.8);
        if(p.x>3.8){
            if(p.y>8.3)return vec4(3.8,8.3,7.,12.9);
            if(p.y>6.)return vec4(3.8,6.,7.,8.3);
            if(p.x>4.96)return vec4(4.96,3.8,6.5,6.);
            return vec4(3.8,3.8,4.96,6.);
        }
        if(p.y>8.75)return vec4(0.,8.75,3.8,12.9);
        if(p.y>6.65)return vec4(1.15,6.65,3.8,8.75);
        return vec4(1.4,3.8,3.8,6.65);
    }
    `
    const illuminate=`
        vec3 q=a3Coord;
        q.x=abs(q.x);
        vec2 p=q.xz;
        vec4 frame=a3Room(p);
        vec2 halfSize=(frame.zw-frame.xy)*.5;
        vec2 rim=halfSize-abs(p-frame.xy-halfSize);
        float wall=max(0.,min(rim.x,rim.y));
        float drop=max(.0,2.56-q.y);
        float day=1.-a3Night;
        float outsideArea=step(12.95,p.y)+1.-step(-.05,p.y);
        float fromGlass=exp(-.57*min(abs(p.y),abs(12.90-p.y)));
        float seam=1.-smoothstep(.005,.22,min(abs(q.y),abs(q.y-2.56)));
        vec2 spacing=rim-vec2(.45,.19);
        if(p.x<3.8 && p.y>9.)spacing=vec2(rim.x-.36,mod(p.y-9.619+.59,1.18)-.59);
        float beam=exp(-dot(spacing,spacing)/(.002+.105*drop*drop))*smoothstep(.0,.41,drop);
        beam*=1.-smoothstep(.57,2.24,drop);
        float cove=exp(-9.*length(vec2(rim.y-.367,q.y-2.65)));
        float backdrop=exp(-9.*length(vec2(q.x-6.81,q.y-1.347)))*smoothstep(9.50,9.97,q.z);
        float gallery=exp(-3.7*length(vec3(q.x-1.431,q.y-1.51,q.z-8.19)));
        float task=exp(-4.5*length(vec2(abs(q.x-2.605)-.765,q.y-1.467)))*(1.-smoothstep(2.77,3.14,q.z));
        float nook=smoothstep(3.8,4.21,q.x)*(1.-smoothstep(6.29,6.67,q.x));
        float shelves=exp(-5.*length(vec2(q.z-6.361,min(abs(q.y-1.804),abs(q.y-1.436)))))*nook;
        float bench=exp(-8.*length(vec2(q.x-6.279,q.y-.077)))*smoothstep(6.03,6.18,q.z)*(1.-smoothstep(8.04,8.32,q.z));
        float cabinet=1.85*shelves+1.31*task+2.51*bench+gallery;
        float lamp=exp(-2.87*length(q-vec3(.632,1.23,12.289)))+exp(-3.8*length(q-vec3(6.59,1.11,11.80)));
        vec3 wn=inverseTransformDirection(normal,viewMatrix);
        // Separate baked proximity, sky visibility and reflected interior light.
        // Corners under trim cannot stand in for the broad face of a painted panel.
        vec3 transfer=a3Probe.rgb;
        float satin=a3Smooth;
        vec3 sheet=vec3(.92-.118*seam-.09*exp(-wall*8.),.02+.175*fromGlass,.75-.10*seam);
        transfer=mix(transfer,sheet,satin*.90);
        if(a3Probe.a>.001){
            vec3 plane=texture2D(a3Transfer,a3Surface/a3Probe.a).rgb;
            transfer=mix(transfer,plane,smoothstep(.15,.98,a3Probe.a));
        }
        float occlusion=.11+.89*pow(transfer.x,1.93);
        float incidence=max(0.,wn.z*sign(p.y-6.45));
        float skyLight=transfer.y*(1.65+.89*incidence)+fromGlass*(.23+.36*incidence);
        float nearFloor=1.-smoothstep(.03,.09,abs(q.y));
        float contact=nearFloor>.001?mix(1.,texture2D(a3Contacts,p/vec2(7.,13.)).r,nearFloor):1.;
        vec3 albedo=diffuseColor.rgb;
        float upper=smoothstep(2.31,2.73,q.y);
        float recess=upper*(.36+1.43*exp(-abs(wall-.37)*9.));
        float bedside=exp(-length((q-vec3(6.11,.13,10.89))*vec3(1.24,11.,1.28)));
        float electric=(.04+1.29*beam+.92*cove+1.38*backdrop+.69*cabinet+
            1.4*lamp+.55*bedside+recess)*(1.-outsideArea);
        vec3 warm=vec3(1.,.71,.46)*electric*(.59+.86*a3Night);
        vec3 bounced=vec3(.78,.89,1.)*day*skyLight+warm;
        bounced+=vec3(.18,.14,.104)*a3Night*(.31+.69*transfer.z);
        float edge=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
        vec3 nap=sqrt(max(albedo,vec3(.0)))*a3Fabric*edge*(.12+.19*day);
        vec3 lit=outgoingLight*(.31+.39*transfer.z);
        lit+=albedo*(1.-.75*metalnessFactor)*bounced+nap;
        lit*=occlusion*contact;
        // Make the soft directional roll-off legible on cloth and carved surfaces.
        float facing=wn.z*sign(q.z-6.45);
        lit*=1.+day*(.15+.19*fromGlass)*facing;
        lit*=1.-.25*satin*exp(-6.*q.y)*smoothstep(.02,.13,q.y);
        
        // Reflections of the large glazing on smooth finishes. The viewer and the
        // mirrored world use the same north/south coordinates.
        if(roughnessFactor<.55){
            vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
            r.x*=a3Coord.x<0.?-1.:1.;
            float dst=(r.z>0.?12.90-p.y:p.y)/max(abs(r.z),.01);
            vec2 onGlass=q.xy+dst*r.xy;
            float blur=.045+roughnessFactor*dst*.32;
            vec2 mid=r.z>0.?(q.x>3.8?vec2(5.41,1.24):vec2(1.87,1.24)):(q.x>3.8?vec2(4.556,1.67):vec2(2.635,1.18));
            vec2 opening=r.z>0.?vec2(q.x>3.8?1.01:1.31,1.19):(q.x>3.8?vec2(.37,.772):vec2(.404,1.13));
            vec2 margin=opening-abs(onGlass-mid);
            float pane=smoothstep(-blur,blur,min(margin.x,margin.y))*(1.-smoothstep(4.,6.,dst));
            lit+=vec3(.82,.91,1.)*pane*(.024+.22*edge+.115*metalnessFactor)*occlusion*day;
        }
        outgoingLight=mix(outgoingLight,lit,a3GI);
        #include <opaque_fragment>
    `
    for(const m of materials){
        const finish=m.name.slice(3)
        if(finish==='light')continue
        if(finish==='veil'){
            // Falloff through the gauze, with broad highlights at the crests.
            m.emissiveIntensity=.77
            m.onBeforeCompile=s=>{
                s.vertexShader='varying vec3 gauze;\n'+s.vertexShader.replace('#include <begin_vertex>',
                    '#include <begin_vertex>\n gauze=position;')
                s.fragmentShader='varying vec3 gauze;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
                    #include <emissivemap_fragment>
                    float crest=clamp((gauze.x-6.882)/.022,0.,1.);
                    float glow=1.-smoothstep(.13,.85,abs(gauze.z-7.16));
                    float sky=smoothstep(.55,2.28,gauze.y);
                    totalEmissiveRadiance*=(.31+.35*crest+.26*glow+.31*sky)
                        *mix(vec3(.67,.75,.68),vec3(1.),sky);
                `)
            }
            m.customProgramCacheKey=()=> 'a3-veil'
            continue
        }
        if(finish==='glass'){
            m.onBeforeCompile=reflection.windowGlass
            m.customProgramCacheKey=()=> 'a3-glazing'
            continue
        }
        const sheen=['linen','cashmere','sand','jade','throw','pale','greige','pearl','whiteCotton','lichen','moss','spruce','sage','butter','curtain','blush','taupe','fern','inkcloth'].includes(finish)
        const smooth=['silk','panel','ceiling','figured','cream','feature','moulding','reveal','lacquer','porchWhite','paintRecess','trim','bath','slab','oak','floor','chestnut','biscuit','petalstone','walnut','chrome','champagne','screen','mirror','porcelain','garden','hill','relief','ditsy'].includes(finish)
        m.onBeforeCompile=s=>{
            Object.assign(s.uniforms,{a3Transfer:{value:atlas},a3Contacts:{value:contacts.map},a3GI:ambient,a3Night:night,a3Fabric:{value:+sheen},a3Smooth:{value:+smooth}})
            s.vertexShader='attribute vec4 _probe; attribute vec2 _surface; varying vec4 a3Probe; varying vec2 a3Surface; varying vec3 a3Coord;\n'+s.vertexShader.replace('#include <begin_vertex>',
                '#include <begin_vertex>\n a3Probe=_probe; a3Surface=_surface; a3Coord=(modelMatrix*vec4(position,1.)).xyz;')
            s.fragmentShader=source+s.fragmentShader.replace('#include <opaque_fragment>',illuminate)
            if(m.normalMap&&m.map){
                // Keep the grain in the gloss as well as in the base colour.
                s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
                    #include <roughnessmap_fragment>
                    float texelLuma=dot(texture2D(map,vMapUv).rgb,vec3(.21,.72,.07));
                    roughnessFactor=clamp(roughnessFactor+(.62-texelLuma)*.18,.12,1.);`)
            }
            if(finish==='screen')s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight*=.178;\n#include <opaque_fragment>')
            if(['floor','mirror','screen'].includes(finish))reflection.install(s,finish==='mirror',finish==='screen')
        }
        m.customProgramCacheKey=()=>['floor','mirror','screen'].includes(finish)?finish:'a3-v3'
    }
    return {
        compose:contacts.compose,place:contacts.place,
        time(isNight,gi){night.value=+isNight;ambient.value=+gi;for(const m of materials)if(m.name==='A3.veil')m.emissiveIntensity=isNight?.04:.77}
    }
}

// Gradient sky extends down to a hazy horizon behind the estate.
export function horizon(){
    const time={value:0}
    const surface=new T.ShaderMaterial({
        side:T.BackSide,depthWrite:false,uniforms:{dusk:time},
        vertexShader:`varying vec3 direction;
            void main(){
                direction=position;
                gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
            }`,
        fragmentShader:`varying vec3 direction;uniform float dusk;
            void main(){
                vec3 ray=normalize(direction);
                float h=pow(clamp(ray.y*1.64,0.,1.),.62);
                vec3 sky=mix(vec3(.79,.873,.93),vec3(.135,.382,.717),h);
                sky+=.175*pow(max(.0,dot(ray,normalize(vec3(5.,8.,13.)))),10.);
                sky=mix(sky,mix(vec3(.155,.162,.22),vec3(.011,.027,.072),h),dusk);
                gl_FragColor=vec4(sky,1.);
                #include <colorspace_fragment>
            }`
    })
    const dome=new T.Mesh(new T.SphereGeometry(465,32,18),surface)
    dome.position.set(0,0,6.45)
    dome.renderOrder=-1
    return {dome,time}
}
