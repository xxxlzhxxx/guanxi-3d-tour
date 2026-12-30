// D1, metres. X towards the primary suite, Z south, Y up in the site.
export const rooms={
    living:['客厅',5.15,7.344,5.10,10.58,-.178],
    tv:['客厅 · 电视墙',5.52,8.82,3.18,10.045,-.155],
    south:['南窗 · 阳台',3.744,12.15,7.85,12.17,-.30],
    dining:['餐厅',5.16,8.15,5.32,4.51,-.184],
    foyer:['玄关',3.452,3.961,5.31,6.501,-.136],
    study:['书房',6.209,3.113,5.244,.83,-.181],
    north:['北窗 · 花池',5.98,-.49,5.98,-5,-.54],
    master:['主卧',8.548,8.117,8.799,10.175,-.218],
    guest:['次卧',2.49,7.92,1.27,9.64,-.188],
    child:['儿童房',7.693,2.84,8.94,1.34,-.21],
    kitchen:['厨房',3.158,2.929,2.96,.49,-.25],
    bath:['公卫',8.782,3.893,9.68,4.666,-.53],
    bathWet:['公卫 · 淋浴',9.46,4.38,7.89,5.12,-.29],
    masterbath:['主卫',8.35,7.106,8.475,5.74,-.50]
};
export const depths={north:1,south:.70};
export const poolEdges={north:[3.8,7],south:[3.045,7.895]};
export function projection(bay,index,side){
    const [a,b]=poolEdges[side];
    return {x:bay.x+(index%2?1:-1)*((a+b)/2-5.35),width:b-a};
}
export function layout(building,index,level){
    const bay=building.floor_bays[index],sign=index%2?1:-1;
    const origin={x:building.position[0]+bay.x-sign*5.35,
        z:-building.position[1]-(bay.north+bay.south)/2-5.90,
        y:building.base+(level-1)*building.floor_height+.254};
    const world=(x,z)=>[origin.x+sign*x,origin.y+1.55,origin.z+z];
    return {index,level,origin,sign,world,bay,planters:level>=bay.south_balcony.floorStart};
}
export function navigation(data,layout){
    const {width,height,resolution,field,zMin}=data,r=Math.round(data.radius*100);
    if(field.length!==width*height)throw Error('户型净距数据长度异常');
    // The ground floor has continuous glazing instead of projecting walkable space.
    const margin=layout.planters ? 0 : Math.ceil((data.radius+.055)*resolution);
    const top=layout.planters?0:Math.round(-zMin*resolution)+margin;
    const bottom=layout.planters?height:Math.round((11.8-zMin)*resolution)-margin;
    function clearance(x,z){
        const i=Math.floor(x*resolution),j=Math.floor((z-zMin)*resolution);
        return i>=0&&i<width&&j>=top&&j<bottom?field[j*width+i]:0;
    }
    function clear(x,z){return clearance(x,z)>=r;}
    function move(p,dx,dz){
        const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)*resolution*2));
        dx*=layout.sign/count;dz/=count;
        for(let i=0;i<count;i++){
            if(clear(p.x+dx,p.z+dz)){p.x+=dx;p.z+=dz;}
            else if(dx&&clear(p.x+dx,p.z))p.x+=dx;
            else if(dz&&clear(p.x,p.z+dz))p.z+=dz;
        }
    }
    function pose(key){
        let [,x,z,tx,tz,pitch]=rooms[key];
        if(!layout.planters && key==='south'){x=tx=3.86;z=11.27;tz=19;}
        if(!layout.planters && key==='north')z=.49;
        if(!clear(x,z))throw Error('户型落点被占用 '+key);
        return {x,z,yaw:Math.atan2((x-tx)*layout.sign,z-tz),pitch};
    }
    function straight(a,b,min=r){
        // Check both sides of each grid crossing, including diagonal corner grazes.
        const dx=b.x-a.x,dz=b.z-a.z;
        if(clearance(a.x,a.z)<min||clearance(b.x,b.z)<min)return false;
        for(const [x,t] of [[a.x,dx],[a.z,dz]]){
            if(Math.abs(t)<1e-9)continue;
            const lo=Math.ceil(Math.min(x,x+t)*resolution),hi=Math.floor(Math.max(x,x+t)*resolution);
            for(let i=lo;i<=hi;i++){
                const u=(i/resolution-x)/t;
                for(const du of [-1e-7,0,1e-7]){
                    const f=Math.max(0,Math.min(1,u+du));
                    const px=a.x+dx*f,pz=a.z+dz*f;
                    if(clearance(px,pz)<min)return false;
                    // All four neighbours must pass at an exact corner. A different
                    // walk speed can round a coordinate onto either adjoining cell.
                    if(Math.abs(px*resolution-Math.round(px*resolution))<1e-6&&
                       Math.abs((pz-zMin)*resolution-Math.round((pz-zMin)*resolution))<1e-6){
                        for(const ex of [-1e-7,1e-7])for(const ez of [-1e-7,1e-7])
                            if(clearance(px+ex,pz+ez)<min)return false;
                    }
                }
            }
        }
        return true;
    }
    // Select a centre path on the same field used by keyboard and touch movement.
    function route(start,end){
        const id=p=>Math.floor((p.z-zMin)*resolution)*width+Math.floor(p.x*resolution);
        const point=i=>({x:(i%width+.5)/resolution,z:zMin+(Math.floor(i/width)+.5)/resolution});
        const first=id(start),last=id(end);
        if(!clear(start.x,start.z)||!clear(end.x,end.z))return null;
        const previous=new Int32Array(field.length),q=new Int32Array(field.length);
        for(const min of [32,28,r]){
            if(field[first]<min||field[last]<min)continue;
            previous.fill(-1);previous[first]=first;q[0]=first;
            let tail=1;
            for(let head=0;head<tail&&previous[last]===-1;head++){
                const a=q[head];
                for(const b of [a+width,a-width,a+1,a-1]){
                    if(b<top*width||b>=bottom*width||previous[b]!==-1||field[b]<min)continue;
                    previous[b]=a;q[tail++]=b;
                }
            }
            if(previous[last]===-1)continue;
            const raw=[end];
            for(let i=last;i!==first;i=previous[i])raw.push(point(i));
            raw.push(point(first));
            const result=[];let p=start;
            for(let i=raw.length-1;i>=0;){
                let j=0;
                while(j<i&&!straight(p,raw[j],min))j++;
                if(!straight(p,raw[j]))return null;
                p=raw[j];result.push(p);i=j-1;
            }
            return result;
        }
        return null;
    }
    return {clearance,clear,move,pose,route,straight};
}
