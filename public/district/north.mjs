// Map registration: Jiancaicheng East Rd at the road east of Guanxi, the
// north edge of the ICBC campus and the two east/west streets south of it.
// Roof centres traced from Esri World Imagery 16/24795..8/53951..5.
// Labels use row order, never imply a surveyed height or a postal number.
export const station={x:786,z:-508,yaw:-Math.atan(.68)}
// Leave the future 45 m road reservation clear under the station.
export const stationPiers=[-68,-51,22,44,68]
export const accessU=side=>side<0?-70:55
export function track(u,v=0){
 const {x,z,yaw}=station,c=Math.cos(yaw),s=Math.sin(yaw)
 return [x+c*u+s*v,z-s*u+c*v]
}
export function neighbors(add){
 const apartment=(area,id,x,z,w,f,d=14)=>add(area,id,x,z,w,d,f*2.94+.8,f)
 // Forest Garden. The open strip between north and south is a through street.
 for(let r=0;r<6;r++)for(let j=0;j<2;j++){
   apartment('forest','北区 '+(r+1)+' 排'+(j?'东':'西'),624+77*j,-362+36*r,j?67:61,6,12.4)
   apartment('forest','南区 '+(r+1)+' 排'+(j?'东':'西'),628+77*j,-112+37*r,j?65:60,6,12.4)
 }
 // Luxin: two staggered runs alongside the school and four columns further south.
 for(let i=0;i<5;i++)apartment('luxin','北片 '+(i+1),i%2?551:511,-101+i*40,32,18,16)
 for(const [j,x,rows] of [
   [1,520,[[178,52,21],[274,52,21],[370,52,21],[459,39,18]]],
   [2,588,[[155,38,18],[247,51,21],[332,49,21],[410,50,18]]],
   [3,662,[[187,51,24],[272,53,24],[357,51,24],[446,48,21]]],
   [4,733,[[247,49,21],[332,50,21],[419,50,18]]]
 ])for(const [i,[z,w,f]] of rows.entries())apartment('luxin','南片 '+j+' 列 '+(i+1)+' 排',x,z,w,f,16)
 add('luxin','配套',581,465,58,17,10,3)
 add('luxin','校园',582,-73,24,89,14,4)
 // West of Jiancaicheng East Side Rd. Project the 18/99180..5/215808..11
 // roof plates onto the two road junctions. Long paired blocks south of
 // the cross path form B. Short slabs and the towers belong north of it.
 apartment('taoyuan','B 区 · 沿街长板楼',112,-450,112,11,16.8)
 apartment('taoyuan','B 区 · 花园北楼',114,-519,113,11,16.8)
 for(const [i,[x,z,w,d,f]] of [
   [95,-583,84,16,6],[159,-602,22,23,20],
   [100,-647,79,16,11],[160,-689,21,23,20],[90,-724,88,16,9]
 ].entries())apartment('taoyuan','A 区 · '+(d>w?'塔楼 ':'板楼 ')+(i+1),x,z,w,f,d)
 // Low, three-sided preschool west of the two slabs. Leave the yard open.
 for(const [part,x,z,w,d,h] of [['北楼',24,-526,38,12,10.8],['东翼',39,-504,10,32,10.8],['活动楼',19,-493,18,12,7.4]])
   add('taoyuan','幼儿园 · '+part,x,z,w,d,h,Math.round(h/3.6))
 for(const [i,[x,z,w,f]] of [
   // Keep the south-centre court clear. The middle column is set back.
   [254,-449,77,18],[415,-452,73,18],
   [254,-543,80,20],[333,-505,67,18],[415,-545,77,21],
   [254,-640,80,21],[335,-591,68,20],[410,-640,75,20]
 ].entries())apartment('taoyuan','C 区 · 楼排 '+(i+1),x,z,w,f,16)
 // Dong'erli (Guigu Xianfeng) extends east of the side street. Retain
 // the western neighbours as context, without assigning postal numbers.
 for(let i=0;i<5;i++)for(let j=0;j<2;j++)
   apartment('silicon','西侧街坊 · '+(i+1)+' 排'+(j?'东':'西'),j?-204:-268,-435-33*i,j?49:62,5,12)
 for(const z of [-473,-517])apartment('silicon','西侧街坊 · 西楼',-345,z,86,6,14)
 for(const [i,[x,z,w,d,f]] of [
   [-57,-445,91,15,6],[-54,-487,76,13,6],[-53,-528,85,13,6],[-43,-571,114,14,6],
   [-57,-611,70,14,6],[-57,-650,71,14,6],[-64,-694,91,16,6],[-12,-738,87,16,6],
   [-129,-489,28,27,10],[-126,-532,36,14,6],[-126,-572,45,14,6],[-124,-611,46,14,6],
   [-125,-655,48,14,6],[-135,-699,32,15,6],[-105,-732,80,16,6],[19,-646,32,30,12]
 ].entries())apartment('silicon','东二里 · '+(i<8?'东列 '+(i+1):i===15?'东北角':'西列 '+(i-7)),x,z,w,f,d)
 // Side platforms at the crossing. Top is relative to the road beneath it.
 // Split the through viaduct for the spatial index. Keep its underpass open.
 const span=(id,u,v,w,d,top,bottom=0)=>add('metro',id,...track(u,v),w,d,top,1,station.yaw,bottom)
 span('站厅',0,0,148,25,15.5,5.8)
 for(const side of [-1,1]){
   span('出入口',accessU(side),side*17,24,9,7.1)
   for(let i=0;i<9;i++)span('高架区间',side*(114+80*i),0,80,9.6,8.8,7.1)
 }
 for(const u of stationPiers)for(const v of [-8,8])span('站厅支柱',u,v,2.2,2.2,5.8)
 for(let i=-26;i<=26;i++){
   const u=i*30,[x,z]=track(u)
   if(Math.abs(u)<74)continue
   if([187,475,774].some(a=>Math.abs(a-x)<20)||Math.abs(z+397)<20)continue
   span('桥墩',u,0,2.4,3,7.1)
 }
}

