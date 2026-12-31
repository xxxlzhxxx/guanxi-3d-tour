import * as T from 'three'

// Work in the local coordinates of A3, including mirrored flats. A box must
// be in front of an aperture and overlap both edges of its sight cone.
// Overestimate openings and never use this test on either outside platform.
function inCone(eye,d,a,b,lo,hi,near,far){
    if(d<.015||far<d)return false
    near=Math.max(d,near)
    const l=a-eye-.12,r=b-eye+.12
    return (hi-eye)*d>=l*(l<0?far:near)&&(lo-eye)*d<=r*(r>0?far:near)
}
export function exposed(bounds,openings,x,z){
    if(z<=.15||z>=12.75)return true
    const {min:l,max:h}=bounds
    for(const [u,v,U,V] of openings){
        if(u===U){
            if(x>=u-.03&&x<u+.03)return true
            const s=Math.sign(u-x)
            if(inCone(z,s*(u-x),v,V,l.z,h.z,s*((s>0?l.x:h.x)-x),s*((s>0?h.x:l.x)-x)))return true
        }else{
            if(Math.abs(v-z)<.03)return true
            const s=Math.sign(v-z)
            if(inCone(x,s*(v-z),u,U,l.x,h.x,s*((s>0?l.z:h.z)-z),s*((s>0?h.z:l.z)-z)))return true
        }
    }
    return false
}

// The estate is moved and rotated around the room, so the selected bay is
// axis-aligned in world space. Its finished floor is above the slab datum.
export const floorOffset=.254
export function apartmentShell(root){
    const planes=[new T.Plane(new T.Vector3(-1,0,0)),new T.Plane(new T.Vector3(1,0,0)),
        new T.Plane(new T.Vector3(0,-1,0)),new T.Plane(new T.Vector3(0,1,0))]
    const blocks=new Map(),variants=new Map()
    for(const mesh of root.children){
        const id=mesh.userData.block
        if(!id||!mesh.isMesh)continue
        if(!blocks.has(id))blocks.set(id,[])
        blocks.get(id).push([mesh,mesh.material])
    }
    let current=[]
    return (building,bay)=>{
        // Only remove this flat's old glazing, walls and balcony, including
        // the projecting end wall if the flat is at the end of the building.
        const center=3.5*bay.sign,half=bay.width/2
        planes[0].constant=center-half-(bay.i===0?.6:0)
        planes[1].constant=-center-half-(bay.i===building.floor_bays.length-1?.6:0)
        planes[2].constant=-floorOffset-.005
        planes[3].constant=floorOffset-building.floor_height-.005
        const next=blocks.get(building.id)||[]
        if(next===current)return
        for(const [mesh,original] of current)mesh.material=original
        current=next
        for(const [mesh,original] of current){
            // Materials are shared between towers. Never clip another tower
            // or allocate new materials on each floor / apartment change.
            if(!variants.has(original)){
                const cut=original.clone()
                cut.onBeforeCompile=original.onBeforeCompile
                cut.customProgramCacheKey=original.customProgramCacheKey
                cut.clippingPlanes=planes
                cut.clipIntersection=true
                variants.set(original,cut)
            }
            mesh.material=variants.get(original)
        }
    }
}

// Draw just the visible placements of each species, in at most three batches.
// Vertex data is immutable. Only the compact list of transforms changes.
export function windowPark(root,openings){
    const props=[],proto=new Map(),clusters=[],visible=new T.Frustum()
    const mat=new T.Matrix4(),local=new T.Matrix4(),eye=new T.Vector3()
    for(const o of [...root.children]){
        const {proto:id,placements,range,lod=0}=o.userData
        o.updateMatrix();o.matrixAutoUpdate=false
        if(o.material.transparent)o.material.forceSinglePass=true
        const box=o.geometry.boundingBox
        if(!id){
            props.push({o,box,bounds:new T.Box3()})
            continue
        }
        if(placements)proto.set(id,{rows:placements,levels:[]})
        const type=proto.get(id)
        const batch=new T.InstancedMesh(o.geometry,o.material,type.rows.length)
        batch.frustumCulled=false
        batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
        batch.matrixAutoUpdate=false
        type.levels[lod]={max:range?range**2:Infinity,batch}
        root.remove(o);root.add(batch)
    }
    const pos=new T.Vector3(),rot=new T.Quaternion(),scl=new T.Vector3()
    const grid=new Map()
    for(const {rows,levels} of proto.values()){
        const base=levels[0].batch.geometry.boundingBox
        for(const transform of rows){
            pos.fromArray(transform);rot.fromArray(transform,3);scl.fromArray(transform,7)
            const m=new T.Matrix4().compose(pos,rot,scl)
            const id=Math.floor(pos.x/16)+':'+Math.floor(pos.z/16)
            if(!grid.has(id))grid.set(id,{box:new T.Box3(),bounds:new T.Box3(),rows:[]})
            const tile=grid.get(id)
            const box=base.clone().applyMatrix4(m)
            tile.box.union(box)
            tile.rows.push({xyz:box.getCenter(new T.Vector3()),m,levels})
        }
    }
    clusters.push(...grid.values())
    const batches=Array.from(proto.values()).flatMap(v=>v.levels.map(k=>k.batch))
    const selectShell=apartmentShell(root)
    return {
        select(building,bay){
            selectShell(building,bay)
            root.updateWorldMatrix(true,false)
            local.makeScale(bay.sign,1,1).multiply(root.matrixWorld)
            for(const v of [...props,...clusters]){
                v.bounds.copy(v.box).applyMatrix4(local)
            }
        },
        frame(camera,x,z){
            camera.updateMatrixWorld()
            mat.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(root.matrixWorld)
            visible.setFromProjectionMatrix(mat)
            eye.copy(camera.position).applyMatrix4(mat.copy(root.matrixWorld).invert())
            for(const v of props)v.o.visible=visible.intersectsBox(v.box)&&exposed(v.bounds,openings,x,z)
            for(const batch of batches)batch.count=0
            for(const tile of clusters){
                if(!visible.intersectsBox(tile.box)||!exposed(tile.bounds,openings,x,z))continue
                for(const v of tile.rows){
                    const d=eye.distanceToSquared(v.xyz)
                    for(const {max,batch} of v.levels){
                        if(d>max)continue
                        batch.setMatrixAt(batch.count++,v.m)
                        break
                    }
                }
            }
            for(const batch of batches){
                batch.visible=batch.count>0
                if(!batch.visible)continue
                batch.instanceMatrix.clearUpdateRanges()
                batch.instanceMatrix.addUpdateRange(0,batch.count*16)
                batch.instanceMatrix.needsUpdate=true
            }
        }
    }
}


