// Relative levels in metres. Retain the existing deck and apartment
// datums. The published differences describe the edge facing each street.
// Use a triangulated interpolation between them, not a surveyed DTM.
export const datum=.26, deck=2.77
const west=-155,east=152,center=-32.22,north=37,south=82
const sat=x=>Math.max(0,Math.min(1,x))
const lerp=(a,b,f)=>a+(b-a)*f
const westRise=deck-1.7-datum,eastDrop=5+datum-deck
const sw=deck-1.8-datum,se=3.9+datum-deck
export function ground(x,z){
 const t=sat((south-z)/(south-north))
 if(x<center){
   const w=sat((center-x)/(center-west))
   // The recessed shop walk meets the higher southwest street across the
   // width of the pavement. Keep the soffit clear above pedestrians.
   const curb=sw*(Math.abs(z-105.991)/4.2+Math.max(0,(-145-x)/10))
   const rise=sw*w+(westRise-sw)*Math.min(w,t)
   return datum+(Math.min(rise,curb))
 }
 const e=sat((x-center)/(east-center))
 return datum-se*e-(eastDrop-se)*Math.min(e,t)
}
// Display the difference to the garden at street level. Hide it once the
// visitor leaves the frontage so it can't be mistaken for a floor height.
export function frontage(x,z){
 if(z>=105.991&&z<136&&x>=-155.674&&x<=152.663)return '南侧'
 if(z>=-74&&z<106&&x>=-175.674&&x<=-155.674)return '西侧'
 if(z>=-58.716&&z<106&&x>=172.235&&x<=202.235)return '东侧'
 return ''
}
// Split all paint at the same grade breaks. A long centre line, short
// crosswalk stripe and its underlying road must lie on the very same facets.
const cuts=[(x,z)=>x-west,(x,z)=>x-center,(x,z)=>x-east,(x,z)=>z-north,(x,z)=>z-south,
 (x,z)=>(x-center)/(east-center)-(south-z)/(south-north),
 (x,z)=>(center-x)/(center-west)-(south-z)/(south-north),
 (x,z)=>z-105.991,(x,z)=>x+145,
 ...[-1,1].flatMap(s=>[0,1].map(k=>(x,z)=>(center-x)/(center-west)-s*(z-105.991)/4.2-k*(-145-x)/10))]
export function facets(a,b,c,emit){
 function split(poly,i){
   for(;i<cuts.length;i++){
     const f=cuts[i]
     let hi=false,lo=false
     for(const v of poly){const h=f(...v);if(h>1e-7)hi=true;if(h< -1e-7)lo=true}
     if(!(hi&&lo))continue
     const left=[],right=[]
     let p=poly[poly.length-1],u=f(...p)
     for(const q of poly){
       const v=f(...q)
       if(u*v<0&&Math.min(Math.abs(u),Math.abs(v))>1e-7){
         const r=[lerp(p[0],q[0],u/(u-v)),lerp(p[1],q[1],u/(u-v))]
         left.push(r);right.push(r)
       }
       if(v<=1e-7)left.push(q)
       if(v>=-1e-7)right.push(q)
       p=q;u=v
     }
     split(left,i+1);split(right,i+1);return
   }
   for(let j=2;j<poly.length;j++)emit(poly[0],poly[j-1],poly[j])
 }
 split([a,b,c],0)
}

// The east forecourt, threshold and entry court share one datum.
// The inner walk grid already contains the two levels and 32 flower steps.
export const threshold=deck-5
export function eastOffset(x,z){return ground(x,z)-datum}
export function lowerLevel(x,y,z){
 if(y>2.55||y<-.4)return y
 if(x>=144&&z>=-41&&z<106){
    if(z>=-29&&z<=34.45&&x>=150.4&&y>=.14&&y<.3)return threshold
    return y+eastOffset(x,z)*sat((2.55-y)/1.28)
 }
 if(x< -123&&z<34&&z> -45)
    return y+(ground(x,z)-datum)*sat((1.24-y)/.93)
 if(z>82.5&&x>center&&x<153&&y<2.12){
    const k=ground(x,z)-datum
    return y+k*sat((2.12-y)/1.79)
 }
 return y
}

// Source coordinates of the legacy estate. Everything on or above the
// raised gardens stays at the original level. Only change lower plinths,
// paving and perimeter planting. Used by the renderer and by the GI bake.
export function vertexY(x,y,z){
 if(y>=2.6||y<-.4)return y
 // The gate and waterside assets have already been rebuilt at street level.
 if(x>=137&&x<=171&&z>=-29&&z<=37.65&&y>.21)return y
 if(x>=144&&z>=-41&&z<=111){
    if(z>=82.5&&x<148)return lowerLevel(x,y,z)
    if(x>=150&&y<1.55)return y+eastOffset(x,z)
    if(y<.19&&x>146)return Math.min(y,ground(x,z)-.25)
 }
 if(z>=82.5&&x>center&&x<148)return lowerLevel(x,y,z)
 if(x< -123&&z<34&&z> -45)return lowerLevel(x,y,z)
 if(y<.21&&(z< -27||x>142||z>81))return Math.min(y,ground(x,z)-.35)
 return y
}
export function warpPositions(pos,base=false){
 let changed=false
 for(let i=0;i<pos.length;i+=3){
   const x=pos[i],y=pos[i+1],z=pos[i+2]
   // The pond base shares the site material but already has its final level.
   const h=base&&y> -4.7?y-6.5:Math.abs(y-.097)<.0002&&x>144?y-3:vertexY(x,y,z)
   if(h!==y){pos[i+1]=h;changed=true}
 }
 return changed
}
export function placePlant(v){
 const [x,y,z]=v
 if(y>=-.4&&y<1.2){
    if(x< -155.5||x>172.2||z>106)v[1]+=ground(x,z)-datum
    else if(x>151)v[1]+=eastOffset(x,z)
 }
 return v
}
export function shapeSite(root){
 const done=new Set()
 root.traverse(o=>{
   // Gate pines, including their topmost needles, are already at finished grade.
   if(o.userData.placements||o.userData.proto||o.name.startsWith('东主门｜山松盆景'))return
   if(o.userData.fountain_origin)placePlant(o.userData.fountain_origin)
   if(o.userData.garden_species||o.userData.garden_detail||o.position.lengthSq()){
      o.position.fromArray(placePlant(o.position.toArray()))
      return
   }
   if(!o.isMesh)return
   const g=o.geometry,a=g.attributes.position
   if(done.has(a)||g.boundingBox?.min.y>=2.6)return
   done.add(a)
   const base=o.name.includes('道路场地')||o.material.name==='场地基底'
   if(warpPositions(a.array,base)){
     a.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere()
   }
 })
}
