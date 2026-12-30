import * as T from 'three'

// The original glTF and baked occlusion files share vertex IDs. Apply cuts
// after binding AO, before making the near batches and the far envelopes.
export async function loadSeams(){
    const response=await fetch('./facade-seams.bin?v=25')
    if(!response.ok)throw Error('立面接缝数据加载失败')
    return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json()
}

export function cutGeometry(source,rows){
    const old=source.index.array,n=source.attributes.position.count
    let pieces=0
    for(const row of rows)pieces+=(row.length-1)/4
    const count=n+4*pieces
    const g=new T.BufferGeometry()
    const index=new (count>=65535?Uint32Array:Uint16Array)(old.length+6*(pieces-rows.length))
    const attrs=[]
    for(const [key,src] of Object.entries(source.attributes)){
        if(!pieces){g.setAttribute(key,src);continue}
        if(src.isInterleavedBufferAttribute)throw Error('立面顶点布局与接缝不符')
        const size=src.itemSize,array=new src.array.constructor(count*size)
        array.set(src.array)
        attrs.push({array,size,integer:!(array instanceof Float32Array)})
        g.setAttribute(key,new T.BufferAttribute(array,size,src.normalized))
    }
    let cursor=0,out=0,next=n
    for(const row of rows){
        const at=row[0]
        if(at%6||at<cursor||at+6>old.length||old[at]!==old[at+3]||old[at+2]!==old[at+4])
            throw Error('立面面片索引与接缝不符')
        index.set(old.subarray(cursor,at),out)
        out+=at-cursor;cursor=at+6
        for(let j=1;j<row.length;j+=4){
            const start=next
            for(let corner=0;corner<4;corner++){
                const u=row[j+(corner===1||corner===2?2:0)],v=row[j+(corner>1?3:1)]
                const a=(1-u)*(1-v),b=u*(1-v),c=u*v,d=(1-u)*v
                for(const {array,size,integer} of attrs){
                    for(let i=0;i<size;i++){
                        const value=a*array[old[at]*size+i]+b*array[old[at+1]*size+i]+
                                    c*array[old[at+2]*size+i]+d*array[old[at+5]*size+i]
                        array[next*size+i]=integer?Math.round(value):value
                    }
                }
                next++
            }
            index[out++]=start;index[out++]=start+1;index[out++]=start+2
            index[out++]=start;index[out++]=start+2;index[out++]=start+3
        }
    }
    index.set(old.subarray(cursor),out)
    if(!index.length)return null
    g.setIndex(new T.BufferAttribute(index,1))
    return g
}

export function joinFacades(gltf,roots,plans){
    const objects=new Map()
    for(const root of roots.values())root.traverse(o=>{
        if(!o.isMesh)return
        const id=gltf.parser.associations.get(o)
        if(id)objects.set(id.meshes+'/'+id.primitives,o)
    })
    let total=0
    for(const [mesh,primitive,length,rows] of plans){
        const o=objects.get(mesh+'/'+primitive)
        if(o?.geometry.index?.count!==length)throw Error('立面接缝与模型版本不符 '+mesh+'/'+primitive)
        const cleaned=cutGeometry(o.geometry,rows)
        if(cleaned)o.geometry=cleaned
        else o.removeFromParent()
        total+=rows.length
    }
    return total
}

