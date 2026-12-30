import * as T from 'three'

// Thresholds are in metres at a 48° vertical field of view. Keep the glass,
// balcony slabs and metal fascia at every distance, including in isolation.
export const crownRange=94
export function trimRange(o){
    const name=o.name.split('·')[0],m=o.material?.name
    if(m==='住宅穿孔金色铝板')return crownRange
    if(m==='金色铝板折边·住宅'||/压条|细缝|滴水|压线|细竖栏|角窗下护栏|门牌|回折边/.test(name))return 79
    if(/窗框|扶手|护栏转角|启闭扇/.test(name)||m==='窗框深香槟'||m==='黑色窗框')return 144
    return 0
}

// Before merging the original perforated sheets, fit the three solid faces
// of each distant crown in tower-local axes. This also handles rotated blocks.
function crown(root,yaw){
    const mesh=new T.MeshStandardMaterial({name:'远景香槟金屏',color:0xb29466,metalness:.45,roughness:.57})
    const panels=[],q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw)
    const inv=q.clone().invert(),p=new T.Vector3(),center=new T.Vector3(),size=new T.Vector3()
    root.traverse(o=>{
        if(o.material?.name!=='住宅穿孔金色铝板')return
        const a=o.geometry.attributes.position
        const box=new T.Box3()
        for(let i=0;i<a.count;i++)box.expandByPoint(p.fromBufferAttribute(a,i).applyQuaternion(inv))
        box.getSize(size);box.getCenter(center)
        const ends=o.name.includes('转面孔屏')
        for(const sign of ends?[-1,1]:[0]){
            p.copy(center);p.x+=sign*(size.x-.054)*.5
            panels.push(new T.Matrix4().compose(p.applyQuaternion(q),q,new T.Vector3(ends?.054:size.x,size.y,ends?size.z:.054)))
        }
    })
    if(!panels.length)return
    const proxy=new T.InstancedMesh(new T.BoxGeometry(),mesh,panels.length)
    panels.forEach((m,i)=>proxy.setMatrixAt(i,m))
    proxy.name='远景 · 冠檐';proxy.visible=false;proxy.receiveShadow=true
    root.add(proxy)
}

// The landscape, entrance and towers have different visibility lifetimes.
// Only pack static opaque site parts directly under the world root.
export function batchScene(root,towers,data){
    for(const t of data)crown(towers.get(t.id),t.angle)
    const saved=batchTowers(towers)
    return saved+batchTowers(new Map([[0,root]]))
}

// Only opaque parts or depth-writing backed panes with identical shading and
// formats can be packed together. Keep #12 intact for the interactive interior.
// The baked AO attributes (including normalized Uint8/16 data) are copied raw.
export function batchTowers(roots){
    const identity=new T.Matrix4(),groups=new Map()
    let saved=0
    for(const [id,root] of roots){
        if(id===12)continue
        groups.clear()
        root.traverse(o=>{
            if(!o.isMesh||o.isInstancedMesh||o.children.length||!o.visible||
               (o.material.transparent&&(!id||o.renderOrder!==2||!o.material.depthWrite))||
               Array.isArray(o.material)||o.isSkinnedMesh)return
            if(id===0){
                if(o.parent!==root||o.userData.navigation_surface==='water'||o.userData.garden_species||
                  !/^(园路|南庭|一期|二期|地库|主园林|下沉水庭|单元门前|街坊|道路|抬板)/.test(o.name))return
            }else if(!o.name.startsWith('B'))return
            for(let ancestor=o;ancestor!==root;ancestor=ancestor.parent)
                if(!ancestor.visible||!ancestor.matrix.equals(identity))return
            const g=o.geometry
            if(!g.index||g.groups.length||g.drawRange.count!==Infinity||Object.keys(g.morphAttributes).length)return
            const attrs=Object.entries(g.attributes)
            if(attrs.some(([,a])=>a.isInterleavedBufferAttribute))return
            const format=attrs.map(([k,a])=>[k,a.itemSize,a.normalized,a.array.constructor.name].join(':')).join()
            const trim=id===0?0:trimRange(o)
            const key=[o.material.uuid,o.renderOrder,o.castShadow,o.receiveShadow,trim,format].join('/')
            if(!groups.has(key))groups.set(key,[])
            groups.get(key).push(o)
        })
        for(const list of groups.values()){
            if(list.length<2)continue
            const head=list[0],geos=list.map(o=>o.geometry)
            const vertices=geos.reduce((n,g)=>n+g.attributes.position.count,0)
            const indices=geos.reduce((n,g)=>n+g.index.count,0)
            const g=new T.BufferGeometry()
            for(const [key,attr] of Object.entries(head.geometry.attributes)){
                const arr=new attr.array.constructor(vertices*attr.itemSize)
                let offset=0
                for(const src of geos){
                    const a=src.attributes[key].array
                    arr.set(a,offset);offset+=a.length
                }
                g.setAttribute(key,new T.BufferAttribute(arr,attr.itemSize,attr.normalized))
            }
            const idx=vertices>=65535?new Uint32Array(indices):new Uint16Array(indices)
            let v=0,i=0
            for(const src of geos){
                const a=src.index.array
                for(let k=0;k<a.length;k++)idx[i++]=v+a[k]
                v+=src.attributes.position.count
            }
            g.setIndex(new T.BufferAttribute(idx,1))
            g.computeBoundingSphere()
            head.geometry=g
            for(let j=1;j<list.length;j++)list[j].removeFromParent()
            saved+=list.length-1
        }
    }
    return saved
}

