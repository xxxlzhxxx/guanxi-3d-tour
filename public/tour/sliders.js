// Coordinates are in the unmirrored apartment. Sliding meshes are authored
// closed, hinged leaves are authored open. The clearance map includes their
// parked positions and never grants passage through a fixed glass panel.
export function slidingDoors(defs,meshes){
    const doors=Object.entries(defs).map(([id,d])=>{
        const parts=meshes.filter(o=>Object.hasOwn(d.leaves,o.userData.slide));
        const cross=d.axis==='x'?'z':'x';
        const distance=p=>Math.hypot(p[cross]-d.fixed,Math.max(0,d.lo-p[d.axis],p[d.axis]-d.hi));
        const inSweep=p=>{
            if(!d.hinge)return false;
            const [x,z]=d.hinge,dx=p.x-x,dz=p.z-z;
            const along=d.axis==='x'?dx:dz,into=d.axis==='x'?-dz:-Math.sign(d.angle)*dx;
            return along>-.21&&into>-.22&&Math.hypot(dx,dz)<d.hi-d.lo+.21;
        };
        return {...d,id,distance,inSweep,parts,amount:0,override:null,enabled:true,mode:d.hinge?'open':'auto'};
    });
    const byId=new Map(doors.map(d=>[d.id,d]));
    let nearest;
    function place(d,t){
        d.amount=t;
        const ease=t*t*(3-2*t);
        for(const o of d.parts){
            if(!d.hinge){o.position[d.axis]=d.leaves[o.userData.slide]*ease;continue;}
            const [x,z]=d.hinge,a=d.angle*(1-ease),c=Math.cos(a),s=Math.sin(a);
            o.rotation.y=a;
            o.position.x=x-x*c-z*s;
            o.position.z=z+x*s-z*c;
        }
    }
    function setMode(id,mode){
        const d=byId.get(id);
        if(!d||!['open','closed','auto'].includes(mode))return;
        d.mode=mode;d.override=null;
    }
    function reset(p,planters){
        for(const d of doors){
            d.enabled=planters||!['south','north'].includes(d.id);
            d.override=null;d.open=false;
            place(d,0);
        }
        tick(p,1);
    }
    // Avoid prompts and proximity triggers through bedroom and shower walls.
    function sameSpace(id,p){
        const {x,z}=p;
        switch(id){
            case 'shower':return x>7.2&&z>5.5&&z<=7.2;
            case 'guestShower':return x>7.2&&z<5.5&&(z>=4.46||x>=8.49&&z>3.3);
            case 'masterbath':return x>7.2&&x<byId.get('shower').fixed&&z>5.5;
            case 'bath':return z>=3.3&&z<4.46;
            case 'child':return z<4.46&&x<8.49;
            case 'master':return z>=7.2&&x>3;
            case 'guest':return z>=7.35&&x<7.2;
            case 'kitchen':return x>1.8&&(z>=3.3||x<4.2);
            case 'study':return z>=3.3&&x<8.49||x>=4.2&&x<=7.1;
            case 'south':return x>=3&&x<=7.2;
            case 'north':return x>=4.2&&x<=7.1;
        }
        return true;
    }
    function tick(p,dt,walking=false){
        let changed=false,dist=1.72;
        nearest=undefined;
        for(const d of doors){
            if(!d.enabled)continue;
            const r=d.distance(p),near=sameSpace(d.id,p);
            if(r>2||!near||d.mode==='auto'&&(walking&&r<.98||r<.34))d.override=null;
            const auto=near&&r<(d.open?1.42:1.12);
            const desired=d.override??(d.mode==='auto'?auto:d.mode==='open');
            // Defer closing while someone is in the opening or the swing arc.
            d.open=desired||r<.30||d.amount>0&&(r<.31||d.inSweep(p));
            if(near&&r<dist&&r>=.30){nearest=d;dist=r;}
            const goal=Number(d.open);
            if(goal!==d.amount){
                place(d,d.amount+Math.sign(goal-d.amount)*Math.min(Math.abs(goal-d.amount),dt/.48));
                changed=true;
            }
        }
        return changed;
    }
    function toggle(){
        if(!nearest)return;
        nearest.override=!nearest.open;
    }
    function obstacle(p){
        return doors.find(d=>d.enabled&&d.amount<.999&&
            (d.distance(p)<.30||d.hinge&&d.amount>0&&d.inSweep(p)));
    }
    return {tick,reset,toggle,setMode,doors,blocked:p=>!!obstacle(p),
        locked:p=>doors.find(d=>d.enabled&&!d.open&&d.mode==='closed'&&d.distance(p)<.48),
        prompt:()=>nearest?(nearest.open?'关上':nearest.mode==='closed'?'临时打开':'打开')+nearest.name:'',
        opened:()=>doors.filter(d=>d.amount>=.999).map(d=>d.id).join(',')};
}