// Keep the room interactive while the worker downloads the garden. A cancelled
// request must not replace a later choice, even if GLTF parsing has started.
export function gardenControl(button,params,{load,show,failed}){
    let pending=null,ready=false,active=false
    function label(text,title){
        button.textContent=text
        button.title=title
        button.setAttribute('aria-pressed',String(active))
    }
    async function select(full,remember=false){
        if(remember){
            if(full)params.delete('garden')
            else params.set('garden','simple')
            history.replaceState(null,'','?'+params)
        }
        pending?.abort()
        pending=null
        if(full&&!ready){
            const request=new AbortController()
            pending=request
            const progress=f=>{
                if(request.signal.aborted)return
                label(f===1?'准备园景…':'园景 '+Math.round(f*100)+'%','点击停止加载，使用简化园景')
            }
            label('加载园景…','点击停止加载，使用简化园景')
            try{
                await load(request.signal,progress)
                if(request.signal.aborted)return false
                ready=true
            }catch(err){
                if(request.signal.aborted)return false
                label('重试园景','重新加载全区园景')
                failed(err)
                return false
            }finally{
                if(pending===request)pending=null
            }
        }
        active=full
        if(full)label('全区园景','切换到简化园景')
        else label('简化园景','切换到全区园景')
        show(full)
        return full
    }
    button.onclick=()=>select(!pending&&!active,true)
    return {
        // The benchmark measures two simplified scenes before enabling the park.
        start:()=>select(!params.has('bench')&&params.get('garden')!=='simple'),
        enable:()=>select(true)
    }
}

export async function readPark(loader,progress,signal){
    signal.throwIfAborted()
    const worker=new Worker(new URL('./assemble.js?v=3.2',import.meta.url))
    let bytes,abort
    try{
        bytes=await new Promise((resolve,reject)=>{
            abort=()=>reject(signal.reason)
            signal.addEventListener('abort',abort,{once:true})
            worker.onerror=e=>reject(Error(e.message))
            worker.onmessage=({data})=>{
                if(data.error)reject(Error(data.error))
                else if(data.bytes)resolve(data.bytes)
                else progress(data.progress)
            }
        })
    }finally{
        signal.removeEventListener('abort',abort)
        worker.terminate()
    }
    return (await loader.parseAsync(bytes,'./')).scene
}

// Static ground shadows under the surveyed roadside rows. Render a small,
// filtered field once rather than rerendering trees into cascaded maps.
export function roadside(positions){
    const w=2048,h=512
    const pixels=new Uint8Array(w*h).fill(255)
    function oval(x,z,rx,rz,amount){
        const cx=(x+256)*4,cy=(z-94)*4
        const u=rx*4,v=rz*4
        for(let j=Math.max(0,Math.floor(cy-v));j<Math.min(h,cy+v);j++){
            for(let i=Math.max(0,Math.floor(cx-u));i<Math.min(w,cx+u);i++){
                const r=((i-cx)/u)**2+((j-cy)/v)**2
                if(r<1)pixels[j*w+i]*=1-amount*Math.min(1,(1-r)*1.8)
            }
        }
    }
    for(const [x,,z,rx,y,rz] of positions){
        if(z<98)continue
        oval(x,z,rx*.48,rz*.51,.57)
        oval(x-.31*y,z-.66*y,rx*.62,rz*.94,.51)
        for(let k=0;k<9;k++){
            const a=k*2.4+z
            oval(x-.31*y+.32*rx*Math.sin(a),z-.66*y+.59*rz*Math.cos(a),rx*.23,rz*.29,.42)
        }
    }
    const field=new T.DataTexture(pixels,w,h,T.RedFormat)
    field.magFilter=T.LinearFilter;field.minFilter=T.LinearMipMapLinearFilter
    field.generateMipmaps=true;field.needsUpdate=true
    const shaded=new Map()
    return object=>{
        const mat=object.material
        if(!shaded.has(mat)){
            const ground=mat.clone()
            ground.onBeforeCompile=s=>{
                s.uniforms.a3Road={value:field}
                s.vertexShader='varying vec2 roadUV;\n'+s.vertexShader.replace('#include <begin_vertex>',
                    '#include <begin_vertex>\n roadUV=(position.xz+vec2(256.,-94.))/vec2(512.,128.);')
                s.fragmentShader='uniform sampler2D a3Road; varying vec2 roadUV;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
                    'outgoingLight*=.25+.75*texture2D(a3Road,clamp(roadUV,0.,1.)).r;\n#include <opaque_fragment>')
            }
            ground.customProgramCacheKey=()=> 'a3-road'
            shaded.set(mat,ground)
        }
        object.material=shaded.get(mat)
    }
}

