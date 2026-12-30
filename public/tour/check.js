// Only loaded by the isolated Chrome benchmark (?check=47).
import {Vector3} from 'three';
export function setup({camera,controls,renderer,setView,fly,redraw}){
    if(new URLSearchParams(location.search).get('check')==='sky')return skyCheck({camera,renderer,setView,fly,redraw})
    if(new URLSearchParams(location.search).get('check')==='flight')return flightCheck({camera,renderer,setView,fly,redraw})
    const y=new Vector3(0,1,0);
    const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');
    let run;
    window.estateCheck={
        go(name){setView(name);redraw();},
        start(length=100){
            this.result=null;
            run={ticks:[],length,base:camera.position.clone(),target:controls.target.clone()};
            redraw();
        },
        gpu:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):null,
        size:[gl.drawingBufferWidth,gl.drawingBufferHeight]
    };
    // Compare identical subpixel camera shifts with the old close-up near
    // plane and the normal adaptive one. Never read back the live viewer.
    if(new URLSearchParams(location.search).get('check')==='stability'){
        const out=document.createElement('pre')
        out.style.cssText='position:fixed;bottom:56px;left:9px;background:#14291fee;color:#fff;padding:12px;font:14px monospace;z-index:40'
        document.body.append(out)
        out.textContent='远景检查 · 横移 1 毫米'
        setView('gateModel')
        const base=new Vector3(940,246,43),target=new Vector3(0,17,0)
        const w=Math.min(gl.drawingBufferWidth,1900),h=Math.min(gl.drawingBufferHeight,450)
        const x=(gl.drawingBufferWidth-w)>>1,y=(gl.drawingBufferHeight-h)>>1
        let frame=0,ref=null
        const move=shift=>{
            camera.position.copy(base);camera.position.z+=shift
            controls.target.copy(target);controls.target.z+=shift
            camera.lookAt(controls.target)
        }
        move(0);redraw()
        return {
            before(){
                if(frame>8)return
                move(frame===4||frame===8?.001:0)
                if(frame<5){camera.near=.084;camera.updateProjectionMatrix()}
            },
            after(){
                if(frame>8)return
                if([3,4,7,8].includes(frame)){
                    const pixels=new Uint8Array(w*h*4)
                    gl.readPixels(x,y,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
                    if(!ref)ref=pixels
                    else{
                        let count=0
                        for(let i=0;i<pixels.length;i+=4){
                            const diff=Math.abs(pixels[i]-ref[i])+Math.abs(pixels[i+1]-ref[i+1])+Math.abs(pixels[i+2]-ref[i+2])
                            if(diff>72)count++
                        }
                        out.textContent+='\n近裁面 '+camera.near.toFixed(3)+' m · RGB 平均变化超过 24 的像素 '+count+' / '+(w*h)
                        ref=null
                    }
                }
                if(++frame<=8)redraw()
                else out.textContent+='\n检查完成'
            }
        }
    }
    // Fixed routes used to compare the district at the native viewport.
    if(new URLSearchParams(location.search).get('check')==='district'){
        const out=document.createElement('pre')
        out.style.cssText='position:fixed;bottom:56px;left:9px;background:#14291fee;color:#fff;padding:12px;font:14px monospace;z-index:40'
        document.body.append(out)
        const test=window.estateCheck
        out.textContent='静止画幅 · 测量中 · '+test.size.join(' × ')
        const views=['district','longyueLook','moonLook','overview']
        function measure(){
            const view=views.shift()
            if(!view){out.textContent+='\n测量完成';return}
            test.go(view)
            test.start(72)
            function poll(){
                const r=test.result
                if(!r)return requestAnimationFrame(poll)
                out.textContent+='\n'+view+' '+r.fps.toFixed(1)+' fps · p95 '+r.ms.slice().sort((a,b)=>a-b)[68].toFixed(1)+' ms · '+r.calls+' calls · '+r.triangles+' tri · '+r.pixels
                measure()
            }
            requestAnimationFrame(poll)
        }
        requestAnimationFrame(measure)
    }
    return {
        before(){
            if(!run)return;
            const delta=.11*Math.sin(2*Math.PI*(run.ticks.length-30)/run.length);
            camera.position.copy(run.base).sub(run.target).applyAxisAngle(y,delta).add(run.target);
            camera.lookAt(run.target);
        },
        after(now){
            if(!run)return;
            run.ticks.push(now);
            if(run.ticks.length===run.length+31){
                const t=run.ticks.slice(30);
                window.estateCheck.result={fps:1000*run.length/(t.at(-1)-t[0]),ms:t.slice(1).map((v,i)=>v-t[i]),pixels:gl.drawingBufferWidth+' × '+gl.drawingBufferHeight,...renderer.info.render};
                controls.target.copy(run.target);
                camera.position.copy(run.base);camera.lookAt(run.target);
                run=null;
            }
            redraw();
        }
    };
}

