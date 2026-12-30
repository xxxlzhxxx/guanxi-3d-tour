// Coordinates match the walk grid (plan x, y and elevation z, in metres).
export function flightSpace(grid,towers,eye=1.66){
    const [x0,y0,x1,y1]=grid.bounds||[...grid.center(0),...grid.center(grid.size-1)];
    const width=1+Math.floor((x1-x0)/grid.spacing),height=1+Math.floor((y1-y0)/grid.spacing);
    const boxes=towers.map(t=>({x:t.position[0],y:t.position[1],c:Math.cos(t.angle),s:Math.sin(t.angle),
        span:t.width/2+3.1,depth:t.depth/2+3.1,bays:t.floor_bays.map(b=>({lo:b.x-b.width/2-1.2,hi:b.x+b.width/2+1.2,
          south:b.south-2.1,north:b.north+2.1,top:t.base+b.floors*t.floor_height+Math.max(3.5,t.roof-t.base-Math.max(...t.floor_bays.map(a=>a.floors))*t.floor_height)+.8}))}));
    function roof(x,y){
        let z=grid.roof?.(x,y)??-Infinity;
        for(const b of boxes){const dx=x-b.x,dy=y-b.y,u=b.c*dx+b.s*dy,v=-b.s*dx+b.c*dy;
            if(Math.abs(u)>b.span||Math.abs(v)>b.depth)continue;
            for(const p of b.bays)if(u>=p.lo&&u<=p.hi&&v>=p.south&&v<=p.north)z=Math.max(z,p.top);}
        return z;
    }
    const clamp=(n,l,h)=>Math.min(h,Math.max(l,n));
    const top=Math.max(145,...towers.map(t=>t.roof+80));
    function bottom(x,y,z){return Math.max(roof(x,y)+eye, (grid.place(x,y,z-eye)?.z??grid.ground?.(x,-y)??grid.datum??0)+eye);}
    function move(p,dx,dy,dz){
        const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy,dz)/.42));
        for(let i=0;i<steps;i++){
            p.z=clamp(p.z+dz/steps,bottom(p.x,p.y,p.z),top);
            for(const [vx,vy] of [[dx/steps,0],[0,dy/steps]]){
                const x=clamp(p.x+vx,x0,x1),y=clamp(p.y+vy,y0,y1);
                if(p.z+.04>=bottom(x,y,p.z)){p.x=x;p.y=y;}
            }
        }
    }
    function landing(x,y,z){
        const safe=(a,b)=>{const g=grid.place(a,b,z-eye);return g && !Number.isFinite(roof(a,b))?g:null;};
        const under=safe(x,y);if(under)return under;
        const gx=clamp(Math.round((x-x0)/grid.spacing),0,width-1),gy=clamp(Math.round((y-y0)/grid.spacing),0,height-1);
        let best=null,dist=Infinity;
        function test(i,j){if(i<0||i>=width||j<0||j>=height)return;
            const a=x0+i*grid.spacing,b=y0+j*grid.spacing,dd=(x-a)**2+(y-b)**2;
            if(dd>=dist)return;const p=safe(a,b);if(p){best=p;dist=dd;}}
        for(let r=0;r<Math.max(width,height);r++){
            for(let i=-r;i<=r;i++){test(gx+i,gy-r);if(r)test(gx+i,gy+r);}
            for(let j=1-r;j<r;j++){test(gx-r,gy+j);if(r)test(gx+r,gy+j);}
            if(best && (r-.72)*grid.spacing>Math.sqrt(dist))break;
        }return best;
    }
    function approach(p,g){let z=p.z;const n=Math.ceil(Math.hypot(p.x-g.x,p.y-g.y)/.4);
        for(let i=1;i<=n;i++)z=Math.max(z,bottom(p.x+(g.x-p.x)*i/n,p.y+(g.y-p.y)*i/n,z));
        return Math.min(z,top);}
    return {move,landing,approach,top};
}
