import * as T from 'three';
import {depths,projection} from './d1-space.js?v=47';
// Correct the legacy projecting slabs on tower 12 only. Keep vertex order for the baked facade AO.
export function flowerbeds(root,b){
    const [cx,cy]=b.position;
    const entries=[];
    for(const [index,bay] of b.floor_bays.entries())for(const side of ['south','north']){
        const old=bay[side+'_balcony'],dir=side==='south'?1:-1;
        const edge=projection(bay,index,side);
        const d=depths[side],base=-cy-bay[side];
        for(let f=old.floorStart;f<=old.floorEnd;f++)entries.push({
            x:cx+edge.x,z:base+dir*(d*.50+.04),y:b.base+(f-1)*b.floor_height+.254,w:edge.width-.17,d:d-.16
        });
    }
    root.traverse(o=>{
        if(!o.isMesh||!/^B12\|([南北]?阳台|挑板侧缘)/.test(o.name))return;
        const side=o.name.includes('北阳台')?'north':'south',dir=side==='north'?-1:1;
        const p=o.geometry.attributes.position;
        for(let i=0;i<p.count;i++){
            const x=p.getX(i)-cx,z=p.getZ(i);
            const bay=b.floor_bays.find(t=>Math.abs(x-t.x)<t.width/2);
            if(!bay)continue;
            const base=-cy-bay[side],old=bay[side+'_balcony'];
            const edge=projection(bay,b.floor_bays.indexOf(bay),side);
            p.setX(i,cx+edge.x+(x-old.x)*edge.width/old.width);
            p.setZ(i,base+(z-base)*depths[side]/old.projection);
        }
        p.needsUpdate=true;o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere();
    });
    // Use the revised centres for the floor-view camera after deforming the legacy mesh.
    for(const [index,bay] of b.floor_bays.entries())for(const side of ['south','north']){
        Object.assign(bay[side+'_balcony'],projection(bay,index,side),{projection:depths[side]});
    }
    const transform=new T.Object3D();
    function band(geo,color,qty,place){
        const part=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color}),entries.length*qty);
        part.name='B12|花池';part.receiveShadow=true;
        let n=0;
        for(const v of entries)for(let j=0;j<qty;j++){
            place(v,j);transform.updateMatrix();part.setMatrixAt(n++,transform.matrix);
        }
        root.add(part);
    }
    band(new T.BoxGeometry(),0xe6dbc8,1,v=>{
        transform.position.set(v.x,v.y-.018,v.z);transform.scale.set(v.w,.035,v.d);
    });
}
