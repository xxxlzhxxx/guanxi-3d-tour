import * as T from 'three';

// A glTF clump has a mesh per leaf/flower colour. Keep the linked meshes,
// grouping only visible neighbourhoods for submission to the GPU.
export function groundCover(root,stage){
    const groups=new Map(),clumps=[];
    root.traverse(o=>{
        if(o.userData.garden_detail)clumps.push(o);
        if(o.userData.apron&&o.material?.map)o.material.map.anisotropy=4;
    });
    for(const clump of clumps){
        clump.traverse(part=>{
            if(!part.isMesh)return;
            const p=part.matrixWorld.elements;
            const k=[part.geometry.uuid,part.material.uuid,Math.floor(p[12]/32),Math.floor(p[14]/32)].join('/');
            if(!groups.has(k))groups.set(k,[]);
            groups.get(k).push(part);
        });
        clump.removeFromParent();
    }
    for(const parts of groups.values()){
        const first=parts[0];
        const batch=new T.InstancedMesh(first.geometry,first.material,parts.length);
        batch.name='花境 · '+first.material.name;
        parts.forEach((part,i)=>batch.setMatrixAt(i,part.matrixWorld));
        batch.computeBoundingSphere();batch.receiveShadow=true;
        root.add(batch);
    }
    stage.dataset.groundCover=String(clumps.length);
}
