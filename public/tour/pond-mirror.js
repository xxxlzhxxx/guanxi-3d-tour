import * as T from 'three';

// Group flat water triangles at their individual model elevations. Preserve shared
// vertex attributes, so the three terraces don't reflect a single fictitious plane.
export function splitSurface(o) {
    const g=o.geometry,p=g.attributes.position,levels=new Map();
    const index=i=>g.index?g.index.getX(i):i;
    for(let i=0;i<(g.index?.count??p.count);i+=3){
        const a=index(i),b=index(i+1),c=index(i+2),h=p.getY(a);
        if(Math.max(Math.abs(p.getY(b)-h),Math.abs(p.getY(c)-h))>.001)throw Error('非水平池面 '+o.name);
        const key=h.toFixed(3);
        if(!levels.has(key))levels.set(key,[]);
        levels.get(key).push(a,b,c);
    }
    const pieces=[];
    for(const [h,ids] of levels){
        const geo=new T.BufferGeometry(),box=new T.Box3(),v=new T.Vector3();
        for(const [k,a] of Object.entries(g.attributes))geo.setAttribute(k,a);
        geo.setIndex(ids);
        for(const id of ids)box.expandByPoint(v.fromBufferAttribute(p,id));
        geo.boundingBox=box;geo.boundingSphere=box.getBoundingSphere(new T.Sphere());
        const obj=pieces.length?o.clone(false):o;
        obj.geometry=geo;
        if(obj!==o)o.parent.add(obj);
        pieces.push({obj,h:Number(h),box:box.clone().applyMatrix4(o.matrixWorld)});
    }
    return pieces;
}

