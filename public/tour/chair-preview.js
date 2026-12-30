import * as T from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';

// Keep imported geometry in its own group. The flat, the reference furniture
// and the six editable placement records are never modified by the loader.
function dispose(root){
    const disposed=new Set();
    function release(res){
        if(!res||disposed.has(res))return;
        disposed.add(res);res.dispose?.();
    }
    root?.traverse(o=>{
        release(o.geometry);
        for(const m of [].concat(o.material||[])){
            for(const v of Object.values(m))if(v?.isTexture)release(v);
            release(m);
        }
    });
}
export async function readChair(file,circuits,night,index=1){
    const data=await file.arrayBuffer(),dv=new DataView(data);
    if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2)throw Error('请选择 GLB 2.0 模型。');
    const json=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,dv.getUint32(12,true))));
    if([...(json.images||[]),...(json.buffers||[])].some(part=>part.uri!=null))
        throw Error('请导出内嵌贴图和几何的 GLB。');
    const manager=new T.LoadingManager();
    manager.setURLModifier(url=>{
        if(!url.startsWith('blob:'))throw Error('请使用内嵌资源。');
        return url;
    });
    const {scene}=await new GLTFLoader(manager).parseAsync(data,'');
    try{
        const box=new T.Box3().setFromObject(scene,true),dim=box.getSize(new T.Vector3());
        if(box.isEmpty()||!dim.toArray().every(d=>d>.00001&&Number.isFinite(d)))throw Error('模型需要有宽度、深度和高度。');
        scene.traverse(o=>{
            if(o.isLight||o.isSkinnedMesh||o.isCamera)throw Error('请使用静态家具模型。');
            if(!o.isMesh)return;
            o.layers.enable(6);o.castShadow=o.receiveShadow=true;
            for(const m of [].concat(o.material)){
                m.onBeforeCompile=s=>{
                    s.uniforms.seatLights={value:circuits};
                    s.uniforms.seatNight=night;
                    s.fragmentShader='uniform float seatLights[9],seatNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
                        `float seatOn=seatLights[${index}];
                        outgoingLight*=mix(.58-.44*seatNight,.9,seatOn);
                        outgoingLight+=diffuseColor.rgb*vec3(1.,.805,.62)*seatOn*(.19+.42*seatNight);
                        #include <opaque_fragment>`);
                };
                m.customProgramCacheKey=()=>'d1-local-chair'+index;
            }
        });
        const centered=new T.Group(),c=box.getCenter(new T.Vector3());
        centered.add(scene);scene.position.sub(c.setY(box.min.y));
        return {root:centered,dim};
    }catch(e){dispose(scene);throw e;}
}

export function chairPreview(model,decor,circuits,night){
    const slots=Object.entries(decor.items).filter(([id,item])=>item.placement||id==='armchair').map(([id,item])=>{
        const originals=model.children.filter(o=>o.userData.piece===id);
        const lounge=id==='armchair';
        const upholstery=originals.filter(o=>o.material.name===(lounge?'D1.velvet':'D1.seaLeather'));
        for(const o of upholstery){
            const m=o.material;
            o.material=m.clone();
            o.material.onBeforeCompile=m.onBeforeCompile;
            o.material.customProgramCacheKey=m.customProgramCacheKey;
        }
        const anchor=new T.Group();
        anchor.name='试摆 · '+item.name;anchor.userData.piece=id;model.add(anchor);
        const [x,z,a]=item.placement||[item.pivot[0],item.pivot[2],0];
        anchor.position.set(x,item.pivot[1],z);anchor.rotation.y=a;
        return {id,x,z,a,anchor,originals,upholstery,lounge,color:upholstery[0].material.color.clone()};
    }).sort((a,b)=>a.id.localeCompare(b.id));
    // Clones share GPU resources. Release an imported asset only when its last seat is replaced.
    const installed=new Map();
    function apply(settings){
        const changes=slots.filter(s=>settings.to===s.id||settings.to==='all'&&!s.lounge)
            .map(({id,x,z,a})=>[id,settings.reset?null:{x,z,a,w:settings.w,d:settings.d}]);
        if(decor.acceptSeats&&!decor.acceptSeats(changes)){
            if(settings.asset)dispose(settings.asset.root);
            throw Error('seat-space');
        }
        const selected=[];
        const old=new Set(installed.values());
        for(const {id,x,z,a,anchor,originals,upholstery,color,lounge} of slots){
            if(settings.to!==id&&!(settings.to==='all'&&!lounge))continue;
            const asset=settings.asset;
            const transform=new T.Matrix4();
            anchor.clear();installed.delete(id);
            if(!settings.reset){
                selected.push(id);
                const {w,d,h}=settings;
                if(asset){
                    const {root,dim}=asset;
                    const copy=root.clone();
                    copy.scale.set(w/dim.x,h/dim.y,d/dim.z);
                    if(settings.reverse)copy.rotation.y=Math.PI;
                    anchor.add(copy);installed.set(id,asset);
                }else{
                    const pivot=new T.Matrix4().makeRotationY(a).setPosition(x,anchor.position.y,z);
                    const scale=lounge?new T.Vector3(w/.85,h/.863,d/.81):new T.Vector3(w/.52,h/.843,d/.50);
                    transform.copy(pivot).scale(scale).multiply(pivot.invert());
                }
                decor.footprints.set(id,{x,z,a,w,d});
            }else decor.footprints.delete(id);
            for(const o of originals){
                o.userData.replaced=!!asset;
                o.matrixAutoUpdate=false;o.matrix.copy(transform);o.matrixWorldNeedsUpdate=true;
            }
            for(const o of upholstery){
                o.material.color.copy(color);
                if(!settings.reset&&!asset)o.material.color.set(settings.tint);
            }
        }
        for(const asset of installed.values())old.delete(asset);
        for(const asset of old)dispose(asset.root);
        decor.seatsChanged?.();
        decor.set(selected,true);
    }
    return {apply,read:(file,lounge)=>readChair(file,circuits,night,lounge?0:1),slots};
}

