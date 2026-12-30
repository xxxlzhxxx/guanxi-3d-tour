// The order here is shared with the room-light shader. The entry and corridor
// use the dining circuit. Switches do not alter the astronomical sun or sky.
const lights=['living','dining','master','guest','child','study','kitchen','bath','masterbath'];
export const roomLightShader=`
    uniform float circuits[9];
    float electricAt(vec3 p){
        if(p.z<0.||p.z>11.8)return 0.;
        if(p.z<3.3)return p.x<4.2?circuits[6]:p.x<7.1?circuits[5]:circuits[4];
        if(p.x>=7.2){
            if(p.z>=7.2)return circuits[2];
            if(p.z>=5.5)return circuits[8];
            if(p.z>=4.46||p.x>=8.49)return circuits[7];
        }
        if(p.x<3.&&p.z>=7.35)return circuits[3];
        return mix(circuits[1],circuits[0],smoothstep(6.55,7.85,p.z));
    }
`;
const key='guanxi.d1.switches.v1';
export function installControls(home,refresh,inspect){
    const {sliders,rooms,circuits,tv}=home;
    const $=id=>document.getElementById(id);
    const panel=$('home-controls'),toggle=$('controls-toggle'),notice=$('control-note');
    const doorTab=$('doors-tab'),lightTab=$('lights-tab'),list=$('switch-list');
    const presets=$('presets');
    const modeNames={auto:'自动',open:'常开',closed:'常关'};
    const storageTab=$('cabinets-tab');
    let storage=false,lighting=false,available=true;
    try{
        const stored=JSON.parse(localStorage.getItem(key)||'{}');
        tv.on=stored?.tv!==false;
        for(const {id} of sliders.doors)sliders.setMode(id,stored?.doors?.[id]);
        lights.forEach((id,i)=>{circuits[i]=Number(stored?.lights?.[id]!==false);});
    }catch{available=false;}
    function save(){
        const doors=Object.fromEntries(sliders.doors.map(d=>[d.id,d.mode]));
        const states=Object.fromEntries(lights.map((id,i)=>[id,!!circuits[i]]));
        try{localStorage.setItem(key,JSON.stringify({doors,lights:states,tv:tv.on}));available=true;}
        catch{available=false;}
        refresh();
        render();
    }
    function button(title,fn,active){
        const b=document.createElement('button');
        b.type='button';b.textContent=title;b.onclick=fn;
        if(active!==undefined)b.setAttribute('aria-pressed',String(active));
        return b;
    }
    function render(){
        doorTab.setAttribute('aria-pressed',String(!lighting&&!storage));
        lightTab.setAttribute('aria-pressed',String(lighting));
        presets.hidden=false;presets.replaceChildren();list.replaceChildren();
        storageTab.setAttribute('aria-pressed',String(storage));
        list.classList.toggle('cabinets',storage);
        list.classList.toggle('lighting',lighting);
        if(storage){
            notice.textContent='点柜名查看内部，再点一次合上。拖动可环顾，开始步行时自动收起。';
            for(const [id,name] of [['entry','玄关鞋柜与抽屉'],['coat','餐厅衣帽柜'],['wash','洗烘家政柜'],['tea','餐边玻璃吊柜']]){
                const active=home.cabinet===id;
                const b=button(name,()=>{
                    if(!inspect(id)){notice.textContent='柜前空间不足，请先挪开家具。';return;}
                    render();
                    if(matchMedia('(max-width:1100px),(max-height:580px)').matches)hide();
                },active);
                b.dataset.cabinet=id;
                const state=document.createElement('span');state.textContent=active?'合上':'展开';b.append(state);
                list.append(b);
            }
            presets.hidden=!home.inspecting;
            if(home.inspecting)presets.append(button('返回步行',()=>{inspect('');render();hide();}));
            return;
        }
        if(lighting){
            for(const [k,v] of [['全屋开灯',1],['全屋关灯',0]]){
                presets.append(button(k,()=>{circuits.fill(v);save();}));
            }
            lights.forEach((id,i)=>{
                const on=!!circuits[i];
                const label=id==='dining'?'餐厅与玄关':rooms[id][0];
                const b=button(label,()=>{circuits[i]=Number(!on);save();},on);
                b.dataset.light=id;
                const indicator=document.createElement('span');
                indicator.textContent=on?'开':'关';b.append(indicator);list.append(b);
            });
            const visible=home.decor.visible.has('tv');
            const power=button('90 英寸电视',()=>{tv.on=!tv.on;save();},visible&&tv.on);
            power.id='tv-power';power.disabled=!visible;
            const state=document.createElement('span');
            state.textContent=visible?(tv.on?'开':'关'):'已隐藏';
            power.append(state);list.append(power);
        }else{
            for(const [k,name] of Object.entries(modeNames)){
                presets.append(button('全部'+name,()=>{
                    for(const d of sliders.doors)if(d.enabled)sliders.setMode(d.id,k);
                    save();
                }));
            }
            for(const id of ['south','north','kitchen','study','master','guest','child','bath','masterbath','shower','guestShower']){
                const d=sliders.doors.find(v=>v.id===id);
                if(!d?.enabled)continue;
                const row=document.createElement('label'),sel=document.createElement('select');
                sel.dataset.door=id;sel.setAttribute('aria-label',d.name);
                for(const [k,name] of Object.entries(modeNames))sel.add(new Option(name,k));
                sel.value=d.mode;
                sel.onchange=()=>{sliders.setMode(id,sel.value);save();};
                row.append(d.name,sel);list.append(row);
            }
        }
        notice.textContent=(lighting?(home.decor.visible.has('tv')?'关灯保留自然光，电视独立开关。':'可在「软装」的客厅一栏恢复电视。'):'常关时靠近可临时打开，离开后复位。站在门口时暂缓关门。')+
            (available?'设置保存在本机。':'本次设置仅在当前页面生效。');
    }
    function hide(){panel.hidden=true;toggle.setAttribute('aria-expanded','false');}
    function show(){
        render();panel.hidden=false;toggle.setAttribute('aria-expanded','true');
    }
    toggle.onclick=()=>panel.hidden?show():hide();
    storageTab.onclick=()=>{storage=true;lighting=false;render();};
    doorTab.onclick=()=>{storage=false;lighting=false;render();};
    lightTab.onclick=()=>{storage=false;lighting=true;render();};
    $('controls-close').onclick=()=>{hide();toggle.focus();};
    document.addEventListener('pointerdown',e=>{
        if(!panel.hidden&&!panel.contains(e.target)&&!toggle.contains(e.target))hide();
    });
    return {hide,render,storage:storageTab.onclick};
}