// Project the reflected camera onto the pool, clipping everything beneath the waterline.
// Reuse the render while ripples move. During navigation refresh at most one plane per tick.
export function makeMirrors(scene,renderer,stage,panels){
    const mirror=new T.PerspectiveCamera(),view=new T.Matrix4(),frustum=new T.Frustum();
    const direction=new T.Vector3(),clip=new T.Vector4(),q=new T.Vector4(),plane=new T.Plane();
    const compact=matchMedia('(max-width:720px)').matches;
    const groups=[],blank=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);
    blank.needsUpdate=true;
    const allow=new URLSearchParams(location.search).get('reflections')!=='0';
    const half=renderer.extensions.has('EXT_color_buffer_float')&&renderer.extensions.has('OES_texture_float_linear');
    for(const p of panels){
        let group=groups.find(g=>Math.abs(g.h-p.h)<.009);
        if(!group){
            group={h:p.h,parts:[],tex:{value:blank},matrix:{value:new T.Matrix4()},valid:{value:0},revision:-1,
                eye:new T.Vector3(),ray:new T.Vector3(),last:-Infinity,projection:new T.Matrix4()};
            groups.push(group);
        }
        p.mirror=group;group.parts.push(p);
    }
    // Measure visible water fragments after opaque geometry, not just the bounding
    // box. Poll asynchronously once the GPU has answered, never stall the camera.
    const gl=renderer.getContext(),test=gl.ANY_SAMPLES_PASSED;
    const prev=new T.Matrix4();
    let revision=0,lastUpdate=-Infinity,renders=0,due=false,queries=false,serial=0;
    for(const p of panels){
        p.obj.renderOrder=1;
        p.obj.onBeforeRender=()=>{
            if(!p.check||p.pending)return;
            p.query??=gl.createQuery();
            if(!p.query){p.seen=true;p.serial=serial;p.check=false;due=true;return;}
            gl.beginQuery(test,p.query);p.started=true;
        };
        p.obj.onAfterRender=()=>{
            if(!p.started)return;
            gl.endQuery(test);p.started=false;p.check=false;p.pending=true;
            p.serial=serial;queries=true;
        };
    }
    function capture(g,cam,now,detail){
        if(!g.rt){
            const w=compact?448:896,h=compact?448:544;
            g.rt=new T.WebGLRenderTarget(w,h,{type:half?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true});
            g.tex.value=g.rt.texture;
        }
        mirror.position.copy(cam.position);mirror.position.y=2*g.h-cam.position.y;
        cam.getWorldDirection(direction);direction.y*=-1;
        mirror.up.setFromMatrixColumn(cam.matrixWorld,1);mirror.up.y*=-1;
        mirror.lookAt(direction.add(mirror.position));mirror.updateMatrixWorld();
        mirror.fov=cam.fov;mirror.aspect=cam.aspect;mirror.near=.08;mirror.far=215;
        mirror.zoom=cam.zoom*.90;mirror.updateProjectionMatrix();
        const proj=mirror.projectionMatrix, e=proj.elements;
        plane.normal.set(0,1,0);plane.constant=-g.h+.012;plane.applyMatrix4(mirror.matrixWorldInverse);
        clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
        q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
        const denom=clip.dot(q);
        if(denom<.00001){g.valid.value=0;g.distance=Infinity;return;}
        clip.multiplyScalar(2/denom);
        e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;
        mirror.projectionMatrixInverse.copy(proj).invert();
        g.matrix.value.multiplyMatrices(proj,mirror.matrixWorldInverse);
        const target=renderer.getRenderTarget(),visible=panels.map(p=>p.obj.visible);
        // No recursion, no water sampling the texture it is currently writing.
        try{
            for(const p of panels)p.obj.visible=false;
            renderer.setRenderTarget(g.rt);
            detail?.(true);
            renderer.render(scene,mirror);
        }finally{
            detail?.(false);
            renderer.setRenderTarget(target);
            panels.forEach((p,i)=>p.obj.visible=visible[i]);
        }
        g.valid.value=1;g.last=now;g.eye.copy(cam.position);cam.getWorldDirection(g.ray);
        g.projection.copy(cam.projectionMatrix);g.revision=revision;
        stage.dataset.mirrorFrames=String(++renders);
    }
    return {
        dirty(){revision++;},
        pending:now=>queries||due&&now-lastUpdate>=(compact?145:85),
        update(now,cam,detail){
            due=false;
            cam.updateMatrixWorld();cam.getWorldDirection(direction);
            frustum.setFromProjectionMatrix(view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
            const changed=!prev.equals(view);
            if(changed){prev.copy(view);serial++;}
            queries=false;
            for(const p of panels){
                if(p.pending&&gl.getQueryParameter(p.query,gl.QUERY_RESULT_AVAILABLE)){
                    p.seen=!!gl.getQueryParameter(p.query,gl.QUERY_RESULT);p.pending=false;
                }
                if(p.pending)queries=true;
                p.near=p.obj.visible&&cam.position.y>p.h+.025&&frustum.intersectsBox(p.box)&&p.box.distanceToPoint(cam.position)<88;
                p.check=p.near&&p.serial!==serial;
                if(!p.near){p.seen=false;p.serial=-1;}
            }
            let priority=-Infinity,chosen=null,inView=0;
            for(const g of groups){
                let d=Infinity;
                if(cam.position.y>g.h+.025){
                    for(const p of g.parts)if(p.near&&p.seen)d=Math.min(d,p.box.distanceToPoint(cam.position));
                }
                g.distance=d;
                if(d>88){g.valid.value=0;continue;}
                inView++;
                if(!allow)continue;
                const shift=g.eye.distanceTo(cam.position),angle=g.ray.dot(direction);
                const moved=shift>.045||angle<.9996||!cam.projectionMatrix.equals(g.projection);
                if(!g.rt||shift>Math.max(2,d*.25)||angle<.70||revision!==g.revision)g.valid.value=0;
                else g.valid.value=1;
                if(!moved&&g.valid.value)continue;
                const rank=(g.valid.value?0:1000)+Math.min(800,(now-g.last)*.24)-3*d;
                if(rank>priority){priority=rank;chosen=g;}
            }
            if(chosen){
                if(now-lastUpdate>=(compact?145:85)||chosen.revision!==revision){
                    capture(chosen,cam,now,detail);lastUpdate=now;
                    due=groups.some(g=>g!==chosen&&g.distance<=88&&!g.valid.value);
                }else due=true;
            }
            stage.dataset.waterMirror=String(groups.filter(g=>g.valid.value).length);
            stage.dataset.visibleWater=String(inView);
            return inView>0;
        }
    };
}
