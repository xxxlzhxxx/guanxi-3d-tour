// Approximate street frontages in the district's metre grid. They are not
// property surveys. Fit the discontinuities to the model's actual streets,
// courtyard axes and planted forecourts (see district/boundaries.md).
import {eastCourt,westDrives} from './xisanqi.mjs?v=2403'

// The imported street tree row predates the entrance across the street.
// Remove only the two trunks in the vehicle opening in both viewers.
export const inGateApron=(x,z)=>Math.abs(x+172.4)<.55&&Math.abs(z-23)<8

// [overall height, solid height, pier spacing, stone/brick, cap, rail, pier width]
export const sections={
 ashlar:[2.36,2.36,5.4,0xe3d6bd,0xa09078,0x4d433b,.46],
 screen:[2.78,2.78,6.4,0xe1d8c9,0x766352,0x433f38,.42],
 ivory:[2.32,1.86,5.6,0xe3cdb1,0xc0aa8c,0x312d29,.43],
 garden:[2.06,.52,5.4,0xd1b598,0x98846d,0x383532,.42],
 brick:[2.04,.48,5.2,0xa06450,0x645851,0x353835,.45],
 granite:[2.16,.47,5.3,0x94918b,0x545558,0x303435,.52],
 bronze:[2.12,.44,5.6,0xc6bba7,0x776d60,0x544838,.36],
 slate:[2.05,.39,5.8,0x908e87,0x505453,0x353e43,.32],
 green:[1.96,.38,4.5,0xb8b29f,0x797b71,0x33534a,.29],
 office:[1.62,.22,3.6,0xadada5,0x626866,0x424b50,.12],
 school:[2.22,.58,4.5,0xd0c6ae,0x817b70,0x3f5154,.4],
 render:[2.34,2.34,5.8,0xe0ded4,0x96968e,0x53595c,.37],
 works:[2.24,2.24,5.7,0xaaa79d,0x78766e,0x424749,.39]
}

