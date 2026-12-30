import * as T from 'three';

// A single planar pass serves the mirror, screen or polished hall floor.
// Layer 6 limits that pass to the apartment and its lights.
export function interiorReflection(scene,renderer,model){
    const rt=new T.WebGLRenderTarget(512,384,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType});
    const virtual=new T.PerspectiveCamera(),plane=new T.Plane(),v=new T.Vector3();
    const clip=new T.Vector4(),q=new T.Vector4();
    const vp={value:new T.Matrix4()},image={value:null},kind={value:0};
    for(const o of model.children)o.layers.enable(6);
    scene.traverse(o=>{if(o.isLight)o.layers.enable(6);});
    virtual.layers.set(6);
    function draw(camera,layout,p,showTV){
        kind.value=0;
        const {origin,sign}=layout;
        const main=p.x>7.21&&p.z>5.55&&p.z<7.32;
        const guest=p.x>8.4&&p.z>3.28&&p.z<5.48;
        if(!main&&!guest&&(p.z<3.22||p.z>11.82||p.x>7.21||p.x<1.8))return;
        const screen=showTV&&p.x>3.35&&p.x<7.2&&p.z>7.2&&Math.sin(p.yaw)*sign>.36;
        const axis=screen?'x':main?'z':guest?'x':'y',normal=screen?sign:guest?-sign:1;
        const h=screen?origin.x+sign*3.1985:main?origin.z+5.751:guest?origin.x+sign*10.2625:origin.y;
        if((camera.position[axis]-h)*normal<.055)return;
        camera.updateMatrixWorld();
        virtual.position.copy(camera.position);virtual.position[axis]=2*h-camera.position[axis];
        camera.getWorldDirection(v);v[axis]*=-1;
        virtual.up.setFromMatrixColumn(camera.matrixWorld,1);virtual.up[axis]*=-1;
        virtual.lookAt(v.add(virtual.position));virtual.updateMatrixWorld();
        Object.assign(virtual,{fov:camera.fov,aspect:camera.aspect,near:.04,far:35});
        virtual.updateProjectionMatrix();
        const projection=virtual.projectionMatrix,e=projection.elements;
        plane.normal.set(0,0,0);plane.normal[axis]=normal;
        plane.constant=-h*normal-.009;
        plane.applyMatrix4(virtual.matrixWorldInverse);
        clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
        q.set(Math.sign(clip.x)/e[0],Math.sign(clip.y)/e[5],-1,(1+e[10])/e[14]);
        const scale=clip.dot(q);
        if(scale<.001)return;
        clip.multiplyScalar(2/scale);
        e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;
        virtual.projectionMatrixInverse.copy(projection).invert();
        vp.value.multiplyMatrices(projection,virtual.matrixWorldInverse);
        const target=renderer.getRenderTarget(),shadows=renderer.shadowMap;
        const was=shadows.autoUpdate,dirty=shadows.needsUpdate;
        try{
            image.value=null;
            shadows.autoUpdate=shadows.needsUpdate=false;
            renderer.setRenderTarget(rt);renderer.render(scene,virtual);
        }finally{
            renderer.setRenderTarget(target);
            shadows.autoUpdate=was;shadows.needsUpdate=dirty;
        }
        image.value=rt.texture;
        kind.value=screen?4:main?2:guest?3:1;
    }
    function install(s,mirror,screen=false){
        Object.assign(s.uniforms,{roomVP:vp,roomImage:image,planeId:kind});
        s.vertexShader='uniform mat4 roomVP; varying vec4 reflectP;\n'+s.vertexShader.replace('#include <project_vertex>',
            '#include <project_vertex>\n reflectP=roomVP*modelMatrix*vec4(transformed,1.);');
        s.fragmentShader='uniform sampler2D roomImage; uniform float planeId; varying vec4 reflectP;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
            if(${screen?'planeId==4.':mirror?'(planeId==2. && abs(insideP.z-5.7505)<.002)||(planeId==3. && abs(insideP.x-10.2625)<.002)':'planeId==1. && abs(insideP.y)<.004'}){
                vec2 uv=.5+.5*reflectP.xy/max(.001,reflectP.w);
                vec3 sampleLight=texture2D(roomImage,uv).rgb;
                ${screen?'outgoingLight=mix(outgoingLight,sampleLight*(1.-.85*screenNight),.15-.135*tvPower);':mirror?'outgoingLight=mix(outgoingLight,sampleLight*vec3(.87,.914,.89),.88);':`
                for(int i=-2;i<=2;i++){
                    sampleLight+=texture2D(roomImage,uv+vec2(float(i)*.0018,float(i)*.005)).rgb;
                }
                float gloss=.075+.19*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
                outgoingLight=mix(outgoingLight,sampleLight/6.,gloss);`}
            }
            #include <opaque_fragment>`);
    }
    return {draw,install};
}
