// Local, centimetre-valued obstacle layers. The first plane is the fixed shell.
// Each following crop belongs to a single piece and includes its clearance margin.
export function arrangement(data,layers){
    const {width,height,items}=data;
    const ids=Object.keys(items),size=width*height,base=layers.subarray(0,size);
    const suppressed=new Set(),visible=new Set(ids);
    const proximity=new Uint8Array(size);
    const footprints=new Map(),moves=new Map();
    // The optional replacement seats use their measured oriented footprint.
    // Rebuild this layer on each visibility change, just like the baked crops.
    function stamp({x,z,a,w,d}){
        const c=Math.cos(a),s=Math.sin(a),r=data.resolution;
        const margin=Math.hypot(w,d)/2+1;
        for(let j=Math.max(0,Math.floor((z-data.zMin-margin)*r));j<Math.min(height,(z-data.zMin+margin)*r);j++){
            for(let i=Math.max(0,Math.floor((x-margin)*r));i<Math.min(width,(x+margin)*r);i++){
                const dx=(i+.5)/r-x,dz=(j+.5)/r+data.zMin-z;
                const u=Math.max(0,Math.abs(dx*c-dz*s)-w/2);
                const v=Math.max(0,Math.abs(dx*s+dz*c)-d/2);
                const cm=Math.max(0,Math.floor(Math.hypot(u,v)*100-2)),k=j*width+i;
                data.field[k]=Math.min(data.field[k],cm);
                proximity[k]=Math.min(proximity[k],cm);
            }
        }
    }
    function update(all=false){
        data.field.set(base);
        proximity.fill(100);
        visible.clear();
        for(const id of ids){
            const {area,pivot,base:parent}=items[id];
            if(!all&&(suppressed.has(id)||parent&&suppressed.has(parent)))continue;
            visible.add(id);
            // The tabletop carries its contents. No residual obstacle at the old position.
            if(parent&&moves.has(parent))continue;
            if(moves.has(id)){stamp(moves.get(id));continue;}
            if(footprints.has(id)){stamp(footprints.get(id));continue;}
            if(!area)continue;
            const [offset,left,top,w,h]=area;
            for(let i=0,j=offset;i<h;i++){
                for(let k=left+(i+top)*width,end=k+w;k<end;k++,j++){
                    const d=layers[j];
                    if(d<data.field[k])data.field[k]=d;
                    if(pivot[1]<.35&&d<proximity[k])proximity[k]=d;
                }
            }
        }
    }
    function set(ids,show){
        for(const id of ids){
            if(show){
                suppressed.delete(id);
                if(items[id].base)suppressed.delete(items[id].base);
            }else suppressed.add(id);
        }
        update();
    }
    update();
    return {set,items,visible,proximity,footprints,moves,update};
}

export function installDressing(state,rooms,apply){
    const panel=document.querySelector('#decor'),toggle=document.querySelector('#decor-toggle');
    const select=panel.querySelector('select'),list=panel.querySelector('ul');
    const {items,visible}=state,ids=Object.keys(items);
    const sections=['living','dining','study','master','guest','child','kitchen','bath','masterbath'];
    for(const room of sections)select.add(new Option(rooms[room][0],room));
    function hide(){
        panel.hidden=true;toggle.setAttribute('aria-expanded','false');
    }
    const selected=()=>ids.filter(id=>items[id].room===select.value);
    function render(){
        const group=selected();
        const preview=document.querySelector('#chair-preview');
        preview.hidden=!['living','dining'].includes(select.value);
        const plan=panel.querySelector('#placement');
        plan.hidden=preview.hidden;
        if(!preview.hidden&&preview.dataset.room!==select.value){
            preview.dataset.room=select.value;
            plan.open=false;
            preview.dispatchEvent(new Event('roomchange'));
        }
        if(plan.open)plan.dispatchEvent(new Event('redraw'));
        list.replaceChildren();
        for(const id of group){
            const li=document.createElement('li'),label=document.createElement('label'),cb=document.createElement('input');
            cb.type='checkbox';cb.value=id;cb.checked=visible.has(id);
            label.append(cb,items[id].name);li.append(label);list.append(li);
        }
        const count=group.filter(id=>visible.has(id)).length;
        panel.querySelector('output').textContent=count+' / '+group.length+' 件';
        const button=panel.querySelector('#decor-room');
        button.textContent=count?'清空本间':'恢复本间';
        button.onclick=()=>change(group,!count);
        toggle.textContent=visible.size===ids.length?'软装':visible.size?'软装 · 自选':'软装 · 空房';
        toggle.dataset.count=String(visible.size);
    }
    function change(keys,show){
        state.set(keys,show);apply();render();
    }
    list.onchange=e=>change([e.target.value],e.target.checked);
    panel.querySelector('#decor-off').onclick=()=>change(ids,false);
    panel.querySelector('#decor-on').onclick=()=>change(ids,true);
    panel.querySelector('#decor-close').onclick=()=>{hide();toggle.focus();};
    select.onchange=render;
    toggle.onclick=()=>{
        if(!panel.hidden){hide();return;}
        const room=document.querySelector('#stage').dataset.room;
        select.value=({bathWet:'bath',tv:'living',south:'living',north:'study',foyer:'dining'})[room]||room;
        render();
        panel.hidden=false;toggle.setAttribute('aria-expanded','true');
    };
    document.addEventListener('pointerdown',e=>{
        if(!panel.hidden&&!panel.contains(e.target)&&!toggle.contains(e.target))hide();
    });
    render();
    hide.refresh=()=>{apply();render();};
    return hide;
}