// Close-range regression. Run with ?check=flight; only the two stationary
// comparison frames are read back. Do not time shader warm-up or readbacks.
function flightCheck({camera,renderer,setView,fly,redraw}){
    const panel=document.createElement('pre')
    panel.style.cssText='position:fixed;bottom:58px;left:14px;background:#16291ff0;color:white;padding:12px;font:13px monospace;z-index:40'
    document.body.append(panel)
    const gl=renderer.getContext()
    const routes=[
        ['北墙',[-16,18,-17],[-32.25,18,-.86],6,2.6,0],
        ['斜向',[-77,19,-145],[-81.5,19,-127],6,2.6,0],
        ['水庭',[114,10,9],[91,-1,17],-7,2.6,5],
        ['转向',[99,18,4],[67,14,24],-5,5,-24]
    ]
    let index=0,k=-26,times=[],ref,stats={},costs={},saved
    const w=Math.min(460,gl.drawingBufferWidth),h=Math.min(760,gl.drawingBufferHeight)
    const read=()=>{
        const p=new Uint8Array(4*w*h)
        gl.readPixels((gl.drawingBufferWidth-w)>>1,(gl.drawingBufferHeight-h)>>1,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p)
        return p
    }
    setView('walk')
    fly()
    panel.textContent='贴楼飞行 '+gl.drawingBufferWidth+' × '+gl.drawingBufferHeight
    redraw()
    return {
        pose(){
            if(index>=routes.length)return
            const [,a,b,x,z,spin]=routes[index],v=k<0?0:Math.sin(k*Math.PI/42)
            const dx=x*v+(k===-10?.0004:0)
            camera.position.set(a[0]+dx,a[1],a[2]+z*v)
            camera.lookAt(b[0]+dx,b[1],b[2]+z*v+spin*v)
            if(k===-13){
                saved=renderer.renderBufferDirect
                renderer.renderBufferDirect=function(c,s,g,m,o,...args){
                    if(c===camera){
                        const name=o.name||'',key=/^B\d|远景 · /.test(name)?'楼':/园林|花境|林下|地被/.test(name)?'园':/周边|街区|林带|西三旗/.test(name)?'街':'其他'
                        const t=stats[key]??=[0,0]
                        const tris=((g.index?.count||g.attributes.position.count)/3)*(o.isInstancedMesh?o.count:1)
                        t[0]++;t[1]+=tris
                        costs[name]=(costs[name]||0)+tris
                    }
                    return saved.call(this,c,s,g,m,o,...args)
                }
            }
        },
        after(now){
            if(index>=routes.length)return
            if(k===-13)renderer.renderBufferDirect=saved
            if(index<2&&k===-11)ref=read()
            if(index<2&&k===-10){
                const p=read()
                let n=0
                for(let i=0;i<p.length;i+=4)if(Math.abs(p[i]-ref[i])+Math.abs(p[i+1]-ref[i+1])+Math.abs(p[i+2]-ref[i+2])>16)n++
                const columns=new Uint16Array(w)
                let large=0
                for(let i=0;i<p.length;i+=4){
                   const diff=Math.abs(p[i]-ref[i])+Math.abs(p[i+1]-ref[i+1])+Math.abs(p[i+2]-ref[i+2])
                   if(diff>16)columns[(i/4)%w]++
                   if(diff>64)large++
                }
                panel.textContent+='\n'+routes[index][0]+' · 0.4 mm 亮度跳变 '+n+'/'+(w*h)+' 大幅 '+large+' 峰值列 '+Math.max(...columns)
            }
            if(k>=0)times.push(now)
            if(k++===84){
                const ms=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
                const fps=84000/(now-times[0])
                panel.textContent+='\n'+routes[index][0]+' '+fps.toFixed(1)+' fps · p95 '+ms[79].toFixed(1)+' ms · '+Object.entries(stats).map(([key,[calls,n]])=>key+calls+'/'+Math.round(n/1000)+'k').join(' ')
                panel.textContent+='\n'+Object.entries(costs).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([name,n])=>name.slice(0,15)+Math.round(n/1000)+'k').join(' ')
                index++;times=[];stats={};costs={};k=-26
            }
            if(index<routes.length)redraw()
            else panel.textContent+='\n飞行完成'
        }
    }
}

// Sweep the actual sky material across the atan branch at several angles.
// A broken mip selection forms two-pixel dashes only on the affected quads.
// Compare with adjacent sky in the same row, away from the sun and skyline.
function skyCheck({camera,renderer,setView,fly,redraw}){
    setView('walk');fly()
    const gl=renderer.getContext(),out=document.createElement('pre')
    out.style.cssText='position:fixed;bottom:48px;left:16px;padding:12px;background:#10291eed;color:white;font:14px monospace;z-index:50'
    document.body.append(out)
    const angles=[-.17,.12,-.075,.19]
    let frame=0,yaw=0
    out.textContent='天空接缝检查'
    return {
        pose(){
            const sun=document.querySelector('#stage').dataset.sunVector
            const [x,,z]=sun?sun.split(',').map(Number):[-177,365,182]
            yaw=Math.atan2(x,z)
            camera.position.set(-16,142,-17)
            camera.rotation.set(.59,yaw+angles[Math.min(frame,angles.length-1)],0,'YXZ')
        },
        after(){
            if(frame>=angles.length)return
            const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
            const e=camera.matrixWorld.elements,normal=i=>-Math.cos(yaw)*e[i]+Math.sin(yaw)*e[i+2]
            const f=h*.5/Math.tan(camera.fov*Math.PI/360)
            const column=y=>Math.floor(w*.5+(f*normal(8)-(y+.5-h*.5)*normal(4))/normal(0))
            const left=Math.max(0,Math.min(column(0),column(h))-14)
            const width=Math.min(w,Math.max(column(0),column(h))+15)-left
            const data=new Uint8Array(4*width*h)
            gl.readPixels(left,0,width,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
            let count=0,peak=0
            for(let y=0;y<h;y++){
                const x=column(y)-left
                if(x<10||x>=width-10)continue
                for(let i=-3;i<=3;i++){
                    const k=4*(y*width+x+i)
                    const diff=Math.abs(data[k]-(data[k-24]+data[k+24])*.5)
                    if(diff>=15)count++
                    peak=Math.max(peak,diff)
                }
            }
            out.textContent+='\n角度 '+angles[frame]+' · 异常像素 '+count+' · 最大红通道偏差 '+peak
            if(++frame<angles.length)redraw()
            else out.textContent+='\n天空检查完成'
        }
    }
}
