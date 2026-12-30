import * as T from 'three';

// A single planar pass serves the mirror, screen, glazing or polished floor.
// Layer 6 limits that pass to the apartment and its lights.
export function interiorReflection(scene,renderer,model){
    const rt=new T.WebGLRenderTarget(768,512,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType});
    const virtual=new T.PerspectiveCamera(),plane=new T.Plane(),v=new T.Vector3();
    const clip=new T.Vector4(),q=new T.Vector4();
    const vp={value:new T.Matrix4()},image={value:null},kind={value:0},paneStrength={value:0};
    model.traverse(o=>o.layers.enable(6));
    scene.traverse(o=>{if(o.isLight)o.layers.enable(6);});
    virtual.layers.set(6);
    function draw(camera,sign,p,walk){
        kind.value=0;
        if(!walk)return;
        const forward=Math.cos(p.yaw)
        const south=forward<-.58&&p.z>7.4&&p.z<12.8
        const north=forward>.58&&p.z>.1&&p.z<3.28
        const glazing=south||north
        paneStrength.value=glazing?T.MathUtils.smoothstep(Math.abs(forward),.58,.88)*(p.night?.35:.078):0
        const main=!glazing&&p.x>3.81&&p.z>9.20&&p.z<12.85&&Math.sin(p.yaw)*sign>-.35;
        const guest=!glazing&&p.x>3.79&&p.x<4.97&&p.z>3.05&&p.z<5.6&&forward<-.42;
        if(!glazing&&!main&&!guest&&(p.z<3.24||p.z>12.90||p.x>3.82))return;
        const screen=!glazing&&p.z>8.7&&p.z<12.83&&p.x<3.5&&Math.sin(p.yaw)*sign<-.47;
        const axis=glazing||guest?'z':(main||screen)?'x':'y',normal=guest?-1:glazing?(south?-1:1):main?sign:screen?-sign:1;
        const h=south?12.90:screen?sign*3.543:main?sign*3.957:guest?5.7385:0;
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
        kind.value=south?5:north?6:screen?4:main?2:guest?3:1;
    }
    function install(s,mirror,screen=false){
        Object.assign(s.uniforms,{roomVP:vp,roomImage:image,planeId:kind});
        s.vertexShader='uniform mat4 roomVP; varying vec4 reflectP;\n'+s.vertexShader.replace('#include <project_vertex>',
            '#include <project_vertex>\n reflectP=roomVP*modelMatrix*vec4(transformed,1.);');
        s.fragmentShader='uniform sampler2D roomImage; uniform float planeId; varying vec4 reflectP;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
            if(${screen?'planeId==4.':mirror?'planeId==2. || planeId==3.':'planeId==1.'}){
                vec2 uv=.5+.5*reflectP.xy/max(.001,reflectP.w);
                vec3 sampleLight=texture2D(roomImage,uv).rgb;
                ${screen?'outgoingLight=mix(outgoingLight,sampleLight,.15);':mirror?'outgoingLight=mix(outgoingLight,sampleLight*vec3(.87,.914,.89),.88);':`
                for(int i=-2;i<=2;i++){
                    sampleLight+=texture2D(roomImage,uv+vec2(float(i)*.0018,float(i)*.005)).rgb;
                }
                float gloss=.075+.19*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
                outgoingLight=mix(outgoingLight,sampleLight/6.,gloss);`}
            }
            #include <opaque_fragment>`);
    }
    function windowGlass(s){
        Object.assign(s.uniforms,{roomVP:vp,roomImage:image,planeId:kind,paneStrength})
        s.vertexShader='uniform mat4 roomVP; varying vec4 reflectionCoord; varying float paneZ;\n'+s.vertexShader.replace('#include <project_vertex>',
            '#include <project_vertex>\n vec4 p=modelMatrix*vec4(transformed,1.); reflectionCoord=roomVP*p; paneZ=p.z;')
        s.fragmentShader='uniform sampler2D roomImage; uniform float planeId,paneStrength; varying vec4 reflectionCoord; varying float paneZ;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
            if((planeId==5.&&abs(paneZ-12.90)<.06)||(planeId==6.&&abs(paneZ)<.06)){
                vec2 uv=.5+.5*reflectionCoord.xy/max(.001,reflectionCoord.w);
                vec3 reflected=texture2D(roomImage,uv).rgb;
                float grazing=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
                float weight=paneStrength*(1.+grazing);
                diffuseColor.a+=weight;
                outgoingLight=mix(outgoingLight,reflected*vec3(.88,.97,1.),weight/diffuseColor.a);
            }
            #include <opaque_fragment>`)
    }
    return {draw,install,windowGlass};
}
