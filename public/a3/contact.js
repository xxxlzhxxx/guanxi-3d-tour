import * as T from 'three'

// CPU compositing runs only when a piece actually moves. The normal drawing
// cost is one bilinear lookup regardless of the number of chairs or tables.
export function floorContacts(plan,buffer,offset){
    const ids=Object.keys(plan.pieces),pixelsPerM=64,w=7*pixelsPerM,h=13*pixelsPerM
    const W=128,H=192,images=new Uint8Array(buffer,offset)
    if(images.length!==ids.length*W*H)throw Error('家具阴影数据不完整')
    const field=new Uint8Array(w*h)
    const map=new T.DataTexture(field,w,h,T.RedFormat)
    map.minFilter=map.magFilter=T.LinearFilter
    let dirty=true
    const positions={}
    function compose(){
        if(!dirty)return
        dirty=false
        field.fill(255)
        ids.forEach((key,id)=>{
            const p=positions[key]
            if(!p)return
            const a=(p.w+1.28)*pixelsPerM,b=(p.d+1.28)*pixelsPerM
            const x=p.x*pixelsPerM,z=p.z*pixelsPerM,k=p.turn%4
            const sw=(k%2?b:a)*.5,sh=(k%2?a:b)*.5
            const startX=Math.max(0,Math.floor(x-sw)),endX=Math.min(w,x+sw)
            const startZ=Math.max(0,Math.floor(z-sh)),endZ=Math.min(h,z+sh)
            const co=[1,0,-1,0][k],si=[0,1,0,-1][k]
            for(let j=startZ;j<endZ;j++)for(let i=startX;i<endX;i++){
                const dx=i+.5-x,dz=j+.5-z
                const u=Math.floor((.5+(dx*co-dz*si)/a)*W)
                const v=Math.floor((.5+(dz*co+dx*si)/b)*H)
                if(u<0||u>=W||v<0||v>=H)continue
                const f=images[(id*H+v)*W+u]/255
                field[j*w+i]=Math.round(field[j*w+i]*f)
            }
        })
        map.needsUpdate=true
    }
    return {map,compose,place(id,p){positions[id]=p;dirty=true}}
}