export function installChairPreview(chairs,refresh){
    const $=id=>document.getElementById(id);
    const file=$('chair-input'),tint=$('chair-tint'),image=$('chair-photo'),to=$('chair-location');
    const message=$('chair-message'),apply=$('chair-apply'),panel=$('chair-preview');
    const inputs=['width','depth','height'].map(id=>$('chair-'+id));
    let selection=0;
    const living=()=>panel.dataset.room==='living';
    function defaults(){
        file.value='';file.onchange();$('chair-reverse').checked=false;
        tint.value=living()?'#21666c':tint.defaultValue;
        inputs.forEach((el,i)=>{
            if(i<2)el.max=living()?94:60;
            el.value=living()?[85,81,86.3][i]:el.defaultValue;
        });
    }
    function roomChanged(){
        to.replaceChildren();
        if(living())to.add(new Option('窗边单椅','armchair'));
        else{
            to.add(new Option('全部六把','all'));
            for(const {id,lounge} of chairs.slots)if(!lounge)to.add(new Option('餐椅 '+id.slice(4),id));
        }
        apply.textContent=living()?'放到窗边':'放到餐桌旁';
        panel.querySelector('summary').textContent=(living()?'单椅':'餐椅')+'试摆 · 商品图 / GLB';
        defaults();
    }
    function sample(u,v){
        const x=Math.min(image.width-3,Math.max(2,Math.floor(u*image.width)));
        const y=Math.min(image.height-3,Math.max(2,Math.floor(v*image.height)));
        const pixels=image.getContext('2d').getImageData(x-2,y-2,5,5).data;
        const rgb=[0,1,2].map(i=>pixels.filter((_,j)=>j%4===i).sort()[12]);
        tint.value='#'+rgb.map(c=>c.toString(16).padStart(2,'0')).join('');
    }
    image.onclick=e=>{
        const r=image.getBoundingClientRect();
        sample((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
    };
    file.onchange=async()=>{
        const token=++selection,f=file.files[0],glb=/\.glb$/i.test(f?.name);
        $('chair-flip').hidden=!glb;$('chair-color').hidden=glb;
        image.hidden=true;message.textContent='';apply.disabled=false;
        if(!f)return;
        if(glb){message.textContent='按下方尺寸缩放。默认模型正面朝 −Z。';return;}
        apply.disabled=true;
        try{
            const bitmap=await createImageBitmap(f);
            if(selection!==token){bitmap.close();return;}
            const s=Math.min(320/bitmap.width,210/bitmap.height);
            image.width=Math.max(5,Math.round(bitmap.width*s));image.height=Math.max(5,Math.round(bitmap.height*s));
            image.getContext('2d').drawImage(bitmap,0,0,image.width,image.height);bitmap.close();
            image.hidden=false;sample(.5,.5);message.textContent='点图取色，沿用环抱椅造型。';apply.disabled=false;
        }catch{message.textContent='无法读取，请用 JPG、PNG 或 WebP。';}
    };
    apply.onclick=async()=>{
        if(!inputs.every(el=>el.reportValidity()))return;
        const [w,d,h]=inputs.map(el=>el.valueAsNumber/100);
        const token=++selection,f=file.files[0],slot=to.value;
        apply.disabled=true;
        try{
            const asset=/\.glb$/i.test(f?.name)?await chairs.read(f,living()):null;
            if(token!==selection){dispose(asset?.root);return;}
            chairs.apply({w,d,h,to:slot,reverse:$('chair-reverse').checked,tint:tint.value,asset});
            refresh();
            message.textContent=(asset?'已放入模型':'已更新尺寸与颜色')+' · '+Array.from(to.options).find(o=>o.value===slot).text;
        }catch(e){message.textContent=e.message==='seat-space'?'座椅会超出房间或挡路，请先在平面摆放中复位。':'试摆失败，请检查图片或内嵌贴图的静态 GLB。';}
        finally{if(token===selection)apply.disabled=false;}
    };
    $('chair-reset').onclick=()=>{
        defaults();
        try{chairs.apply({to:to.value,reset:true});refresh();}
        catch{message.textContent='请先在平面摆放中复位，再还原座椅。';return;}
        message.textContent='已还原原款。';
    };
    panel.addEventListener('roomchange',roomChanged);roomChanged();
    panel.ontoggle=()=>{if(panel.open)panel.scrollIntoView({block:'nearest'});};
}
