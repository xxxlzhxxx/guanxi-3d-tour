import {Group} from 'three';
import {navigation,rooms} from './d1-space.js?v=47';

// Local X/Z in metres. Grouping leaves the chair model's own scale and pivot intact.
const sizes={armchair:[.85,.81],sofa:[1.22,2.72],table:[1.002,.815],lowTable:[.672,.547],
    endTable:[.448,.448],dinner:[1.38,1.38]};
for(let i=1;i<=6;i++)sizes['seat'+i]=[.52,.50];
const circles=new Set(['dinner','endTable','table','lowTable']);
const ids=Object.keys(sizes),rad=Math.PI/180,storage='guanxi.d1.layout.v1';
const snap=v=>Math.round(v*20)/20;
const shape=(id,p)=>{
    const c=Math.cos(p.a),s=Math.sin(p.a),w=p.w/2,d=p.d/2;
    return circles.has(id)?[Math.hypot(c*w,s*d),Math.hypot(c*d,s*w)]:
        [Math.abs(c*w)+Math.abs(s*d),Math.abs(c*d)+Math.abs(s*w)];
};
export function furnitureLayout(model,decor,data){
    const {items,moves,footprints}=decor,groups=new Map(),origin={};
    for(const id of ids){
        const item=items[id],[x,z,a]=item.placement||[item.pivot[0],item.pivot[2],0], [w,d]=sizes[id];
        origin[id]={x,z,a,w,d};
        const group=new Group();group.name='摆放 · '+item.name;
        const parts=model.children.filter(o=>o.userData.piece===id||items[o.userData.piece]?.base===id);
        group.add(...parts);model.add(group);groups.set(id,group);
    }
    let plan={},history=[];
    const pose=(id,next=plan)=>{
        const base=footprints.get(id)||origin[id],p=next[id];
        return p?{...base,x:p.x,z:p.z,a:base.a+p.turn*15*rad}:base;
    };
    function inRoom(id,p){
        const [w,d]=shape(id,p);
        if(items[id].room==='living')
            return p.x-w>=(p.z+d>8.7?3.59:3.13)&&p.x+w<=7.11&&p.z-d>=7.36&&p.z+d<=11.47;
        return p.x-w>=3.17&&p.x+w<=6.71&&p.z-d>=3.63&&p.z+d<=7.20;
    }
    // Check all furniture even in an empty preview, so restoring a hidden chair
    // cannot cover a camera position or sever access to either hall.
    function stage(next){
        moves.clear();
        for(const id of ids)if(next[id])moves.set(id,pose(id,next));
    }
    function valid(next){
        for(const [id,p] of Object.entries(next)){
            if(!ids.includes(id)||!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)||
               !Number.isInteger(p.turn)||Math.abs(p.turn)>23||!inRoom(id,pose(id,next)))return false;
        }
        stage(next);decor.update(true);
        try{
            for(const planters of [false,true]){
                const nav=navigation(data,{planters,sign:1}),start=nav.pose('foyer');
                for(const key of ['living','tv','dining','south','master','guest']){
                    const end=nav.pose(key);
                    if(!nav.route(start,end))return false;
                }
            }
            return true;
        }catch{return false;}
        finally{stage(plan);decor.update();}
    }
    function sync(){
        stage(plan);
        for(const [id,g] of groups){
            const {x,z,a}=pose(id),o=origin[id],t=a-o.a,c=Math.cos(t),s=Math.sin(t);
            g.rotation.y=t;
            g.position.set(x-c*o.x-s*o.z,0,z+s*o.x-c*o.z);
        }
        decor.update();
    }
    // Validate a replacement seat before discarding its previous geometry.
    decor.acceptSeats=(changes)=>{
        const old=new Map(footprints);
        for(const [id,p] of changes)p?footprints.set(id,p):footprints.delete(id);
        const ok=valid(plan);
        footprints.clear();for(const [id,p] of old)footprints.set(id,p);
        stage(plan);decor.update();return ok;
    };
    decor.seatsChanged=sync;
    function install(refresh,sign){
        const el=id=>document.getElementById('place-'+id);
        const panel=document.getElementById('placement'),chair=document.getElementById('chair-preview');
        const map=el('map'),ctx=map.getContext('2d'),select=el('item'),info=el('info');
        let drag=null,room='living',selected='armchair';
        const current=()=>ids.filter(id=>items[id].room===room&&decor.visible.has(id));
        const mid=()=>room==='living'?9.45:5.42;
        const X=x=>360+sign()*(x-5.10)*154,Z=z=>360+(z-mid())*154;
        function at(e){
            const b=map.getBoundingClientRect();
            return {x:5.10+sign()*((e.clientX-b.left)/b.width*720-360)/154,
                z:mid()+((e.clientY-b.top)/b.height*720-360)/154};
        }
        function note(t,error=false){info.textContent=t;info.dataset.error=String(error);}
        const hint='拖动家具，松手看效果。方向键微调 5 厘米。';
        function draw(){
            const c=ctx,live=current(),living=room==='living';
            c.clearRect(0,0,720,720);
            function rect(a,b,x,z,color){
                c.fillStyle=color;c.fillRect(X(a),Z(b),X(x)-X(a),Z(z)-Z(b));
            }
            function label(txt,x,z,color='#727563',px=24){
                c.fillStyle=color;c.font='500 '+px+'px "PingFang SC",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(txt,x,z);
            }
            const top=living?7.27:3.37,bottom=living?11.7:7.33;
            rect(3.08,top,7.13,bottom,'#faf7ee');
            for(let i=3.1;i<7.13;i+=.5)rect(i,top,i+.008,bottom,'#e8e4da');
            for(let z=top;z<bottom;z+=.5)rect(3.08,z,7.13,z+.008,'#e8e4da');
            if(living){
                rect(3.08,8.53,3.57,11.42,'#cec1ab');
                rect(3.08,11.48,7.13,11.7,'#c6d9d6');
                label('南  窗',360,Z(11.58));label('餐  厅  ↑',360,Z(7.34));
                c.save();c.translate(X(3.32),Z(10));c.rotate(-Math.PI/2);label('电视墙',0,0);c.restore();
            }else{
                rect(6.73,5.16,7.13,7.06,'#cec1ab');
                rect(3.04,4.85,3.17,7.26,'#cec1ab');
                c.save();c.translate(X(6.927),Z(6.11));c.rotate(-Math.PI/2);
                label('餐边柜',0,0,'#635746',20);c.restore();
                label('书  房',360,Z(3.37));label('客  厅  ↓',360,Z(7.33));
            }
            const order=[...live.filter(id=>id!==selected),...(live.includes(selected)?[selected]:[])];
            for(const id of order){
                const p=drag&&id===selected?drag.p:pose(id),w=p.w*154,d=p.d*154,sel=id===selected;
                const chair=id.startsWith('seat')||id==='armchair';
                c.save();c.translate(X(p.x),Z(p.z));c.rotate(-p.a*sign());
                c.beginPath();
                if(circles.has(id))c.ellipse(0,0,w/2,d/2,0,0,Math.PI*2);
                else c.roundRect(-w/2,-d/2,w,d,chair?24:32);
                c.fillStyle=sel?drag&&!inRoom(id,p)?'#984d36':'#28594f':chair?'#bcd1c6':'#e2d5bd';
                c.strokeStyle=sel?'#173f37':'#948e7b';c.lineWidth=sel?5:2;c.fill();c.stroke();
                if(chair||id==='sofa'){
                    c.fillStyle=sel?'#93b6a0':'#817f6e';
                    if(chair)c.fillRect(-w*.26,d*.33,w*.52,7);
                    else c.fillRect(sign()*w*.37-4,-d*.38,8,d*.76);
                }
                c.restore();
                label(id.startsWith('seat')?id.slice(4):({armchair:'单椅',sofa:'沙发',dinner:'餐桌',table:'茶几',lowTable:'矮几',endTable:'边几'})[id],
                    X(p.x),Z(p.z),sel?'#ffffff':'#33483f',id==='endTable'?21:25);
            }
            if(!live.length)label('请先恢复本间家具',360,360);
            for(const key of ['left','right','origin'])el(key).disabled=!selected;
            el('undo').disabled=!history.length;
            const p=selected&&pose(selected);
            el('angle').textContent=p?Math.round(p.w*100)+' × '+Math.round(p.d*100)+' cm  ·  '+((plan[selected]?.turn||0)*15*sign())+'°':'';
        }
        function redraw(){
            room=chair.dataset.room||'living';
            const live=current();
            if(!live.includes(selected))selected=live[0];
            select.replaceChildren(...live.map(id=>new Option(items[id].name,id)));
            if(selected)select.value=selected;
            drag=null;draw();
        }
        function commit(next,msg,undo=false){
            if(!valid(next)){note('位置超出房间或挡住了漫游通道，已保留原位。',true);draw();return;}
            if(undo)history.pop();
            else{history.push(plan);if(history.length>40)history.shift();}
            plan=next;sync();refresh();redraw();note(msg);
        }
        function change(x,z,turn=0){
            if(!selected)return;
            const t=((plan[selected]?.turn||0)+turn)%24;
            commit({...plan,[selected]:{x,z,turn:t}},'已更新。请在三维视图检查家具之间的间距。');
        }
        panel.addEventListener('redraw',redraw);
        panel.ontoggle=()=>{
            if(panel.open){chair.open=false;redraw();note(hint);panel.parentElement.scrollTop=0;}
            else drag=null;
        };
        chair.addEventListener('toggle',()=>{if(chair.open)panel.open=false;});
        select.onchange=()=>{selected=select.value;draw();note(hint);};
        map.onpointerdown=e=>{
            if(drag||e.button!==0)return;
            const q=at(e);
            const id=current().sort((a,b)=>Number(b===selected)-Number(a===selected)).find(id=>{
                const p=pose(id),dx=q.x-p.x,dz=q.z-p.z,c=Math.cos(p.a),s=Math.sin(p.a);
                return Math.abs(dx*c-dz*s)<=p.w/2+.03&&Math.abs(dx*s+dz*c)<=p.d/2+.03;
            });
            if(!id)return;
            selected=select.value=id;
            const p=pose(id);drag={id:e.pointerId,x:q.x-p.x,z:q.z-p.z,p:{...p}};
            map.focus({preventScroll:true});map.setPointerCapture(e.pointerId);draw();note(hint);
        };
        map.onpointermove=e=>{
            if(e.pointerId!==drag?.id)return;
            const q=at(e);drag.p.x=snap(q.x-drag.x);drag.p.z=snap(q.z-drag.z);draw();
        };
        map.onpointerup=e=>{
            if(e.pointerId!==drag?.id)return;
            const {p}=drag;drag=null;const prev=pose(selected);
            if(Math.hypot(p.x-prev.x,p.z-prev.z)>.036)change(p.x,p.z);else draw();
        };
        map.onlostpointercapture=map.onpointercancel=()=>{drag=null;draw();};
        map.onkeydown=e=>{
            const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
            if(!delta||!selected)return;
            e.preventDefault();e.stopPropagation();
            const p=pose(selected);change(p.x+sign()*delta[0]*.05,p.z+delta[1]*.05);
        };
        for(const [key,t] of [['left',1],['right',-1]])el(key).onclick=()=>{
            const p=pose(selected);change(p.x,p.z,t*sign());
        };
        el('origin').onclick=()=>{const next={...plan};delete next[selected];commit(next,'已恢复这件家具的位置。');};
        el('clear').onclick=()=>commit({},'客餐厅已恢复原始摆放，仍可撤销。');
        el('undo').onclick=()=>{if(history.length)commit(history.at(-1),'已撤销上次摆放。',true);};
        el('save').onclick=()=>{
            try{localStorage.setItem(storage,JSON.stringify(plan));note('已在此浏览器保存客餐厅布局。');}
            catch{note('浏览器无法保存布局。',true);}
        };
        el('load').onclick=()=>{
            try{
                const saved=JSON.parse(localStorage.getItem(storage));
                if(!saved||typeof saved!=='object'||Array.isArray(saved))return note('还没有保存的布局。',true);
                commit(saved,'已恢复保存的客餐厅布局。');
            }catch{note('无法读取保存的布局。',true);}
        };
    }
    return {install,pose};
}
