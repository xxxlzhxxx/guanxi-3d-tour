import * as T from 'three';

// A top-down, metre-scaled contact field for low planting and building plinths.
// It attenuates diffuse skylight only. The direct sun uses the real shadow map.
export function gardenContacts(root, buildings, stage) {
    const size=2048, span=448, canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);
    ctx.translate(size/2,size/2);ctx.scale(size/span,size/span);
    const stamp=document.createElement('canvas');
    stamp.width=stamp.height=96;
    const brush=stamp.getContext('2d'),shade=brush.createRadialGradient(48,48,0,48,48,48);
    for(const [r,a] of [[0,.72],[.12,.53],[.38,.24],[.67,.095],[1,0]])shade.addColorStop(r,'rgba(0,0,0,'+a+')');
    brush.fillStyle=shade;brush.fillRect(0,0,96,96);
    const p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion();
    let count=0;
    root.traverse(o=>{
        if(!o.isMesh||(!o.userData.navigation_trunk_radius&&o.userData.garden_species!=='shrub'))return;
        o.matrixWorld.decompose(p,q,s);
        const small=o.userData.garden_species==='shrub';
        const r=small?Math.max(.45,s.x*.87):Math.min(5,Math.max(1.25,s.x*.67));
        ctx.globalAlpha=small?.72:.87;
        ctx.drawImage(stamp,p.x-r,p.z-r,2*r,2*r);count++;
    });
    ctx.globalAlpha=1;
    // Union adjacent bays before blurring so each return darkens only once.
    const mask=document.createElement('canvas');mask.width=mask.height=size;
    const c=mask.getContext('2d');
    c.setTransform(ctx.getTransform());
    for(const b of buildings){
        c.save();c.translate(b.position[0],-b.position[1]);c.rotate(-b.angle);
        for(const f of b.floor_bays)c.fillRect(f.x-f.width/2,-f.north,f.width,f.north-f.south);
        c.restore();
    }
    ctx.resetTransform();
    for(const [blur,alpha] of [[8,.35],[2.4,.46]]){
        ctx.filter='blur('+blur+'px)';ctx.globalAlpha=alpha;ctx.drawImage(mask,0,0);
    }
    const map=new T.CanvasTexture(canvas);
    map.flipY=false;
    const variants=new Map();
    root.traverse(o=>{
        if(!o.isMesh||o.isInstancedMesh||!o.material.isMeshStandardMaterial)return;
        if(!['ground','platform'].includes(o.userData.navigation_surface)&&!['绿岛','草坪','庭前苔土'].includes(o.material.name))return;
        const source=o.material;
        if(!variants.has(source)){
            const m=source.clone();
            m.onBeforeCompile=shader=>{
                shader.uniforms.groundContact={value:map};
                shader.vertexShader='varying vec2 vGround;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`
                    #include <worldpos_vertex>
                    vGround=(modelMatrix*vec4(transformed,1.)).xz/${span.toFixed(1)}+.5;`);
                shader.fragmentShader='uniform sampler2D groundContact; varying vec2 vGround;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`
                    #include <aomap_fragment>
                    reflectedLight.indirectDiffuse*=texture2D(groundContact,vGround).r;`);
            };
            m.customProgramCacheKey=()=>'garden-contacts-37';
            variants.set(source,m);
        }
        o.material=variants.get(source);
    });
    stage.dataset.contactSources=String(count);
}