// At neighbourhood distances glazing, curtains and interior linings project
// to the same pixels. Keep the actual balcony, return and window profiles,
// baking the glass and its backing into one opaque, depth-writing surface.
// Only the camera switches representations. Inspection retains the originals.
const envelope=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,name:'远景 · 住宅外皮'})
envelope.onBeforeCompile=s=>{
    const v='varying float vPane;\n'
    s.vertexShader=v+'attribute float pane;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvPane=pane;')
    s.fragmentShader=v+s.fragmentShader.replace('#include <opaque_fragment>',`
        float fresnel=1.-abs(dot(normal,normalize(vViewPosition)));
        outgoingLight+=diffuseColor.rgb*(.13+.46*fresnel*fresnel)*vPane;
        #include <opaque_fragment>
    `)
}
const averaged=new WeakMap()
function tint(m){
    if(m.transparent)return new T.Color(/栏板/.test(m.name)?0x70808a:0x526471)
    if(!m.map?.image)return m.color
    if(!averaged.has(m.map)){
        const canvas=document.createElement('canvas')
        canvas.width=canvas.height=1
        const ctx=canvas.getContext('2d')
        ctx.drawImage(m.map.image,0,0,1,1)
        const [r,g,b]=ctx.getImageData(0,0,1,1).data
        averaged.set(m.map,new T.Color().setRGB(r/255,g/255,b/255,T.SRGBColorSpace))
    }
    return averaged.get(m.map).clone().multiply(m.color)
}
export function distantShell(root,box){
    const near=[],parts=[]
    let nv=0,ni=0
    root.traverse(o=>{
        if(!o.isMesh||o.isInstancedMesh||!o.visible||trimRange(o))return
        const {material:m,geometry:g}=o
        if(!g.index||!g.attributes.normal||!o.matrix.equals(identityMatrix))return
        near.push(o)
        if(/窗后亚麻帘|窗内暗衬|门牌鎏金/.test(m.name)||/北格栅|光伏组件|窗帘|百叶片/.test(o.name))return
        parts.push(o);nv+=g.attributes.position.count;ni+=g.index.count
    })
    if(!parts.length)return
    const positions=new Float32Array(nv*3),normals=new Int8Array(nv*3)
    const colors=new Uint8Array(nv*3),pane=new Uint8Array(nv)
    const ids=nv>65535?new Uint32Array(ni):new Uint16Array(ni)
    let i=0,j=0
    for(const o of parts){
        const {material:m,geometry:g}=o
        const {position:p,normal:n,surfaceVisibility:ao}=g.attributes
        const color=tint(m),factor=m.transparent?.96:m.metalness>.45?.76:1
        const idx=g.index.array
        for(let k=0;k<idx.length;k++)ids[j++]=i+idx[k]
        for(let k=0;k<p.count;k++,i++){
            const q=i*3,scale=factor*255*(ao?.47+.53*ao.getX(k):1)
            positions[q]=p.getX(k);positions[q+1]=p.getY(k);positions[q+2]=p.getZ(k)
            normals[q]=127*n.getX(k);normals[q+1]=127*n.getY(k);normals[q+2]=127*n.getZ(k)
            colors[q]=Math.min(255,color.r*scale);colors[q+1]=Math.min(255,color.g*scale);colors[q+2]=Math.min(255,color.b*scale)
            pane[i]=m.transparent?1:0
        }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(positions,3))
    g.setAttribute('normal',new T.BufferAttribute(normals,3,true))
    g.setAttribute('color',new T.BufferAttribute(colors,3,true))
    g.setAttribute('pane',new T.BufferAttribute(pane,1))
    g.setIndex(new T.BufferAttribute(ids,1))
    const mesh=new T.Mesh(g,envelope)
    mesh.name='远景 · 外立面';mesh.visible=false;mesh.receiveShadow=mesh.castShadow=true
    mesh.raycast=()=>{} // picking always uses the full geometry
    root.add(mesh)
    return {box,near,far:[mesh],on:true,r:167}
}
const identityMatrix=new T.Matrix4()
