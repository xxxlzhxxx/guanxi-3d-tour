import {assetFetch as fetch,packedGLB} from './packed.js';
import {gi, loadGI, selectLayout, sampleGI, shadeGI, trackSun} from './gi.js';
import {furnitureLayout} from './layout.js?v=2801';
import {chairPreview} from './chair-preview.js?v=45';
import {roomLightShader} from './home-controls.js?v=47';
import {interiorReflection} from './room-reflection.js?v=45';
import {slidingDoors} from './sliders.js?v=47';
import {arrangement} from './furnishings.js?v=45';
import * as T from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {rooms,layout,navigation} from './d1-space.js?v=47';

// Replace one occupied bay, including its old slab and glazing. Restore it on exit.
function cutShell(root,renderer){
    const planes=[new T.Plane(new T.Vector3(-1,0,0)),new T.Plane(new T.Vector3(1,0,0)),
        new T.Plane(new T.Vector3(0,-1,0)),new T.Plane(new T.Vector3(0,1,0))];
    const meshes=[],variants=new Map();
    root.traverse(o=>{
        if(!o.isMesh)return;
        const id=o.name.startsWith('B12')?o.name:o.parent.name;
        if(!/^B12\|([东西]山墙|竖框|墙体|门槛|玻璃|窗洞墙面|窗框|窗楣折板|首层|台基|层间线脚|[南北]?阳台|花池|挑板侧缘|北面双核心筒|阳台竖向包边)/.test(id))return;
        const mat=o.material;
        if(!variants.has(mat)){
            const m=mat.clone();
            m.onBeforeCompile=mat.onBeforeCompile;m.customProgramCacheKey=mat.customProgramCacheKey;
            m.clippingPlanes=planes;m.clipIntersection=true;m.clipShadows=true;
            variants.set(mat,m);
        }
        meshes.push([o,mat,variants.get(mat)]);
    });
    const initial=renderer.localClippingEnabled;
    return l=>{
        renderer.localClippingEnabled=l?true:initial;
        for(const [o,original,cut] of meshes)o.material=l?cut:original;
        if(!l)return;
        const x=l.origin.x+5.35*l.sign,w=l.bay.width*.5-.005;
        planes[0].constant=x-w-(l.index===0?.55:0);
        planes[1].constant=-x-w-(l.index===3?.55:0);
        planes[2].constant=l.origin.y-.265;planes[3].constant=-l.origin.y-2.729;
    };
}
function finish(model,night,floor,data,reflection,circuits,tv,toLocal){
    const rgb=new Uint8Array(floor),rgba=new Uint8Array(512*560*4);
    const pixels=new T.DataTexture(rgba,512,560,T.RGBAFormat);
    pixels.minFilter=pixels.magFilter=T.LinearFilter;
    const ambient=[];
    for(const m of model.children){
        const g=m.geometry;
        if(g?.attributes._bare)ambient.push([g,g.getAttribute('_room'),g.getAttribute('_bare')]);
    }
    function dress(config){
        const {visible,proximity,items}=config;
        const full=visible.size===Object.keys(items).length&&!config.footprints.size&&!config.moves.size;
        selectLayout(full);
        model.traverse(m=>{if(m.userData.piece)m.visible=!m.userData.replaced&&visible.has(m.userData.piece);});
        for(const [g,normal,bare] of ambient)g.setAttribute('_room',full?normal:bare);
        // A hidden chair must not leave an outline. Composite the remaining contacts
        // over the empty-room lighting when the furniture changes.
        for(let y=0,k=0,j=0;y<560;y++){
            const row=Math.floor(((y+.5)*11.8/560-data.zMin)*data.resolution)*data.width;
            for(let x=0;x<512;x++,k+=3,j+=4){
                const d=proximity[row+Math.floor((x+.5)*data.width/512)];
                const t=full?1:Math.max(0,1-d/53);
                for(let c=0;c<3;c++){
                    const fixed=rgb[k+c+rgb.length/2];
                    rgba[j+c]=Math.round(fixed+(rgb[k+c]-fixed)*t);
                }
                rgba[j+3]=255;
            }
        }
        pixels.needsUpdate=true;
    }
    model.traverse(o=>{
        if(!o.isMesh)return;
        const m=o.material;
        if(m.name==='D1.display'){
            m.map.anisotropy=4;
            m.onBeforeCompile=s=>{
                s.uniforms.tvPower=tv.power;s.uniforms.screenNight=night;
                s.fragmentShader='uniform float tvPower,screenNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
                    'outgoingLight=mix(vec3(.005,.007,.011),diffuseColor.rgb*1.17,tvPower);\n#include <opaque_fragment>');
                reflection.install(s,false,true);
            };
            m.customProgramCacheKey=()=>'D1-screen-43';
            return;
        }
        if(m.name==='D1.light'){
            // A recessed emitter is not a receiver of baked occlusion.
            m.emissiveIntensity=2.25;
            m.onBeforeCompile=s=>{
                s.uniforms.circuits={value:circuits};s.uniforms.nightLevel=night;
                s.vertexShader='varying vec3 fixtureP;\n'+s.vertexShader.replace('#include <begin_vertex>',
                    '#include <begin_vertex>\nfixtureP=position;');
                s.fragmentShader=roomLightShader+'uniform float nightLevel; varying vec3 fixtureP;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
                    'outgoingLight=mix(vec3(.096,.087,.079)*(1.-.969*nightLevel),outgoingLight,electricAt(fixtureP));\n#include <opaque_fragment>');
            };
            m.customProgramCacheKey=()=>'D1-lamps-43';
            return;
        }
        if(m.name==='D1.teaGlass'){
            Object.assign(m,{opacity:.39,transparent:true,depthWrite:false,roughness:.18,metalness:.28,side:T.FrontSide});
            o.renderOrder=4;return;
        }
        if(m.name==='D1.glass'){
            if(o.userData.slide){
                o.material=m.clone();
                Object.assign(o.material,{opacity:.165,transparent:true,depthWrite:false,forceSinglePass:true,roughness:.16,metalness:.24});
                o.material.color.set(0xb1cacc);
                o.material.onBeforeCompile=s=>{
                    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
                        float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
                        diffuseColor.a=.112+.28*fresnel;
                        outgoingLight+=vec3(.07,.094,.112)*(.3+fresnel);
                        #include <opaque_fragment>`);
                };
                o.material.customProgramCacheKey=()=>'D1-moving-glass';
            }else Object.assign(m,{opacity:.09,transparent:true,depthWrite:false,forceSinglePass:true});
            o.renderOrder=4;return;
        }
        for(const tex of [m.map,m.normalMap])if(tex)tex.anisotropy=4;
        o.castShadow=!o.userData.slide;o.receiveShadow=true;
        m.shadowSide=T.DoubleSide;
        m.onBeforeCompile=s=>{
            s.uniforms.nightLevel=night;
            s.uniforms.toLocal=toLocal;
            Object.assign(s.uniforms,gi);
            s.uniforms.tvPower=tv.power;
            s.uniforms.nap={value:['velvet','boucle','cashmere','seaLeather'].includes(m.name.slice(3))?1:0};
            s.uniforms.circuits={value:circuits};
            s.uniforms.rugShade={value:pixels};
            // Large trim, cloth and sheet faces cannot interpolate buried corner AO reliably.
            const finish=m.name.slice(3);
            s.uniforms.satin={value:['silk','linenwall','ceiling','figured','cream','feature','moulding','reveal','lacquer','porchWhite','paintRecess','trim','bath','slab','ditsy'].includes(finish)?1:
                finish==='porcelain'?.19:['walnut','cocoa','chrome','mirror','bronze','champagne'].includes(finish)?.59:0};
            s.vertexShader='uniform mat4 toLocal; attribute vec4 _room; varying vec3 bounce,insideP;\n'+s.vertexShader.replace('#include <begin_vertex>',
                '#include <begin_vertex>\n bounce=_room.rgb;insideP=(toLocal*modelMatrix*vec4(position,1.)).xyz;');
            s.fragmentShader=sampleGI+roomLightShader+'uniform float nightLevel,satin,nap,tvPower; uniform sampler2D rugShade; varying vec3 bounce,insideP;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
                vec3 vis=bounce;
                float jamb=1.-smoothstep(.015,.275,min(abs(insideP.y-2.59),abs(insideP.y)));
                float windowLight=exp(-min(abs(insideP.z),abs(insideP.z-11.8))*.54);
                vec3 continuous=vec3(.91-.084*jamb,.033+.21*windowLight,.58-.095*jamb+.17*windowLight);
                vis=mix(vis,continuous,satin*.945);
                float low=(1.-smoothstep(.022,.057,insideP.y))*(1.-satin);
                if(insideP.z<0.||insideP.z>11.8){vis=vec3(.94,.48,.8);low=0.;}
                if(low>.001)vis=mix(vis,texture2D(rugShade,insideP.xz/vec2(10.7,11.8)).rgb,low);
                float ao=mix(.14,1.,pow(vis.x,1.63+low*.54));
                ao=mix(ao,.63+.37*ao,satin*.59);
                float day=1.-nightLevel;
                float lamps=electricAt(insideP);
                outgoingLight*=mix(mix(.112,.74,day),1.,lamps);
                vec3 fill=vec3(1.,.838,.674)*lamps*(.27+.35*nightLevel)*(.49+.73*vis.z)
                    +vec3(.84,.93,1.)*day*(.06+.66*vis.y);
                // Pool the four ceiling spots at their physical offsets in the active room.
                vec2 pos=insideP.xz;
                vec4 bounds=pos.y<3.3?(pos.x<4.2?vec4(1.8,0.,4.2,3.3):pos.x<7.1?vec4(4.2,0.,7.1,3.3):vec4(7.1,0.,10.2,3.3)):
                    pos.x>=7.2?(pos.y>=7.2?vec4(7.2,7.2,10.7,11.8):pos.y>=5.5?vec4(7.2,5.5,10.57,7.2):vec4(7.2,3.3,10.57,5.5)):
                    pos.y<7.35?vec4(1.76,3.3,7.2,7.35):pos.x<3.?vec4(0.,7.35,3.,11.8):vec4(3.,7.35,7.2,11.8);
                vec2 size=bounds.zw-bounds.xy;
                vec2 delta=abs(pos-.5*(bounds.xy+bounds.zw));
                vec2 off=delta-size*vec2(.28,.26);
                float d=max(0.,2.68-insideP.y);
                float spots=exp(-dot(off,off)/(.033+.128*d*d))*smoothstep(.0,.4,d);
                vec2 wall=.5*size-delta;
                float edgeDist=min(wall.x,wall.y);
                // Window light and bounce from the adjoining room remain after a circuit goes dark.
                float spill=0.;
                if(pos.y>7.35&&pos.y<11.8){
                    float portal=exp(-abs(pos.y-7.91)*1.5-min(abs(pos.x-3.),abs(pos.x-7.2))*1.27);
                    spill=portal*(pos.x<3.||pos.x>7.2?circuits[0]:max(circuits[2],circuits[3]));
                }
                fill+=nightLevel*(1.-lamps)*(vec3(.012,.017,.032)*(.31+windowLight)+vec3(.15,.102,.065)*spill);
                float cove=smoothstep(2.19,2.68,insideP.y)*(.47+2.3*exp(-abs(edgeDist-.24)*7.5));
                fill+=vec3(1.,.805,.546)*(.225+.24*nightLevel)*lamps*spots;
                if(pos.x>=3.&&pos.x<7.2&&pos.y>8.5&&pos.y<11.8){
                    vec3 offset=(insideP-vec3(3.16,1.21,10.08))*vec3(.92,1.45,1.12);
                    fill+=vec3(.074,.117,.159)*tvPower*(.16+.84*nightLevel)*exp(-length(offset));
                }
                float strip=(1.-satin)*exp(-abs(insideP.x-4.37)*4.)*exp(-abs(insideP.z-1.65)*.98)*.28;
                float bedGlow=exp(-abs(insideP.y-.10)*6.)*exp(-abs(insideP.z-9.32)*1.59)
                    *(exp(-abs(insideP.x-8.5)*4.)+exp(-abs(insideP.x-2.1)*4.));
                float warm=.25*cove+strip+.77*bedGlow+.28*exp(-length((insideP-vec3(6.84,.19,9.85))*vec3(4.,6.,.79)));
                float lightwell=exp(-min(abs(insideP.z),abs(insideP.z-11.8))*.73);
                fill+=vec3(1.,.61,.28)*lamps*warm+vec3(.76,.85,1.)*.58*day*lightwell;
                outgoingLight=outgoingLight*(.10+.90*ao)*(.51+.26*vis.z)+diffuseColor.rgb*fill*ao*(1.-metalnessFactor*.75);
                // Grazing light reveals the shallow mouldings even in indirect daylight.
                vec3 wn=inverseTransformDirection(normal,viewMatrix);
                ${shadeGI}
                float bevelLight=smoothstep(.008,.29,1.-max(max(abs(wn.x),abs(wn.y)),abs(wn.z)));
                outgoingLight*=1.+satin*bevelLight*(.39*wn.y+.27*wn.z-.21);
                outgoingLight*=1.-.13*satin;
                float rim=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),2.65);
                outgoingLight+=nap*rim*(.025+.155*day+.095*lamps)*ao*sqrt(diffuseColor.rgb);
                float toe=smoothstep(.0,.12,insideP.y)*exp(-insideP.y*6.);
                outgoingLight*=1.-.31*toe*satin;
                if(insideP.x>7.2&&insideP.z>3.38&&insideP.z<7.16){
                    float edge=min(abs(insideP.z-5.5),abs(insideP.x-10.45));
                    float overhead=exp(-abs(insideP.y-2.43)*5.);
                    outgoingLight*=1.-satin*(.21*exp(-edge*6.)+.13*overhead);
                }
                #include <opaque_fragment>`);
            if(finish==='mirror'||finish==='floor')reflection.install(s,finish==='mirror');
        };
        m.customProgramCacheKey=()=>'D1-bounce-v43'+(['D1.mirror','D1.floor'].includes(m.name)?m.name:'');
    });
    return dress;
}
export async function loadApartment({tower,building,renderer,scene,night,progress}){
    const [layers,floor,asset,data]=await Promise.all([
        fetch('./d1/pieces.bin?v=47').then(res=>{if(!res.ok)throw Error('户型净距未载入');return res.arrayBuffer();}),
        fetch("./d1/floor.bin?v=47").then(res=>{if(!res.ok)throw Error("地面光照未载入");return res.arrayBuffer();}),
        packedGLB(new GLTFLoader(),'./d1/interior.glb?v=47',progress),
        fetch('./d1/nav.json?v=47').then(res=>{if(!res.ok)throw Error('户型通行数据未载入');return res.json();}),loadGI()
    ]);
    data.field=new Uint8Array(data.width*data.height);
    const decor=arrangement(data,new Uint8Array(layers));
    const model=asset.scene,unit=new T.Group();
    const picture=model.children.find(o=>o.material.name==='D1.display').material.map;
    const sliders=slidingDoors(data.sliders,model.children);
    const panels=Object.entries(data.cabinets).map(([id,[zone,x,z,angle,travel]])=>({
        zone,x,z,angle,travel,amount:0,meshes:model.children.filter(o=>o.userData.cabinet===id)
    }));
    let cabinet='',focus='';
    // Inspection cameras stand above chair height. Retain a walkable position in the aisle.
    const views={
        entry:[2.36,3.58,1.27,2.36,4.65,-.035],
        coat:[4.53,5.46,1.34,2.87,5.49,-.049],
        wash:[4.53,6.66,1.34,2.87,6.66,-.05],
        tea:[5.45,6.13,1.415,6.94,6.11,-.087]
    };
    function clearInspection(){cabinet=focus='';}
    function panelsStep(step){
        let changed=false;
        for(const d of panels){
            const goal=Number(cabinet===d.zone);
            if(goal===d.amount)continue;
            d.amount=fade(d.amount,goal,step/.52);
            const t=d.amount*d.amount*(3-2*d.amount),a=d.angle*t,c=Math.cos(a),s=Math.sin(a);
            for(const o of d.meshes){
                o.rotation.y=a;
                o.position.x=d.x*(1-c)-d.z*s;
                o.position.z=d.z*(1-c)+d.x*s+d.travel*t;
            }
            changed=true;
        }
        return changed;
    }
    const reflection=interiorReflection(scene,renderer,model);
    const circuits=new Float32Array(9).fill(1);
    const tv={on:true,power:{value:1}},actual=circuits.slice(),toLocal={value:new T.Matrix4()};
    const dress=finish(model,night,floor,data,reflection,actual,tv,toLocal);dress(decor);
    const chairs=chairPreview(model,decor,actual,night);
    const furniture=furnitureLayout(model,decor,data);
    function powerTarget(){return Number(tv.on&&decor.visible.has('tv'));}
    function fade(a,b,step){return a+Math.sign(b-a)*Math.min(Math.abs(b-a),step);}
    const planters=model.children.filter(m=>m.name.startsWith('FlowerBox'));
    unit.name='B12_D1';unit.visible=false;unit.add(model);scene.add(unit);
    const infill=new T.Group();
    for(const [x,z,w,h,y] of [[10.44,6.365,.86,1.68,1.422],[10.434,4.9375,.862,1.433,1.548]]){
        const panel=new T.Mesh(new T.BoxGeometry(.02,h,w),new T.MeshStandardMaterial({color:0xd9cfc0,roughness:.78}));
        panel.position.set(x,y,z);panel.layers.enable(6);panel.castShadow=panel.receiveShadow=true;infill.add(panel);
    }
    unit.add(infill);trackSun(scene,unit,renderer,toLocal);
    const cut=cutShell(tower,renderer);
    let l,nav,p;
    function target(key){
        const t=nav.pose(key);
        // The original close-up viewpoints are nearly in the doorway. Move
        // inside before restoring a closed door on a direct room jump.
        const alternate={study:[6.209,2.84],masterbath:[8.35,6.73],bath:[8.959,3.94]};
        if(alternate[key]&&sliders.doors.some(d=>d.mode==='closed'&&d.distance(t)<.31)){
            const [x,z]=alternate[key];
            if(nav.clear(x,z))return {...t,x,z};
        }
        return t;
    }
    return {
        rooms,decor,sliders,circuits,chairs,tv,furniture,
        get cabinet(){return cabinet;},
        get inspecting(){return focus;},
        inspect(id){
            if(!id){clearInspection();return p;}
            const [x,z,,tx,tz,pitch]=views[id];
            const near=id==='entry'?x:id==='tea'?6.425:3.68;
            const stop=[0,-.14,.14,-.28,.28].map(dz=>z+dz).find(t=>nav.clear(near,t));
            if(stop===undefined)return null;
            p={x:near,z:stop,pitch,yaw:Math.atan2((x-tx)*l.sign,z-tz)};
            sliders.reset(p,l.planters);
            focus=id;cabinet=cabinet===id?'':id;
            return p;
        },
        reflect(camera,eye=p){reflection.draw(camera,l,eye,decor.visible.has('tv'));},
        updateDoors(dt,walking){
            const step=Math.min(dt,.12);
            if(walking)clearInspection();
            let changed=sliders.tick(p,step,walking);
            if(panelsStep(walking?1:step))changed=true;
            for(let i=0;i<actual.length;i++)if(actual[i]!==circuits[i]){
                actual[i]=fade(actual[i],circuits[i],step/.31);changed=true;
            }
            const target=powerTarget();
            if(tv.power.value!==target){
                tv.power.value=fade(tv.power.value,target,step/.36);changed=true;
            }
            return changed;
        },
        redecorate(){
            clearInspection();dress(decor);
            if(!nav||nav.clear(p.x,p.z))return;
            // Returning a bed or sofa while standing in its footprint.
            const saved=p;let best=Infinity,nearest;
            for(const id of Object.keys(rooms)){
                const pose=nav.pose(id),delta=Math.hypot(saved.x-pose.x,saved.z-pose.z);
                if(delta<best){best=delta;nearest=pose;}
            }
            p={...saved,x:nearest.x,z:nearest.z};sliders.reset(p,l.planters);
        },
        mount(index,level,room){
            clearInspection();const prev=l;
            l=layout(building,index,level);nav=navigation(data,l);
            picture.repeat.x=l.sign;picture.offset.x=l.sign<0?1:0;
            unit.position.set(l.origin.x,l.origin.y,l.origin.z);unit.scale.x=l.sign;
            for(const planter of planters)planter.visible=l.planters;
            infill.visible=index===1||index===2;
            cut(l);unit.visible=true;unit.updateMatrixWorld(true);
            toLocal.value.copy(unit.matrixWorld).invert();
            actual.set(circuits);tv.power.value=powerTarget();
            if(room||!prev)p=target(room||'living');
            else if(!nav.clear(p.x,p.z))p=nav.pose(p.z<5.9?'north':'south');
            else if(l.sign!==prev.sign)p.yaw*=-1;
            sliders.reset(p,l.planters);
            return p;
        },
        jump(key){clearInspection();p=target(key);sliders.reset(p,l.planters);return p;},
        destination(key){return target(key);},
        path(key){return nav.route(p,target(key));},
        sign(){return l.sign;},
        move(dx,dz){
            const q={x:p.x,z:p.z};
            nav.move(q,dx,dz);
            if(sliders.blocked(q))return false;
            p.x=q.x;p.z=q.z;
            return true;
        },
        position(eye=p){
            if(!focus){
                const loc=l.world(eye.x,eye.z)
                if(eye.h!=null)loc[1]=l.origin.y+eye.h
                return loc
            }
            const [x,z,h]=views[focus],loc=l.world(x,z);
            loc[1]=l.origin.y+h;return loc;
        },
        local(){return p;},
        location(){
            if(Math.hypot(p.x-rooms.tv[1],p.z-rooms.tv[2])<.12&&Math.sin(p.yaw)*l.sign>.36)return 'tv';
            if(p.z>11.8)return 'south';
            if(p.z<0)return 'north';
            if(p.x>3&&p.x<7.2&&p.z>7.18&&p.z<8.49&&Math.cos(p.yaw)>.35)return 'dining';
            if(p.x>3&&p.x<7.2&&p.z>7.18)return p.z>11.04?'south':'living';
            if(p.x<3.55&&p.z>=3.3&&p.z<4.6)return 'foyer';
            if(Math.hypot(p.x-rooms.bathWet[1],p.z-rooms.bathWet[2])<.12)return 'bathWet';
            if(p.x>8.36&&p.z>3.4&&p.z<4.41)return 'bath';
            if(p.z<.92&&p.x>4.2&&p.x<7.1)return 'north';
            const i=data.areas.findIndex(([a,b,c,d])=>p.x>=a&&p.x<=c&&p.z>=b&&p.z<=d);
            return ['living','dining','master','guest','child','study','kitchen','bath','masterbath','dining','bath'][i]||'dining';
        },
        leave(){clearInspection();unit.visible=false;cut(null);l=null;}
    };
}