const parkTrails=[
 [[799,-347],[892,-380],[1018,-272],[1055,-137],[996,-9],[1092,85],[1088,222],[940,275],[878,216],[837,90],[856,-91],[815,-216],[799,-347]],
 [[804,353],[899,397],[943,524],[1082,554],[1228,514],[1336,556],[1512,452],[1604,287],[1547,196],[1424,152],[1265,202],[1120,310],[899,397]],
 [[946,275],[958,365],[1017,449],[1082,554]],
 [[886,-379],[949,-234],[846,-155]],[[790,-61],[882,-92],[995,-9],[1137,-93],[1287,-46],[1371,56],[1424,152]],
 [[1086,202],[1178,102],[1265,202]],[[1082,554],[1093,437],[1228,514],[1280,363],[1512,452]]
]
export function eastLandscape({rect,patch,segment,paths}){
 const grass=0x91a186
 rect(grass,485,-381,755,485)
 rect(grass,-390,-600,-175,-414)
 rect(grass,-155,-759,172,-414)
 rect(grass,203,-677,458,-414)
 rect(0x859c79,486,-378,580,-159)
 // Hexin Park tapers against the diagonal railway on the north.
 patch(grass,[794,-460],[1670,136],[1670,585],[794,585])
 for(const [x,z,a,d] of [[914,-228,94,95],[970,111,92,124],[1216,31,82,60],[1440,313,151,111],[1152,421,96,74],[883,476,55,55]]){
   const oval=(color,k)=>patch(color,...Array.from({length:24},(_,i)=>{
     const t=i*Math.PI/12
     return [x+Math.cos(t)*a*k,z+Math.sin(t)*d*k]
   }))
   oval(0x829b75,1);oval(0xa5b38a,.69)
 }
 for(const trail of parkTrails)for(let i=1;i<trail.length;i++)paths.push([...trail[i-1],...trail[i],4.6])
 for(const z of [-379,-343,-307,-271,-235,-199,-163,-94,-57,-20,17,54,91])paths.push([593,z,760,z,4.2])
 for(const x of [589,665,751])paths.push([x,-381,x,108,4])
 for(const x of [488,554,622,697,760])paths.push([x,135,x,489,5])
 for(const z of [134,217,309,391,482])paths.push([485,z,762,z,5])
 for(const x of [-308,-233,207,297,375,458])paths.push([x,-415,x,-591,4.5])
 // Service lanes behind the north sidewalk, clear of the street tree pits.
 for(const z of [-424,-452,-485,-518,-551,-584])paths.push([-393,z,-174,z,4])
 for(const z of [-426,-480,-550,-615])paths.push([203,z,465,z,4])
 // Twin garden walks connect the setback to the two south-side gates.
 for(const x of [297,375]){
   const inner=x<336?314:358
   paths.push([x,-447,inner,-447,3.4],[inner,-447,inner,-472,3.4],[inner,-472,x,-472,3.4])
 }
 // Neighbourhood lanes, the west garden and the kindergarten play yard.
 // Connect the northbound crossing to the lane, with a paved throat
 // and short cross paths to both courtyards.
 paths.push([-165.674,-418,-165.674,-443,10],[-165.674,-443,-165.674,-591,6.8])
 for(const z of [-485,-551])paths.push([-177,z,-165,z,5])
 for(const z of [-465,-549])paths.push([-166,z,-153,z,5])
 for(const x of [-172.7,-158.65]){
    segment(0x6c8960,x,-433,x,-586,3.4)
 }
 // The secondary drive skirts the first balcony.
 paths.push([-101,-413,-101,-432,9],[-101,-432,-108,-438,6],
   [-108,-438,-108,-463,5],[-108,-463,-101,-471,5],[-101,-471,-101,-715,4],[-154,-715,172,-715,5],[-154,-756,172,-756,5],
   [-8,-414,-8,-551,5],[49,-413,49,-738,5],[4,-593,4,-710,4])
 for(const z of [-465,-508,-549,-592,-632,-674])paths.push([-154,z,z===-549?49:-8,z,4])
 for(const z of [-423,-543,-615,-669])paths.push([49,z,173,z,4.8])
 for(const x of [66,162])paths.push([x,-463,x,-504,3])
 for(const z of [-463,-504])paths.push([66,z,162,z,3])
 for(const sign of [-1,1]){
   const points=[[66,-484],[90,-484+sign*9],[113,-484+sign*12],[141,-484+sign*8],[162,-484]]
   for(let i=1;i<points.length;i++)paths.push([...points[i-1],...points[i],3])
 }
 rect(0xd5cbb7,1,-536,47,-432)
 rect(0xb7755c,5,-482,43,-445)
 rect(0x74a099,8,-479,40,-448)
 for(const x of [15,30])for(const z of [-469,-457]){
    patch(0xe0b373,...Array.from({length:24},(_,i)=>[x+4*Math.cos(i*Math.PI/12),z+4*Math.sin(i*Math.PI/12)]))
 }
 for(let i=0;i<4;i++)segment(0xffe6b6,9,-443+i*1.8,38,-443+i*1.8,.13)
 paths.push([24,-413,24,-435,5])
 // Shared school sports court and station forecourt.
 rect(0x9d624e,566,-14,599,84);rect(0x768b66,569,-7,596,77)
 patch(0xc0bcae,...[[-81,-26],[81,-26],[81,26],[-81,26]].map(p=>track(...p)))
 for(const side of [-1,1])paths.push([...track(54*side,21*side),...track(14*side,21*side),6])
}
export function plantEast(tree,random){
 for(const x of [-172.7,-158.65])for(let z=-439;z>-586;z-=14)tree(x,z,6.1+.65*Math.sin(z))
 for(let i=0;i<450;i++)tree(486+random()*272,-377+random()*854,5+random()*5)
 for(let i=0;i<285;i++)tree(-385+random()*845,-597+random()*181,5+random()*5)
 for(let i=0;i<165;i++)tree(-151+random()*320,-746+random()*321,4.4+random()*4.5)
 for(const x of [307,320,352,365])for(const z of [-440,-454,-466])tree(x,z,5.2+.8*Math.cos(x+z))
 for(let x=59;x<168;x+=6.3)for(const z of [-470,-498,-428])tree(x,z+random()*2.3,5.9+random()*4)
 for(let z=-394;z<552;z+=10)tree(801,z,6+random()*4)
 for(let i=0;i<105;i++){
   const u=821+random()*807,v=-414+.68*(u-810),z=v+random()*(541-v)
   for(let j=0;j<16;j++)tree(u+80*(random()-.5),z+70*(random()-.5),5+random()*8)
 }
}
