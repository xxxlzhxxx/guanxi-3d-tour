import * as T from 'three'

// A narrow rectangle inside each opaque tower volume. Leave the entrance,
// parapet, end rooms and any gaps in the plan out of the occluder.
function screens(buildings){
    const walls=[]
    for(const b of buildings){
        const c=Math.cos(b.angle),s=Math.sin(b.angle)
        const bays=[...b.floor_bays].sort((a,b)=>a.x-b.x)
        const add=(left,right,levels)=>{
            if(right-left<=4||levels<3)return
            const u=(left+right)*.5
            walls.push({id:b.id,x:b.position[0]+c*u,z:-b.position[1]-s*u,
                nx:s,nz:c,half:(right-left)*.5-1.7,
                low:b.base+b.floor_height+.5,high:b.base+b.floor_height*levels-1.5})
        }
        for(const floor of new Set(bays.map(b=>b.floors))){
            let start=null,end
            for(const p of bays){
                if(p.floors<floor||p.north<1.5||p.south> -1.5)continue
                const a=p.x-p.width*.5
                if(start!==null&&a>end+.02){add(start,end,floor);start=null}
                if(start===null)start=a
                end=p.x+p.width*.5
            }
            if(start!==null)add(start,end,floor)
        }
    }
    return walls
}

// Test the entire AABB against the five half spaces behind a single screen.
// Never reject a box just because its centre or some of its corners are hidden.
function occluded(box,wall,eye){
    const {x,z,nx,nz,half,low,high}=wall
    const dx=x-eye.x,dz=z-eye.z,dist=dx*nx+dz*nz
    if(Math.abs(dist)<.5)return false
    const front=Math.sign(dist),a=front*nx,b=front*nz,d=dist*front
    const {min,max}=box
    const u=dx*nz-dz*nx
    const inside=(i,j,k)=>i*((i>0?min:max).x-eye.x)+j*((j>0?min:max).y-eye.y)+k*((k>0?min:max).z-eye.z)
    return inside(a,0,b)>d+.15&&
        inside(d*nz-(u-half)*a,0,-d*nx-(u-half)*b)>0&&
        inside((u+half)*a-d*nz,0,(u+half)*b+d*nx)>0&&
        inside((eye.y-low)*a,d,(eye.y-low)*b)>0&&
        inside((high-eye.y)*a,-d,(high-eye.y)*b)>0
}

export function towerVisibility(roots,data){
    const walls=screens(data),clip=new T.Matrix4(),frustum=new T.Frustum(),hidden=[]
    const entries=[]
    for(const [id,root] of roots){
        const box=new T.Box3().setFromObject(root),parts=[]
        root.traverse(o=>{
            if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh)return
            if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
            parts.push({o,bounds:o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)})
        })
        entries.push({id,root,box,parts})
    }
    return {
        cull(camera){
            camera.updateMatrixWorld()
            frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
            for(const {id,root,box,parts} of entries){
                if(!root.visible)continue
                if(!frustum.intersectsBox(box)||walls.some(w=>w.id!==id&&occluded(box,w,camera.position))){
                    hidden.push(root);root.visible=false
                    continue
                }
                for(const {o,bounds} of parts)if(o.visible&&!frustum.intersectsBox(bounds)){
                    hidden.push(o);o.visible=false
                }
            }
        },
        restore(){
            for(const o of hidden)o.visible=true
            hidden.length=0
        }
    }
}

