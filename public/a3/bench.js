// Opt-in deterministic tour. Count the mirror and all other passes, not just the last draw.
export function measure(renderer,enter,garden){
    const panel=document.createElement('section')
    panel.id='bench'
    panel.innerHTML=`<div class="bar"><b>漫游性能测试</b><a href="./?garden=full">返回漫游</a></div>
        <small>18 号楼 · 4 单元 · 501 室</small>
        <table><thead><tr><th>位置</th><th>园景</th><th>平均帧率</th><th>帧间隔 P95</th></tr></thead><tbody></tbody></table>
        <p role="status"></p><small id="timing"></small>
        <details hidden><summary>绘制详情</summary><pre></pre></details>`
    document.body.append(panel)
    const status=panel.querySelector('p'),body=panel.querySelector('tbody')
    const rows=['每帧平均批次 / 三角形数 / 分辨率 / 采样帧数']
    const stages=[['客厅','简化'],['儿童房','简化'],['客厅','全区'],['儿童房','全区'],['北花池','全区'],['厨房','全区'],['书房','全区'],['餐厅','全区']]
    let i=-1,started=0,last=0,waiting=false,done=false,values=[],calls=0,tris=0
    renderer.info.autoReset=false
    async function change(){
        waiting=true
        i++
        if(i===stages.length){
            done=true;enter('客厅')
            status.textContent='测试完毕'
            panel.querySelector('details').hidden=false
            panel.querySelector('pre').textContent=rows.join('\n')
            renderer.info.autoReset=true
            return
        }
        status.textContent=stages[i].join(' · ')+'　测试中 '+(i+1)+' / '+stages.length
        if(i===2){
            const began=performance.now()
            if(!await garden()){
                done=true
                renderer.info.autoReset=true
                status.textContent='全区园景加载失败，测试中止'
                return
            }
            panel.querySelector('#timing').textContent='全区模型就绪用时 '+Math.round(performance.now()-began)+' ms'
        }
        enter(stages[i][0]);started=last=0;calls=tris=0;values=[];waiting=false
    }
    document.addEventListener('visibilitychange',()=>{
        if(!done){started=last=0;calls=tris=0;values=[]}
    })
    return (time,apply)=>{
        if(done||waiting)return
        if(document.hidden){started=0;return}
        if(i<0){change();return}
        if(!started)started=time
        const ms=time-started,phase=2*Math.PI*Math.max(0,ms-630)/2250
        if(ms>=630){
            if(last>0){
                values.push(time-last)
                calls+=renderer.info.render.calls;tris+=renderer.info.render.triangles
            }
            last=time
            const n=values.length
            if(ms>2880&&n>=5){
                const avg=values.reduce((a,b)=>a+b)/n
                const p95=values.sort((a,b)=>a-b)[Math.ceil(n*.95)-1]
                const size=renderer.domElement
                const tr=body.insertRow()
                for(const text of [...stages[i],(1000/avg).toFixed(1)+' fps',p95.toFixed(1)+' ms'])tr.insertCell().textContent=text
                rows.push(stages[i].join(' · ')+'   '+Math.round(calls/n)+' / '+Math.round(tris/n)+' / '+size.width+'×'+size.height+' / '+n)
                change();return
            }
        }
        renderer.info.reset()
        apply(stages[i][0],phase)
    }
}