// Clip a proposed run to an access lane, including oblique intersections
// and the ends of short spur roads. Both walks and vehicle lanes stay open.
function driveCut(x,z,c,s,len,[l,t,r,b]){
 const w=Math.hypot(r-l,b-t),u=(r-l)/w,v=(b-t)/w
 let lo=0,hi=len
 for(const [a,d,min,max] of [[(x-l)*u+(z-t)*v,c*u-s*v,-1,w+1],
    [(z-t)*u-(x-l)*v,-s*u-c*v,-5.95,5.95]]){
   if(Math.abs(d)<1e-8){if(a<min||a>max)return;continue}
   const p=(min-a)/d,q=(max-a)/d
   lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q))
   if(hi<=lo)return
 }
 return [lo,hi]
}
export function boundaryPlan(){
 const spans=[],gates=[]
 // Gate = edge number, station on the edge's longer world axis, clear
 // width between pier centres, optional head type. Never infer a gate from
 // a gap between towers. One parcel can have several styles of frontage.
 function run(area,style,points,doors=[],close=true){
   for(let i=0;i<points.length-(close?0:1);i++){
     const [x,z]=points[i],[r,b]=points[(i+1)%points.length]
     const length=Math.hypot(r-x,b-z),c=(r-x)/length,s=(z-b)/length
     const finish=Array.isArray(style)?style[i]:style,[h]=sections[finish]
     const at=(p,w)=>({area,finish,c,s,w,x:x+p*c,z:z-p*s})
     const cuts=[]
     for(const [edge,station,w,kind='side'] of doors){
       if(i!==edge)continue
       const p=Math.abs(c)>Math.abs(s)?(station-x)/c:(z-station)/s
       if(p-w/2<0||p+w/2>length)throw Error(area+' gate outside edge '+station)
       cuts.push([p-w/2,p+w/2])
       gates.push({...at(p,w),kind})
     }
     if(area==='industry'||area==='campus'){
       for(const road of westDrives){
         const cut=driveCut(x,z,c,s,length,road)
         if(cut)cuts.push(cut)
       }
     }
     let from=0
     cuts.sort((a,b)=>a[0]-b[0])
     for(const [to,end] of [...cuts,[length,length]]){
       if(to-from>.45)spans.push({...at((from+to)/2,to-from),h,d:.41})
       from=Math.max(from,end)
     }
   }
 }
 const box=(area,style,l,t,r,b,doors)=>run(area,style,[[l,t],[r,t],[r,b],[l,b]],doors)

 // Guanxi neighbours. The ICBC campus already has its own wall.
 // At Longyue the two walls and paired eaves follow the east forecourt.
 run('west',['bronze','screen','bronze','bronze','ashlar'],
   [[-409,-30],[-176.7,-74],[-176.7,76],[-176.7,104.8],[-400,104.8]],
   [[1,-23,6],[1,23,16,'longyue'],[1,67,6],[3,-356,7],[4,23,6]])
 run('keshi',['render','office','render','works'],[[-483,-377],[-180,-377],[-180,-164],[-445,-164]],
   [[0,-335,11,'drive'],[1,-336,9],[1,-214,13,'drive'],[2,-335,11],[3,-298,8]])
 box('school',['school','render','school','school'],-151,204,9,482,
   [[0,-76,9],[1,320,11],[2,-51,7],[3,245,10,'main'],[3,320,7]])
 // The boundary between Huahong and A steps around A's northwest notch.
 run('huahong',['brick','brick','render','render','brick','brick'],
   [[211,-377],[458,-377],[458,-329],[282,-329],[282,-268],[211,-268]],
   [[0,278,6],[0,362,7],[1,-353,6],[4,272,6],[5,-324,10,'main']])
 // A: the paved south forecourt east of A8. B: the central walk
 // between B9 and B10. Stations fitted to each plan separately.
 run('moon','slate',
   [[213,-259],[294,-259],[294,-325],[464.25,-325],[464.25,-163],[213,-163]],
   [[0,290,5],[1,-294,5],[3,-282,8],[4,422,13,'main'],[5,-196,7]])
 box('moon',['slate','ashlar','slate','slate'],213,-132,392,101,
   [[0,302,9],[1,30,8],[2,302,13,'main'],[3,30,7],[3,-60,6]])
 box('one',['bronze','slate','bronze','slate'],211,154,462,484,
   [[0,402,12,'main'],[1,290,8],[1,400,6],[2,341,7],[2,295,9],[3,400,7],[3,290,14,'main']])
 box('forest','brick',584,-376,747,-167,[[0,665,7],[1,-271,7],[2,665,11,'main'],[3,-235,6]])
 box('forest','brick',596.5,-132,747,98,[[0,665,10,'main'],[1,17,6],[2,665,8],[3,54,6]])
 run('luxin','green',[[596.5,98],[490,98],[490,-132],[596.5,-132]],
   [[0,535,9],[1,-40,10,'main'],[2,532,7]],false)
 box('luxin','green',490,141,759,479,
   [[0,554,7],[0,697,9],[1,217,8],[1,391,7],[2,622,12,'main'],[3,309,11,'main'],[3,217,6]])

 // Jiancaicheng East Rd. Leave both service lanes outside the enclosures.
 run('taoyuan','granite',[[43,-743],[171.4,-743],[171.4,-554],[52,-554],[52,-707],[43,-707]],
   [[1,-669,8],[1,-626,11,'main'],[2,112,7],[3,-674,6]])
 box('taoyuan','granite',52,-540,171.4,-429,[[0,85,6],[1,-485,10,'main'],[2,106,7],[3,-485,6]])
 box('taoyuan','school',1,-536,46,-433,[[2,24,9],[3,-508,5]])
 run('taoyuan','granite',[[210,-666],[442,-666],[461,-625],[461,-430],[210,-430]],
   [[2,-480,8],[2,-615,7],[3,297,8],[3,375,7],[4,-521,14,'main'],[4,-480,7]])
 run('silicon',['green','green','render','green','green','green'],
   [[-153,-747.5],[40,-747.5],[40,-548],[-3,-548],[-3,-428],[-153,-428]],
   [[0,-101,6],[1,-615,7],[2,18,6],[4,-101,7],[5,-465,6],[5,-549,8],[5,-674,6]])
 // The south portal spans the gap between the two compounds, directly
 // across the marked Jianchang West crossing. The east drive is secondary.
 run('silicon','green',[[-177,-427.5],[-153,-427.5]],[[0,-165.674,10,'main']],false)
 run('silicon',['green','green','green','works','works','green','works','works'],
   [[-306,-591],[-177,-591],[-177,-427],[-306,-427],[-306,-455],[-393,-455],[-393,-538],[-306,-538]],
   [[1,-485,8],[1,-551,6],[2,-233,8],[4,-350,7],[5,-535,6]])

 // Xindu Road. Do not bridge the public park, side streets or kindergarten
 // with a single wall. The club and the existing gate terminate the east run.
 run('maple',['brick','garden','brick','brick','garden','garden','brick','brick','brick','garden','garden','garden','garden'],
   [eastCourt(-16.6,0),[-926,-724],[-930,-662],[-947,-596],[-1014,-580],[-1020,-542],[-1110,-541],[-1123,-530],[-1207,-547],[-1323,-612],
    [-1432,-668],[-1456,-967],[-947,-974],eastCourt(58,0)],
   [[1,-695,7],[7,-1141,10],[8,-1225,7],[9,-1365,8],[10,-710,10],[11,-1116,9]],false)
 run('maple','garden',[eastCourt(16.6,0),eastCourt(24,0)],[],false)
 run('feili',['garden','garden','ivory','garden'],[[-857,-943],[-672,-939],[-665,-759],[-855,-736]],
   [[1,-862,7],[2,-776,7,'wicket'],[2,-838,5],[3,-831,7]])
 run('feili',['garden','garden','ivory','garden'],[[-637,-937],[-476,-937],[-476,-765],[-637,-762]],
   [[0,-577,7],[1,-847,7],[2,-549,7,'wicket'],[2,-628,5],[3,-890,6]])
 box('campus',['school','render','school','render'],-475,-834,-424,-769,[[2,-439,8]])
 box('campus',['render','school','school','render'],-403.4,-946,-327.8,-770,[[1,-902,6],[2,-362,10,'main']])
 box('feili','garden',-309.6,-932,-220,-768,[[1,-847,6],[2,-263,7],[3,-804,6]])
 box('feili','green',-212,-850,171,-773,[[0,-133,7],[0,69,7],[1,-788,7],[2,69,10],[2,-13,7],[2,-133,7]])
 box('campus','school',-211,-947,-74,-877,[[2,-133,9]])
 run('maple','green',[[-606,-689],[-492,-693],[-482,-494],[-585,-491]],[[1,-596,7],[2,-522,10],[3,-545,6]])
 run('campus',['render','school','school','school'],[[-761,-591],[-638,-591],[-604,-424],[-748,-424]],
    [[1,-483,8],[2,-681,10,'main'],[3,-521,6]])
 box('campus','school',-1526,-859,-1440.5,-727,[[2,-1491,9],[3,-800,8]])

 // Jinyu II is an open campus. Keep its garden paths open on all sides.
 // Model only the service edges of I, leaving the main forecourt open.
 // Keep MixC, Xindu retail and the public squares open to the street.
 run('jinyu','office',[[-1162,-366],[-1156,-303],[-1367,-314],[-1386,-575],[-1293,-530]],
   [[0,-356,11],[1,-1288,16,'drive'],[2,-383,11],[2,-321,8]],false)
 run('xindu',['render','office','office','office','office'],
   [[-1156,-451],[-1096,-419],[-1043,-386],[-1081,-301],[-1154,-305]],
   [[1,-1066,7],[2,-338,18],[3,-1100,9],[4,-358,9]])
 run('xindu','office',[[-1123,-511],[-1114,-551],[-1018,-539],[-1000,-580],[-966,-573],[-997,-480],[-1027,-458]],
   [[1,-1083,8],[4,-511,14],[6,-1065,10]])
 run('xindu','office',[[-741,-346],[-610,-346],[-604,-303],[-736,-303]],
   [[0,-670,12],[1,-320,9],[2,-656,21],[3,-325,9]])

 // Workshops and R&D. Wrap the blocks, not each shed, and cut the through
 // drives on their true bearings. Alternate solid service walls and open rails.
 run('industry',['works','works','office','office','office','works','works','office'],
   [[-1056,-119],[-567,-194],[-553,-142],[-479,-144],[-434,121],[-388,394],[-917,403],[-1021,439]],
   [[0,-879,13],[3,-40,12],[4,310,15],[5,-641,12],[7,-41,14,'drive'],[7,219,14,'drive']])
 run('industry',['office','works','works','render','office'],[[-1406,-379],[-1394,-314],[-1568,-311],[-1584,-545],[-1423,-538],[-1417,-494]],
   [[0,-351,10],[1,-1469,12]],false)
 run('industry',['works','office','works','works'],[[-1650,-280],[-1392,-287],[-1377,-74],[-1647,-51]],
   [[0,-1472,12],[2,-1590,9]])
 run('industry',['works','office','office','works','works'],
   [[-1647,-48],[-1118,-92],[-1089,350],[-1345,348],[-1647,207]],
   [[0,-1590,9],[0,-1262,12],[1,154,15,'drive'],[2,-1254,13],[4,152,9]])
 run('campus',['school','render','school','school'],[[-1614,451],[-1375,438],[-1362,577],[-1602,615]],
   [[0,-1495,11],[3,589,9]])
 run('campus','office',[[-1601,626],[-1361,575],[-1354,675],[-1606,746]],[[0,-1509,9],[2,-1478,14]])
 run('campus',['office','office','office','office','render'],
   [[-1340,404],[-1080,395],[-1061,601],[-1295,666],[-1311,658]],
   [[0,-1202,12],[1,570,13,'drive'],[2,-1245,11],[4,579,10]])
 return {spans,gates}
}
