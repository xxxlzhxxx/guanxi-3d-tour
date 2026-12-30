// Floors use Blender XY and signed centimetres. A cell may contain a promenade over a lower path.
export function readWalkGrid(buffer) {
    const dv=new DataView(buffer), w=dv.getUint32(4,true), h=dv.getUint32(8,true), size=w*h;
    if(dv.getUint32(0)!==0x47585738 || buffer.byteLength!==28+size*4)throw Error('漫游分层地面数据版本错误');
    const x0=dv.getFloat32(12,true),y0=dv.getFloat32(16,true),spacing=dv.getFloat32(20,true);
    const nil=dv.getInt16(24,true),rise=dv.getUint16(26,true),grid=new Int16Array(buffer,28);
    function slot(x,y){
        const i=Math.round((x-x0)/spacing),j=Math.round((y-y0)/spacing);
        return i<0||i>=w||j<0||j>=h?-1:j*w+i;
    }
    function height(k){return k<0||k>=grid.length||grid[k]===nil?null:grid[k]/100;}
    function cell(x,y,z){
        const i=slot(x,y);if(i<0)return -1;
        const hi=height(i),lo=height(i+size);
        if(lo!==null && (hi===null || (Number.isFinite(z)&&Math.abs(lo-z)<Math.abs(hi-z))))return i+size;
        return i;
    }
    function edge(a,b){
        if(height(a)===null||height(b)===null||Math.abs(grid[a]-grid[b])>rise)return false;
        const i=a%size,j=b%size;
        return a===b||Math.abs(i%w-j%w)+Math.abs(Math.floor(i/w)-Math.floor(j/w))===1;
    }
    function neighbor(a,offset){
        const p=a%size+offset;if(p<0||p>=size)return -1;
        const i=p+(a>=size?size:0);if(edge(a,i))return i;
        const alt=i>=size?i-size:i+size;return edge(a,alt)?alt:-1;
    }
    function place(x,y,z){const k=cell(x,y,z),v=height(k);return v===null?null:{x,y,z:v,k};}
    function move(p,dx,dy){
        const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(spacing*.4)));
        for(let i=0;i<n;i++)for(const [vx,vy] of [[dx/n,0],[0,dy/n]]){
            if(!vx&&!vy)continue;
            const x=p.x+vx,y=p.y+vy,k=cell(x,y,p.z);
            if(edge(p.k,k))Object.assign(p,{x,y,k,z:grid[k]/100});
        }
        return p;
    }
    function center(k){const i=k%size;return [x0+i%w*spacing,y0+Math.floor(i/w)*spacing];}
    return {w,h,grid,spacing,nil,cell,height,edge,neighbor,place,move,center,size};
}
