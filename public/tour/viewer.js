import {seatControl,d1Seat} from './seating.mjs?v=2801'
import {assetFetch as fetch,packedGLB} from './packed.js?v=8';
import {groundCover} from './planting.js?v=2506';
import {flowerbeds} from './flowerbeds.js?v=47';
import {towerVisibility} from './tower-visibility.js?v=2506';
import {loadSeams,joinFacades} from './facade-seams.js?v=2506';
import {loadFacadeDetail} from './facade-detail.js?v=2603';
import {daylight,surfaceFinish,displayFinish} from './daylight.js?v=2403';
import {installSunlight} from './sunlight-ui.js?v=2603';
import {outlook,outlookFov} from '../district/skyline.js?v=6';
import {surroundings} from '../district/panel.js?v=2801';
import {finishCourt} from '../district/court.js?v=3';
import {shapeSite,ground,datum,deck,threshold,frontage} from '../district/grade.mjs?v=9';
import {inGateApron} from '../district/property-lines.mjs?v=2801';
import {districtGrid,stops,outside} from '../district/navigation.mjs?v=2801';
import {gardenCraft} from './garden-craft.js?v=2506';
import {gardenContacts} from './garden-light.js?v=37';
import {SITE} from './solar.js?v=32';
import {flightSpace} from './flight.js?v=33';
import {eastEntry,sideDoors,entryLawn} from './east-entry.js?v=2403';
import {gateFountain} from './gate-fountain.js?v=2403';
import { courtyardWater } from './court-water.js?v=2603';
import {batchScene} from './scene-detail.js?v=2506';
import { loadGardenLevels, featureDetail, distanceDetail } from './garden-lod.js?v=2506';
import { setFacadeReflections } from './facade-light.js?v=2603';
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { readWalkGrid } from './walk.js?v=30';
import { GLTFLoader } from './vendor/GLTFLoader.js';

const stage = document.querySelector('#stage');
const status = document.querySelector('#status');
const help = document.querySelector('#help');
const compass = document.querySelector('#compass span');
const buildingMenu=document.querySelector('#building'), levelMenu=document.querySelector('#level');
const floorTools=document.querySelector('#floor-tools');
const landscape=document.querySelector('#landscape');
const eastAngles={gateModel:36,guanxiGate:44,bronzeDoor:62,gateLobby:67,concierge:55,jadeSpring:43,springPlan:47,springFront:39,streetJets:37,springGate:46,gateCeiling:76};
const points = {
    gateModel:[[187.6,20.45,15.7],[152.7,-.76,3.011]],
    guanxiGate:[[157.68,-.45,3.011],[147.25,1.57,3.011]],
    bronzeDoor:[[152.48,-.51,-.7],[147.19,1.319,3.34]],
    gateLobby:[[139.09,-.60,2.94],[147.22,1.20,3.045]],
    concierge:[[142.49,-.66,9.17],[142.49,-.001,17.25]],
    gateCeiling:[[143.28,-.57,-5.43],[142.17,2.56,10.8]],
    streetJets:[[172.92,1.96,10.52],[162,-1.82,3]],
    springPlan:[[149.67,12.4,3.011],[160.35,-1.94,3.011]],
    springFront:[[149.45,-.23,3.011],[157.6,-1.83,3.011]],
    jadeSpring:[[155.12,-.51,-2.32],[157.78,-1.7,2.56]],
    springGate:[[169.92,1.84,-4.3],[151.5,.48,4.56]],
    xisanqiLook: [[-882,1408,950],[-949,0,104]],
    xinduLook: [[-924,341,38],[-1017,8,-358]],
    mixcLook: [[-986,57,-377],[-851,16,-497]],
    mixcFront: [[-905,15,-365],[-857,17,-481]],
    chengyuanCourt: [[-994,67,-415],[-1114,10,-364]],
    chengyuanFront: [[-1042,14,-394],[-1113,14,-368]],
    mapleGateFront: [[-904,5.8,-740],[-932.2,6.7,-742.8]],
    bailuFront: [[-889,13.3,-751.5],[-927,8.8,-780]],
    mapleFront: [[-1153,10,-521],[-1166,9,-552]],
    feiliFront: [[-722,7.3,-735],[-724,7,-764]],
    feiliLook: [[-673,272,-455],[-431,6,-842]],
    lanjueFront: [[-532,21.8,-742],[-576,10.4,-779]],
    streetsLook: [[-1156,117,-316],[-1009,1,-424]],
    xinduRoadLook: [[-521,105,-334],[-335,2,-409]],
    avenueLook: [[-10,59,-418.6],[-168,1,-390.5]],
    feiliGateLook: [[-768,3.04,-735.65],[-776,2.75,-745.2]],
    taoGateLook: [[204,-.21,-504],[210,-.47,-517]],
    gardenGateLook: [[-162.5,3.05,16.8],[-177,3.52,23.3]],
    officeGateLook: [[-1281,3.45,-295],[-1290,3.05,-310]],
    planeLook: [[-674,2.79,-749.05],[-736,5.8,-738.86]],
    jinyuLook: [[-1001,218,-11],[-1261,21,-294]],
    mapleLook: [[-1005,245,-349],[-1119,9,-754]],
    makersLook: [[-429,361,421],[-755,5,-32]],
    campusLook: [[-1080,190,814],[-1308,12,523]],
    longyueLook: [[-275,28,38],[-227,14,0]],
    moonLook: [[423,51,100],[333,23,22]],
    moonNorthLook: [[424,8,-139],[422,2.4,-164]],
    moonSouthLook: [[307,7,125],[302,3.2,100]],
    huahongLook: [[462,82,-277],[328,11,-348]],
    luxinFront: [[604,39,533],[655,30,446]],
    oneFront: [[330,49,573],[388,36,472]],
    taoAFront: [[241,94,-545],[113,22,-649]],
    taoBFront: [[49,61,-335],[108,15,-477]],
    taoCFront: [[330,62,-327],[334,21,-503]],
    siliconGate: [[-163.4,3.24,-408.5],[-165.674,4.15,-427.5]],
    siliconFront: [[-119,25,-383],[-60,10,-445]],
    forestFront: [[588,23,124],[630,9,73]],
    luxinLook: [[791,232,685],[613,27,250]],
    forestLook: [[910,205,87],[654,11,-155]],
    metroLook: [[950,84,-575],[786,7,-508]],
    hexinLook: [[1353,499,721],[1087,8,65]],
    bendLook: [[867,91,560],[759,1,679]],
    infillLook: [[-17,208,-235],[0,9,-525]],
    wireLook: [[-42,81,664],[313,18,545]],
    northernLook: [[-57,344,-17],[49,10,-493]],
    southBank: [[94,26,12.8],[94,-4.15,16.4]],
    courtPhoto: [[128,30,1.5],[94,-3.75,16.7]],
    parkLook: [[-202,80,876],[-55,6,751]],
    skylineLook: outlook(),
    keshiLook: [[-144,115,-110],[-317,7,-270]],
    icbcLook: [[69,371,117],[2,2,-135]],
    mallLook: [[247,189,152],[81,15,324]],
    southLook: [[295,89,719],[67,15,529]],
    district: [[0,750,655],[0,0,84]],
    entryGarden: [[103.9,9.6,56.8],[95.2,3.84,46.6]],
    entryWalk: [[96.15,4.45,53.9],[96.12,4.00,45.2]],
    northLawn: [[-102,26,-80],[-73,2.9,-81]],
    returnDetail: [[-25.39,1.46,102.98],[-25.21,1.96,96.4]],
    greenLane: [[-35.2,12.6,-13.6],[-64.4,4.5,-3.6]],
    playGarden: [[87,28,66],[121,3.6,69]],
    plinth: [[-14.6,2.34,108.81],[-9.77,1.4,105.58]],
    plinthCorner: [[-32.3,5.65,111.6],[-24.5,1.5,103.86]],
    arcade: [[-31.4,2.15,105],[-26,1.23,97.7]],
    lawnCourt: [[13.2,22,60.1],[36.2,3.3,66.5]],
side8Oblique: [[1.2, 47.5, 34.5], [-22.25, 38.2, 8.9]],
side8Detail: [[-4.8, 42.3, 15.6], [-22.1, 41.3, 7.5]],
side8Front: [[18, 34.5, 7.7], [-23, 33.8, 7.7]],
side13Check: [[-34, 29, 56], [-22.4, 24.5, 44]],
side8Join: [[-72, 39, 24], [-45.1, 38, 7.7]],

jadeGable26: [[51,31,11],[-25,30,19]],
jadeFace26: [[75, 25, 73], [72, 28, 44]],
jadeEast26: [[177, 4.7, 12.5], [144.4, 4.3, 3.5]],
jadeWest26: [[-182,7.3,-24],[-146,4.9,-28]],
jadeLane26: [[-176,37,32],[-123,25,6]],

southRoofPlan25:[[-119,88,102],[-119,32,95.2]],
crown20:[[-56,51,143],[-62,29.8,95.5]],
westCrowns25:[[-113, 96, 194], [-118, 22, 72]],
crown21:[[-118, 67, 136], [-118, 32, 95.5]],
crown16:[[-119, 56, 89], [-126.5, 28.2, 49.2]],
crown19:[[11, 53, 157], [9, 28, 96.7]],
gable25:[[-166, 38, -37], [-142.5, 48.5, -65]],
soffit25:[[-141, 22, 127], [-132, 32.4, 98]],
rear25:[[-124, 54, 72], [-131, 34.6, 95.7]],

phase2Rake:[[-169,17,-44],[-141,26,-66]],
phase2Recess:[[-134,17,-22],[-118,29,0]],

phase2Street:[[-221, 52, 13], [-110, 26, -39]],
phase2Axial:[[-231, 47, -26], [-102, 25, -26]],
phase2South:[[-173, 40, -31], [-138, 33, -65]],
phase2North:[[-139, 42, -31], [-117, 33, 5]],
phase2Roof:[[-164, 76, -45], [-140, 53, -65]],
phase2Step:[[-95, 62, 32], [-48, 39, 5]],
phase2Return:[[-172, 50, -28], [-126, 32, 5]],
phase2Short:[[-156, 39, 74], [-127, 20, 49]],

    eastEnds23:[[191,24.5,67.0],[143.8,18.6,67.0]],
    eastWindow23:[[171.5,22.8,85.8],[149.8,21.1,91.2]],
    champagne23:[[87.5,25.6,73.0],[70.1,27.9,43.6]],
    streetCurve23:[[-36.0,19.2,37.0],[-34.2,2.79,27.8]],
    streetGrade23:[[-33.7,8.8,69.8],[-25.5,2.28,52.0]],
    fountain22:[[171.3,2.22,14.0],[159.4,1.57,3.1]],
    lion22:[[153.10,2.58,-4.72],[149.12,2.32,-6.91]],
    lionFront22:[[154.8,2.50,-6.90],[149.16,2.32,-6.90]],
    lionSide22:[[153.42,2.61,15.63],[149.16,2.31,12.93]],
    pine22:[[157.6,2.35,12.5],[152.68,1.45,15.81]],
    lift22:[[74,18.7,12],[75.1,22.5,30.9]],
    stair22:[[121.35,3.03,3.54],[113.28,1.93,-1.60]],
    hall22:[[146.90,2.39,3.65],[137.90,3.18,.40]],
    garagePlan:[[-10.5,74,71],[-10.5,2.79,68]],
    towerPassPlan:[[60.5,66,46],[60.5,2.79,42]],
westFork:[[-137.00504999999998, 17.78, -27.55767], [-137.00504999999998, 2.78, -29.20767]],
westForkEye:[[-139.60504999999998, 4.41, -27.20767], [-133.70504999999997, 3.1, -30.60767]],
eastBend:[[-41.55318, 24.78, -49.973139999999994], [-41.55318, 2.78, -52.393139999999995]],
eastBendEye:[[-44.15318, 4.41, -50.393139999999995], [-38.25318, 3.1, -53.793139999999994]],
unitStreet:[[-109.60404, 26.78, 36.06321], [-109.60404, 2.78, 33.42321]],
unitStreetEye:[[-112.20403999999999, 4.41, 35.42321], [-106.30404, 3.1, 32.02321]],
bendJoin:[[-31.61655, 41.78, 34.70211], [-31.61655, 2.78, 30.41211]],
bendJoinEye:[[-34.21655, 4.41, 32.41211], [-28.31655, 3.1, 29.01211]],
southBankJoin:[[55.40424, 24.78, 31.627670000000002], [55.40424, 2.78, 29.20767]],
southBankJoinEye:[[52.80424, 4.41, 31.20767], [58.70424, 3.1, 27.80767]],

    courtJoin: [[74.36,4.96,15.53],[74.66,3.52,23.95]],
    joinsAbove: [[65.04,18.3,8.41],[76.96,2.81,20.52]],
    courtTrace: [[106.5, 88.5, 9.8], [106.5, 0, 9.66]],
    courtReverse: [[145.8, 25.5, 6.0], [103.4, 0.9, 12.9]],
    courtDiagonal: [[104.44, 15.5, -8.74], [125.63, 1.15, 13.62]],
    courtPocket: [[117.8, 10.3, 10.87], [86.87, 0.3, 18.24]],
    bankEye: [[103.0, 0.42, 18.14], [89.72, -0.61, 17.9]],
    gateStone: [[125.2, 3.2, 14.65], [140.6, 4.13, 3.75]],
    moonStone: [[115.0, 3.73, 24.86], [120.24, 2.42, 17.57]],
    fanStone: [[97.4, 6.1, -22.7], [106.0, 3.52, -14.65]],
    gardenReview: [[67.35, 36.7, 1.9], [118.2, 1.77, 8.2]],

    entryLawn35:[[149.5,27,69.5],[110,2.7,66.4]],
    southCourtEye: [[151.15722, 11.3, 72.2664], [128.27286, 3.45, 62.93199]],
    streetBays: [[-95.45187, 105, 27.70212], [-95.45187, 2.7, 26.19657]],
    streetEye: [[-80.3964, 5.2, 26.7988], [-66.5453, 3.35, 21.6799]],
    southSequence: [[86.11746, 120, 68.35197], [86.11746, 2.7, 65.94309]],
    southCourtEast: [[123.7562, 25, 71.9653], [120.7451, 3.2, 66.2442]],

    entryDoors: [[144.1, 2.4, -4.56], [123.5, 1.35, -3.69]],
    entryBank: [[126.2, 5.9, 20.84], [137.4, 2.84, 0.1]],
    entrySection: [[91.2, 23.7, 22], [130, 1.1, 5]],
    entryWater: [[96.85, 2.9, 16.4], [123.9, 1.62, 10.8]],

    eastLobby:[[146.56,2.49,3.01],[138.65,3.15,3.01]],
    eastArt:[[145.72,3.01,2.85],[138.69,3.77,3.01]],
    roofJoin:[[74.4,5.03,1.35],[75.6,3.47,10.4]],
    islandGrove: [[24.4755, 28, 32.4311], [20.4755, 3.8, 8.4311]],
    bridgeEye: [[31.3154, 5.12, 2.71], [9.6355, 4.76, 12.0444]],
    swGrove: [[-135.51,6.84,66.15],[-130.10,3.30,63.79]],
    southRooms: [[52.5, 6.5, 74.5], [57.6, 4.22, 65.3]],
    seCourt: [[121.444, 23.2, 80.7498], [120.444, 2.7, 67.7498]],
    doubleGallery: [[86.0085, 12.6, 22.7009], [69.4185, 4.8, 7.9609]],
    galleryEye: [[70.6, 4.71, 11.3], [68.86, 4.52, 1.48]],
    cascadeRoom: [[109.9, 3.48, 10.5], [119.52, 2.29, 14.8]],
    westPond: [[-81.9019, 93, -11.2932], [-81.9019, 2.9, -25.2932]],
    northPlay: [[-90.9352, 98, -79.8163], [-90.9352, 2.9, -85.8163]],
    southGarden: [[82.5041, 99, 70.1475], [82.5041, 2.9, 67.1475]],
    streetBend: [[-32.3154, 76, 32.111], [-31.3154, 2.9, 30.111]],
    streetStair: [[-33.0888, 2.08, 82.1397], [-24.0888, 2.02, 81.2997]],
    southWest: [[-114.7229, 51, 71.352], [-114.7229, 2.9, 68.352]],
    edge2: [[-36.4343, 77, -68.4597], [-36.4343, 2.9, -70.4597]],
    overview: [[230, 312, 368], [0, 9, 0]],
    gardenScale: [[90, 149, .012], [90,0,0]],
    gardenStone: [[92.28,-2.44,11.24],[89.42,-3.64,15.24]],
    garage: [[-32,86,76.08],[-32,0,76]],
    map: [[0, 493, .01], [0, 0, 0]],
    street: [[138, 12, 191], [42, 20, 77]],
    garden: [[69.8, 20.8, -6.8], [99.8, -1.82, 13.1]],
    gardenRoads: [[69, 117, .015], [69, 0, 0]],
    gardenAxis: [[156, 39.5, 5.7], [86, 4.40, -1.20]],
    crown: [[114.365,72.145,89.241],[85.365,55.095,38.241]],
    specimen: [[93.851, 11.6, 27.66], [112.331, 1.65, 10.91]],
    waterfall: [[88.209, 0.57, 16.512], [117.609, 2.1, 11.755]],
    clubhouse: [[95.209, 3.85, 21.202], [91.009, 1.15, 0.968]],
    pool: [[78.129, 0.64, -7.3], [103.609, 0.23, 0.673]],
    lightwell: [[43.409, 15.8, 14.77], [70.009, 1, 4.854]],
    facade: [[110, 48, 81], [85, 46, 38]],
    eastGate: [[207, 11, 18], [148, 5.8, 3]],
    eastSidewalk: [[175, 5.9, 39], [159, 3.4, 6]],
    eastFrontage: [[195, 61, 15.6], [162.2, 1.4, 2.80]],
    eastInside: [[113, 7.0, .35], [141, 4.64, 2.0]],
    westGate: [[-182, 7.3, -24], [-146, 4.9, -28]],
    westFrontage: [[-181, 64, -18], [-142, 4.5, -28]],
    northBalcony: [[100,29.3,19.5],[87.4,26.6,30.9]],
    facadeDetail: [[77.7,42.4,54.4],[88,45.6,45.2]],
    sports: [[76, 182, -95.99], [76, 0, -96]],
};

try {
    const renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'});
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.055;
    const grade=await (await fetch('./grade.json?v=2403')).json();
    displayFinish(grade);
    stage.prepend(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xc6d6db);
    scene.fog = new THREE.FogExp2(0xc6d6db, .00086);
    const environmentCanvas = document.createElement('canvas');
    environmentCanvas.width = 512;
    environmentCanvas.height = 256;
    const environmentPaint = environmentCanvas.getContext('2d');
    const skyGradient = environmentPaint.createLinearGradient(0, 0, 0, 256);
    skyGradient.addColorStop(0, '#a2bad1');
    skyGradient.addColorStop(.30, '#c5d6e4');
    skyGradient.addColorStop(.49, '#e1e8ec');
    skyGradient.addColorStop(.53, '#9b9e93');
    skyGradient.addColorStop(.82, '#777a71');
    skyGradient.addColorStop(1, '#6e6d63');
    environmentPaint.fillStyle = skyGradient;
    environmentPaint.fillRect(0, 0, 512, 256);
    const skyHighlight = environmentPaint.createRadialGradient(365, 54, 2, 365, 54, 125);
    skyHighlight.addColorStop(0, 'rgba(255,248,230,.95)');
    skyHighlight.addColorStop(1, 'rgba(255,248,230,0)');
    environmentPaint.fillStyle = skyHighlight;
    environmentPaint.fillRect(0, 0, 512, 256);
    const skyMap = new THREE.CanvasTexture(environmentCanvas);
    skyMap.colorSpace = THREE.SRGBColorSpace;
    skyMap.wrapS = THREE.RepeatWrapping;
    skyMap.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = skyMap;
    const lightReady=daylight(scene,environmentCanvas,stage).catch(error=>{
        console.warn('天空光回退到渐变环境',error);
    });
    scene.environmentIntensity = .34;
    const camera = new THREE.PerspectiveCamera(48, 1, .20, 11500);
    camera.position.fromArray(points.overview[0]);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.fromArray(points.overview[1]);
    controls.maxPolarAngle = Math.PI * .495;
    controls.minDistance = 5;
    controls.maxDistance = 870;
    controls.update();
    const hemi = new THREE.HemisphereLight(0xe1eeff, 0x9c907c, 1.62);scene.add(hemi);
    const sunlight = new THREE.DirectionalLight(0xffebd2, 3.08);
    sunlight.position.set(-177, 365, 182);
    scene.add(sunlight);
    const fill = new THREE.DirectionalLight(0xd9eaff, .32);
    fill.position.set(115, 215, -260);
    scene.add(fill);

    const response = await fetch('./buildings.json?v=30');
    if (!response.ok) throw new Error('楼栋索引读取失败');
    const data = await response.json();
    const gltf = await packedGLB(new GLTFLoader(),'./guanxi.glb?v=44', (event) => {
        if (event.total > 0) status.textContent = '正在加载三维模型… ' + Math.floor(100 * event.loaded / event.total) + '%';
    });
    // Retire the original isolated road strips, their north-side markings
    // and the old track. Keep the underground base and all interior paths.
    const legacy=[],streetTrees=[];
    gltf.scene.traverse(o=>{
        if(!o.isMesh)return;
        if(/^(道路[·｜标]|地块外·)/.test(o.name.replace(/\s/g,'')))legacy.push(o);
        if(o.userData.planting_zone==='行道树'){
            const {x,z}=o.position;
            if(z< -136||inGateApron(x,z))legacy.push(o);
            else {
                o.scale.x*=1.32;o.scale.z*=1.32;
                streetTrees.push([x,z,.22+1.32*(o.userData.navigation_trunk_radius||.2)]);
            }
        }
    });
    for(const o of legacy)o.removeFromParent();
    shapeSite(gltf.scene);
    for(const name of ['eastGate','eastSidewalk','eastFrontage','westGate','westFrontage','street','sports']){
        for(const p of points[name])if(outside(p[0],p[2])||p[0]>159)p[1]+=ground(p[0],p[2])-datum;
    }
    // Keep camera heights relative to the surface under each viewpoint.
    for(const name of ['eastLobby','eastArt','hall22','entryDoors','entryBank','entryWater','bankEye',
        'gateStone','moonStone','cascadeRoom','clubhouse','waterfall','pool','eastInside','jadeEast26'])
        for(const p of points[name])p[1]-=2.995;
    for(const name of ['courtTrace','courtReverse','courtDiagonal','courtPocket','entrySection','eastGate','gardenReview','specimen'])
        points[name][1][1]-=2.995;
    for(const name of ['fountain22','lion22','lionFront22','lionSide22','pine22'])
        for(const p of points[name])p[1]-=2.43;
    points.stair22=[[121.35,.04,3.54],[113.28,.65,-1.60]];
    scene.add(gltf.scene);
    gltf.scene.updateMatrixWorld(true);
    // Linked plants share an atlas and mesh. Batch by spatial tile so distant beds can be culled.
    groundCover(gltf.scene,stage);
    gardenContacts(gltf.scene,data,stage);
    const courtyard=finishCourt(gltf.scene);
    gltf.scene.add(courtyard);
    courtyard.updateMatrixWorld(true);
    const entry=eastEntry(gltf.scene),updateDoors=sideDoors(entry);
    const accentDetail=gardenCraft(gltf.scene,courtyard,entry,stage);
    const entryDetail=entry.children.filter(o=>/^观玺｜(礼宾|铜门花饰)/.test(o.name));
    const water=await courtyardWater(gltf.scene,stage,renderer,scene);
    const advanceFountain=gateFountain(gltf.scene,stage,water);
    const [seams,gardenLevels,parkIndex,coarseIndex]=await Promise.all([loadSeams(),loadGardenLevels(),
        globalThis.fetch('../district/ash.bin').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null),
        globalThis.fetch('./feature-indices.bin?v=1').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)]);
    const gardenBatches=new Map();
    gltf.scene.traverse(o=>{
        if (!o.isMesh || !o.userData.garden_species || Array.isArray(o.material)) return;
        const p=new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
        const k=[o.geometry.uuid,o.material.uuid,Math.floor(p.x/28),Math.floor(p.z/28)].join('/');
        if(!gardenBatches.has(k))gardenBatches.set(k,[]);
        gardenBatches.get(k).push(o);
    });
    let plantInstances=0;const gardenTiles=[];
    for(const items of gardenBatches.values()){
        const first=items[0],b=new THREE.InstancedMesh(first.geometry,first.material,items.length);
        b.name='园林 · '+first.userData.planting_zone;
        items.forEach((o,i)=>{b.setMatrixAt(i,o.matrixWorld);o.removeFromParent();});
        b.instanceMatrix.needsUpdate=true;b.computeBoundingSphere();gltf.scene.add(b);plantInstances+=items.length;
        const kind=first.userData.garden_species;
        b.userData.solarCanopy=kind!=='shrub';
        b.userData.treeBatch=!!first.userData.navigation_trunk_radius;
        if (kind!=='canopy')gardenTiles.push({b,asset:first.userData.garden_mesh_key,levels:gardenLevels(first.geometry,first.userData.garden_mesh_key),small:kind==='shrub'});
    }
    stage.dataset.gardenInstances=String(plantInstances);
    const treeRegistry={};gltf.scene.traverse(o=>{if(o.isMesh&&o.userData.navigation_trunk_radius && o.userData.taxon_zh)treeRegistry[o.userData.taxon_zh]=(treeRegistry[o.userData.taxon_zh]||0)+1;});
    for(const items of gardenBatches.values())for(const o of items)if(o.userData.navigation_trunk_radius && o.userData.taxon_zh)treeRegistry[o.userData.taxon_zh]=(treeRegistry[o.userData.taxon_zh]||0)+1;
    stage.dataset.trees=JSON.stringify(treeRegistry);
    stage.dataset.gardenBatches=String(gardenBatches.size);
    const gridResponse=await fetch('./walk-grid.bin?v=44');
    if (!gridResponse.ok) throw new Error('漫游地面读取失败');
    const coreGrid=readWalkGrid(await gridResponse.arrayBuffer());
    const walkStops=await (await fetch('./walk-stops.json?v=46')).json();
    walkStops.roadEast.xy[1]=-30; // Align with the path across the east road.
    const modelRoots = new Map(data.map(item => [
        item.id, gltf.scene.getObjectByName('B' + String(item.id).padStart(2, '0')),
    ]));
    if ([...modelRoots.values()].filter(Boolean).length !== 21) throw new Error('楼栋模型数量异常');
    status.textContent='正在加载立面光影…';
    let detail;try{detail=await loadFacadeDetail(gltf,modelRoots,stage);}catch(err){
        console.warn('立面光影资源不可用，已沿用原版材质。',err);stage.dataset.detailFallback='true';
        detail=new Map(data.map(b=>[b.id,{useAO:false,useGlass:false}]));
    }
    stage.dataset.facadeCuts=String(joinFacades(gltf,modelRoots,seams));
    await lightReady;
    const facades=setFacadeReflections(renderer,data,modelRoots,environmentCanvas,detail);
    flowerbeds(modelRoots.get(12),data.find(t=>t.id===12));
    const selectable = [...modelRoots.values()];
    const cursor = new THREE.Vector2();
    const ray = new THREE.Raycaster();
    const eyeHeight = 1.66;
    const promenade = data.find(item => item.id === 7).entrances[2];
    const [walkX, walkY, walkZ] = promenade.lane;
    const [walkNx, walkNy] = promenade.normal;
    const walkEye = walkZ + .028 + eyeHeight;
    points.walk = [[walkX, walkEye, -walkY], [walkX + walkNy*13, walkEye - .24, -walkY + walkNx*13]];
    const handle = renderer.domElement;
    let chosen=12, chosenFloor=8, chosenSide='south';
    let view = 'overview';
    let inspectionId = 0;
    let lastPointer;
    let floorLook;
    let floorPointer;
    let walkYaw = 0;
    let walkPitch=0, feet, walkPointer, walkGesture, lockOnClick=false;
    let start='east', air=null, landing=null, takeoffZ=0;
    let airspace,walkGrid;
    const walkTools=document.querySelector('#walk-tools'), pad=document.querySelector('#walk-pad'),speedMenu=document.querySelector('#walk-speed');
    const walkToggle=document.querySelector('#walk-toggle'), walkOptions=document.querySelector('#walk-options');
    walkToggle.onclick=()=>{
        walkOptions.hidden=!walkOptions.hidden;
        walkToggle.setAttribute('aria-expanded',String(!walkOptions.hidden));
        walkToggle.title=walkOptions.hidden?'展开漫游面板':'收起漫游面板';
        walkToggle.setAttribute('aria-label',walkToggle.title);
    };
    const altTools=document.querySelector('#altitude-tools'),altOutput=document.querySelector('#altitude');
    const onFoot=document.querySelector('#on-foot'),takeoff=document.querySelector('#takeoff'),land=document.querySelector('#land');
    const coarse=()=>matchMedia('(pointer:coarse)').matches;
    const speeds=[2,5.5,9,15];
    let walkSpeed=5.5;
    function setSpeed(v){
        if(!speeds.includes(v))return;
        walkSpeed=v;speedMenu.value=String(v);stage.dataset.walkSpeed=String(v);
        try{localStorage.setItem('guanxi.walk.speed',String(v));}catch{}
    }
    try{const v=Number(localStorage.getItem('guanxi.walk.speed'));if(speeds.includes(v))walkSpeed=v;}catch{}
    setSpeed(walkSpeed);
    speedMenu.addEventListener('change',()=>{setSpeed(Number(speedMenu.value));handle.focus({preventScroll:true});});
    walkStops.glassGate={xy:[152.15,-7.2811],yaw:Math.PI/2};
    walkStops.northCourt={xy:[-16,17],yaw:Math.atan2(16.25,-16.14)};
    walkStops.bankWalk={xy:[103.1,-18.05],yaw:1.566};
    const startMenu=document.querySelector('#walk-start');
    const neighborhoods=document.createElement('optgroup');
    neighborhoods.label='周边街区';
    for(const [id,[name,x,z,yaw]] of Object.entries(stops)){
        walkStops[id]={xy:[x,-z],yaw};
        neighborhoods.append(new Option(name,id));
    }
    startMenu.append(neighborhoods);
    function toStreet(id){
        start=id;setView('walk');
    }
    function placeFromMap(){
        const spot=ray.intersectObject(context.env.root.getObjectByName('周边 · 连续地面与道路'),false)[0]?.point;
        if(!spot||!outside(spot.x,spot.z))return;
        const p=walkGrid.place(spot.x,-spot.z);
        if(!p)return;
        if(!walkStops.map)neighborhoods.append(new Option('地图选点','map'));
        walkStops.map={xy:[p.x,p.y],yaw:Math.atan2(ray.ray.origin.x-p.x,ray.ray.origin.z+p.y)};
        toStreet('map');
    }
    startMenu.onchange=()=>{start=startMenu.value;beginWalk(start);syncWalk();handle.focus({preventScroll:true});};
    function beginWalk(id) {
        startMenu.value=id;
        const stop=walkStops[id];
        feet=walkGrid.place(...stop.xy)??airspace.landing(...stop.xy,eyeHeight);
        if(!feet) throw new Error('漫游起点不可达 '+id);
        air=null;landing=null;walkYaw=stop.yaw; walkPitch=id==='east'?.16:id==='foyer'?.065:id==='innerCourt'?.045:id==='flowerFoot'?.16:id==='flowerTop'?-.39:id==='entry12'?-.152:(id==='riverside'||id==='parkBridge')?-.087:id==='zhongdong'?.21:id==='icbc'||id==='track'?.09:['longyue','moonSouth','moonNorth','huahong','jinyu','jinyuSouth','campus'].includes(id)?.27:['mixc','chengyuan','maple','mapleGate','bailu','feili','industry','xindu'].includes(id)?.16:stops[id]?.055:-.045;
        camera.position.set(feet.x,feet.z+eyeHeight,-feet.y);
        camera.rotation.set(walkPitch,walkYaw,0,'YXZ');
        keys.clear(); needsFrame=true;
        stage.dataset.walkStart=id;
        recordPosition();
    }
    const streetGrade=document.querySelector('#street-grade');
    function recordPosition(){
        const p=air||feet;
        const side=air?'':frontage(p.x,-p.y);
        const entry=!air&&!side&&p.x>=109&&p.x<172.235&&p.y>=-25.5&&p.y<=13.8;
        const show=entry||!!side;
        if(streetGrade.hidden===show)streetGrade.hidden=!show;
        if(show){
            const caption=entry?'相对东门街面':side+'抬板高出路面';
            const d=p.z-threshold;
            const value=entry?(Math.abs(d)<.05?'齐平':(d>0?'+':'')+d.toFixed(1)+' m'):'约 '+(deck-p.z).toFixed(1)+' m';
            if(streetGrade.firstElementChild.textContent!==caption)streetGrade.firstElementChild.textContent=caption;
            if(streetGrade.lastElementChild.textContent!==value)streetGrade.lastElementChild.textContent=value;
        }
        stage.dataset.walkPosition=[p.x,p.y,air?p.z-eyeHeight:p.z].map(v=>v.toFixed(3)).join(',');
        if(air){const label=Math.round(p.z-takeoffZ)+' m';if(altOutput.textContent!==label)altOutput.textContent=label;}
    }
    function syncWalk(){
        const mode=landing?'landing':air?'fly':'walk';
        stage.dataset.motion=view==='walk'?mode:'';
        altTools.hidden=!air; onFoot.setAttribute('aria-pressed',String(!air));takeoff.setAttribute('aria-pressed',String(!!air));land.disabled=!!landing;
        if(view!=='walk')return;
        if(landing)help.textContent='正在降落到可步行地面…';
        else if(air)help.textContent=coarse()?'方向键平移 · 长按升降 · 拖动环顾':'WASD 平移 · E / 空格上升 · Q 下降 · F 降落 · 拖动环顾';
        else help.textContent=coarse()?'方向键移动 · 拖动环顾 · 点飞行起飞':'WASD 移动 · 拖动环顾 · 点击画面锁定鼠标 · F 起飞';
    }
    function fly(){
        if(view!=='walk'||air)return;
        air={x:feet.x,y:feet.y,z:camera.position.y};takeoffZ=feet.z+eyeHeight;
        airspace.move(air,0,0,1.6);keys.clear();recordPosition();syncWalk();needsFrame=true;handle.focus({preventScroll:true});
    }
    function descend(){
        if(!air||landing)return;
        const g=airspace.landing(air.x,air.y,air.z);if(!g)return;
        landing={g,cruise:airspace.approach(air,g),phase:0};keys.clear();syncWalk();needsFrame=true;handle.focus({preventScroll:true});
    }
    onFoot.onclick=descend;takeoff.onclick=fly;land.onclick=descend;
    function exitWalk(){if(view==='walk')setView('overview');}
    handle.tabIndex=-1;
    const keys = new Set();
    let lastTime = 0;
    let needsFrame = true;
    controls.addEventListener('change', () => { needsFrame = true; });
    const vector = new THREE.Vector3();

    let fitOverview=true;
    const siteCorners=[];
    // Preserve the approved overview framing independently of the walkable map extent.
    const [xmin,ymin,xmax,ymax]=[-159,-111,177,134.4];
    for(const x of [xmin-9,xmax+9])for(const y of [ymin-8,ymax+8])siteCorners.push(new THREE.Vector3(x,0,-y));
    for(const x of [-175.67,202.23])for(const z of [-157.15,135.99])siteCorners.push(new THREE.Vector3(x,0,z));
    for(const t of data){
        const c=Math.cos(t.angle),s=Math.sin(t.angle);
        for(const x of [-t.width/2,t.width/2])for(const y of [-t.depth/2,t.depth/2])
            siteCorners.push(new THREE.Vector3(t.position[0]+c*x-s*y,t.roof+3,-t.position[1]-s*x-c*y));
    }
    controls.addEventListener('start',()=>{if(view==='overview'||view==='district')fitOverview=false;});
    function frameDistrict(){
        const center=new THREE.Vector3(-118,0,203)
        const dir=new THREE.Vector3(.035,1.52,1).normalize()
        const right=new THREE.Vector3().crossVectors(camera.up,dir).normalize()
        const up=new THREE.Vector3().crossVectors(dir,right)
        const h=Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*.88
        let distance=0
        for(const b of [...context.env.buildings.filter(b=>b.area!=='metro'||b.id==='站厅'),
            {x:0,z:770,w:950,d:200,base:-2,top:36},{x:1110,z:196,w:340,d:540,base:-2,top:16}])for(const i of [-1,1])for(const j of [-1,1])for(const y of [b.base,b.top+24]){
            const p=new THREE.Vector3(b.x+i*b.w/2,y,b.z+j*b.d/2).sub(center)
            distance=Math.max(distance,p.dot(dir)+Math.max(Math.abs(p.dot(right))/camera.aspect,Math.abs(p.dot(up)))/h)
        }
        controls.maxDistance=distance*1.9
        camera.far=Math.max(11500,controls.maxDistance+1000)
        controls.target.copy(center);camera.position.copy(center).addScaledVector(dir,distance)
        camera.updateProjectionMatrix();controls.update()
    }
    function frameSite(){
        const dir=new THREE.Vector3(.52,.90,1).normalize(),right=new THREE.Vector3().crossVectors(camera.up,dir).normalize(),up=new THREE.Vector3().crossVectors(dir,right);
        const pts=siteCorners.map(p=>[p.dot(right),p.dot(up),p.dot(dir)]);
        const h=Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*.88,w=h*camera.aspect;
        function range(d){let l=-Infinity,r=Infinity,b=-Infinity,t=Infinity;
            for(const [x,y,z] of pts){l=Math.max(l,x-(d-z)*w);r=Math.min(r,x+(d-z)*w);b=Math.max(b,y-(d-z)*h);t=Math.min(t,y+(d-z)*h);}
            return {l,r,b,t};}
        let lo=Math.max(...pts.map(p=>p[2]))+1,hi=2400;
        for(let i=0;i<20;i++){const mid=(hi+lo)/2,v=range(mid);if(v.l<=v.r&&v.b<=v.t)hi=mid;else lo=mid;}
        const {l,r,b,t}=range(hi),center=new THREE.Vector3().addScaledVector(right,(l+r)/2).addScaledVector(up,(b+t)/2);
        controls.target.copy(center);camera.position.copy(center).addScaledVector(dir,hi);
        controls.maxDistance=Math.max(870,hi*1.4);camera.far=Math.max(11500,controls.maxDistance+450);camera.updateProjectionMatrix();controls.update();
    }

    let lensNear=camera.near;
    // A close-up preset can be pulled back by kilometres. Keep the depth
    // precision appropriate to the current eye, independent of its preset.
    function fitDepth(){
        const high=Math.max(0,camera.position.y-98)*.27;
        const radius=controls.enabled&&!inspectionId?camera.position.distanceTo(controls.target):0;
        const orbit=Math.min(1.65,Math.max(0,radius-6)*.018);
        const preset=radius>0?Math.min(lensNear,Math.max(.084,radius*.035)):lensNear;
        // Clear space in flight allows a wider depth interval between
        // distant mullions and the walls. Keep the foot and interior lenses.
        const flight=view==='walk'&&air?Math.min(.42,Math.max(0,camera.position.y-5)*.048):0;
        const near=Math.max(preset,Math.min(180,high),orbit,flight);
        if(near!==camera.near){
            camera.near=near;
            camera.updateProjectionMatrix();
        }
    }
    function resize() {
        needsFrame = true;
        const {clientWidth, clientHeight} = stage;
        if (!clientHeight || !clientWidth) return;
        camera.aspect = clientWidth / clientHeight;
        camera.fov = view==='eastLobby'?78 : view==='hall22'?76 : ['lion22','lionFront22','lionSide22'].includes(view)?39 : view === 'floor' ? floorLook.fov : camera.aspect < 1.1 && ['overview','district'].includes(view) ? 72 : 48;
        if(view==='courtPhoto')camera.fov=camera.aspect<.85?36:27;
        if(view==='southBank')camera.fov=Math.min(87,Math.max(33,THREE.MathUtils.radToDeg(2*Math.atan(17.2/(30*camera.aspect)))));
        if(view==='skylineLook')camera.fov=outlookFov(clientWidth,camera.aspect);
        controls.rotateSpeed=view==='skylineLook'?Math.min(.35,camera.fov/70):1;
        if(view==='home')camera.fov=home?.inspecting?inspectionLens():camera.aspect<1.05?79:64;
        camera.near = view==='home'?.036:['walk', 'floor', 'entry', 'returnDetail','plinth','arcade'].includes(view) ? .12 : .85;
        if(eastAngles[view]){
            camera.fov=Math.min(96,Math.max(eastAngles[view],THREE.MathUtils.radToDeg(2*Math.atan(.68/camera.aspect))));
            if(view==='springPlan'||view==='springFront'){
                const width=view==='springPlan'?14.8:7.4;
                camera.fov=Math.min(105,THREE.MathUtils.radToDeg(2*Math.atan(Math.max(view==='springPlan'?.37:.23,width/(camera.position.distanceTo(controls.target)*camera.aspect)))));
            }
            camera.near=.084;
        }
        if(view==='district')camera.near=4;
        if(view==='skylineLook')camera.near=6;
        lensNear=camera.near;
        camera.updateProjectionMatrix();
        renderer.setSize(clientWidth, clientHeight, false);
        if(view==='overview' && fitOverview)frameSite();
        if(view==='district' && fitOverview)frameDistrict();
    }
    function setView(name) {
        if(name==='floor'){activateFloor();return;}
        stopHome();
        keys.clear();
        fitOverview=name==='overview'||name==='district';
        landscape.value=name;
        stage.toggleAttribute('data-landscape',!!landscape.value);
        if(view==='walk' && name!=='walk'){keys.clear();walkPointer=undefined;air=null;landing=null;delete stage.dataset.walkPosition;}
        walkTools.hidden=pad.hidden=name!=='walk';floorTools.hidden=true;
        stage.dataset.roaming=String(name==='walk'); stage.dataset.mode=name;
        showContext();
        view = name;
        stage.dataset.floorView = '';
        stage.dataset.entryView = '';
        if (name !== 'walk' && document.pointerLockElement === handle) document.exitPointerLock();
        controls.enabled = name !== 'walk';
        controls.maxPolarAngle = Math.PI*(eastAngles[name] ? .89 : name==='skylineLook' ? .525 : .495);
        controls.minDistance = eastAngles[name] ? .65 : 5;
        if(name==='xisanqiLook')controls.maxDistance=3550;
        camera.position.fromArray(points[name][0]);
        controls.target.fromArray(points[name][1]);
        camera.lookAt(controls.target);
        controls.update();
        if (name === 'walk') {
            beginWalk(start);syncWalk();handle.focus({preventScroll:true});
        } else {
            stage.dataset.motion='';help.textContent=coarse()?'拖动旋转 · 双指缩放 · 点楼看景':'拖动旋转 · 滚轮缩放 · 点楼看景';
        }
        if(name==='gateModel')help.textContent='东门全景 · 近门花盘五眼涌泉，临街长池一排低喷'
        if(name==='guanxiGate'||name==='bronzeDoor')help.textContent='东门 · 正中为礼仪铜门，走近两侧玻璃门自动对开'
        if(name==='streetJets')help.textContent='临街长池 · 十眼低喷与白石矮墙'
        if(name==='jadeSpring')help.textContent='东门前庭 · 池畔看涌泉'
        if(name==='springPlan'||name==='springFront')help.textContent='从东门看向街面 · 花形涌泉、白石矮墙与临街长池'
        if(name==='springGate')help.textContent='东门前庭 · 隔水望向观玺大门'
        if(name==='gateLobby'||name==='gateCeiling'||name==='concierge')help.textContent='东门内厅 · 拖动环顾，滚轮调整距离'
        if(name==='skylineLook')help.textContent='观玺南沿上空 42 米 · 望远视角 · 沿途远处街区省略';
        if(name==='courtPhoto')help.textContent='下沉水庭 · 从水榭一侧看短桥和两端石径'
        if(name==='southBank')help.textContent='下沉水庭 · 南岸亲水步道与临水平台'
        if(name==='xisanqiLook')help.textContent='西三旗 · 建材城中路沿线　点楼看估高，点地面步行'
        if(name==='xinduLook')help.textContent='新都路口 · 西侧程远大厦，东侧万象汇与新都购物广场'
        if(name==='mixcLook')help.textContent='西三旗万象汇 · 西南转角入口'
        if(name==='jinyuLook')help.textContent='金隅科技园 · 一期在北，二期在南'
        if(name==='mixcFront')help.textContent='西三旗万象汇 · 西南入口与菱格玻璃幕墙'
        if(name==='chengyuanCourt')help.textContent='程远大厦 · 临街前院与南北翼楼（示意）'
        if(name==='chengyuanFront')help.textContent='程远大厦 · 东立面与拱廊'
        if(name==='mapleGateFront')help.textContent='枫丹丽舍 · 东门，门内沿步道可至花园'
        if(name==='bailuFront')help.textContent='白露公馆 · 枫丹丽舍东门北侧白楼，立面及高度为示意'
        if(name==='mapleFront')help.textContent='枫丹丽舍 · 折坡屋顶与弧形窗'
        if(name==='feiliFront')help.textContent='金隅翡丽 · 新都路北侧的山墙与门廊'
        if(name==='feiliLook')help.textContent='新都路北 · 蓝爵堡、翡丽公园与清河四小 · 东段楼高及分界为估算'
        if(name==='lanjueFront')help.textContent='金隅翡丽 · 蓝爵堡南排 · 立面与高度为示意'
        if(name==='streetsLook')help.textContent='新都路口 · 建材城中路双向六车道，中央分隔带宽 6 米'
        if(name==='xinduRoadLook')help.textContent='建材城东路 · 双向四车道，机动车道总宽 16 米，两侧各有 6 米非机动车道'
        if(name==='avenueLook')help.textContent='建材城东路向西 · 主辅路分隔带和人行道各有一排行道树'
        if(name==='feiliGateLook')help.textContent='金隅翡丽 · 浅石墙与铁艺小门　点地面步行'
        if(name==='taoGateLook')help.textContent='富力桃园 C 区 · 灰石柱与黑色栅栏　点地面步行'
        if(name==='gardenGateLook')help.textContent='龙樾海序 · 东侧门廊与景墙　点地面步行'
        if(name==='officeGateLook')help.textContent='金隅科技园 · 一期南侧通透围栏　点地面步行'
        if(name==='planeLook')help.textContent='新都路 · 金隅翡丽门前的法国梧桐'
        if(name==='mapleLook')help.textContent='枫丹丽舍 · 楼排和层数为示意'
        if(name==='makersLook')help.textContent='建材城中路沿线 · 金隅智造工场及周边厂房'
        if(name==='campusLook')help.textContent='西小口路 · 研发园及学校示意'
        if(name==='metroLook')help.textContent='13 号线东小口站 · 规划高架站示意，出入口和区间高度为估算'
        if(name==='northernLook')help.textContent='建材城东路以北 · 硅谷小区、建材城东二里与富力桃园 A、B、C 区'
        if(name==='infillLook')help.textContent='建材城东二里 · 富力桃园幼儿园 · B 区南北两栋板楼'
        if(name==='bendLook')help.textContent='东小口公园 · 从中东路转角沿步道过桥，进入南岸林带'
        if(name==='wireLook')help.textContent='中东路北侧 · 架空线沿街延伸，塔位及弧垂为示意'
        if(name==='forestLook')help.textContent='森林大第 · 南北两区，右侧为规划东小口站'
        if(name==='luxinFront')help.textContent='芦欣家园 · 暖黄色墙身和浅色顶层（示意）'
        if(name==='oneFront')help.textContent='奥森 ONE · 暖灰石材、深窗洞与竖向百叶（示意）'
        if(name==='moonNorthLook')help.textContent='奥海明月北区 · 8 号楼东侧入口（总平估位）'
        if(name==='moonSouthLook')help.textContent='奥海明月南区 · 9、10 号楼之间的入口（总平估位）'
        if(name==='taoAFront')help.textContent='富力桃园 A 区 · 板楼由南至北约 6、11、9 层，东侧两栋塔楼约 20 层'
        if(name==='taoBFront')help.textContent='富力桃园 B 区 · 棕砖、深色百叶和分段入口（示意）'
        if(name==='taoCFront')help.textContent='富力桃园 C 区 · 八栋错排、红棕砖墙和浅色竖框（示意）'
        if(name==='siliconGate')help.textContent='硅谷小区 · 建材城东二里南门（示意）'
        if(name==='siliconFront')help.textContent='硅谷小区 · 黄白墙面和封闭阳台（示意）'
        if(name==='forestFront')help.textContent='森林大第 · 坡屋顶、老虎窗和弧形阳台（示意）'
        if(name==='luxinLook')help.textContent='芦欣家园 · 回迁住宅楼排与估算高度'
        if(name==='hexinLook')help.textContent='贺新公园 · 北临轨道，西邻建材城东侧路，园路及植被示意'
        if(name==='parkLook')help.textContent='东小口城市休闲公园北段 · 沿东小口沟向东北看 · 步道与桥位示意';
        if(name==='keshiLook')help.textContent='工行西侧 · 金隅智造工场科实园区 · 体量示意';
        if(name==='district')help.textContent='点地面步行 · 点地名直达 · 点周边楼栋看高度 · 点观玺看楼层';
        if(!coarse()&&landscape.value)help.textContent='WASD 平移 · '+help.textContent;
        for (const button of document.querySelectorAll('[data-view]')) {
            button.setAttribute('aria-pressed', String(button.dataset.view === name || (!!landscape.value && button.dataset.view === "overview")));
        }
        resize();

    }
    function showContext(onlyId = 0, fullSite = false) {
        if(inspectionId!==onlyId)solar.dirty();
        inspectionId = onlyId;
        stage.dataset.inspection = onlyId ? String(onlyId) : '';
        for (const item of data) {
            modelRoots.get(item.id).visible = onlyId ? item.id === onlyId : true;
        }
        for (const object of contextRoots) object.visible = !onlyId;
        chooseDetail.reset();
    }
    function showElevation(item, face, trigger) {
        if (view === 'walk') setView('overview');
        view = 'facadeInspection';
        controls.enabled = true;
        stage.dataset.floorView = '';
        stage.dataset.entryView = '';
        help.textContent = '拖动旋转 · 滚轮缩放 · 右键平移';
        showContext(item.id);
        stage.dataset.mode='elevation';
        const box = new THREE.Box3().setFromObject(modelRoots.get(item.id));
        const center = box.getCenter(new THREE.Vector3());
        const basis = {
            east: [1, -.18], west: [-1, .18], south: [.16, -1], north: [0, 1],
        }[face];
        const c = Math.cos(item.angle);
        const s = Math.sin(item.angle);
        const direction = new THREE.Vector3(basis[0] * c - basis[1] * s, face==='north' ? .013 : .10, -basis[0] * s - basis[1] * c).normalize();
        const right = new THREE.Vector3().crossVectors(camera.up, direction).normalize();
        const up = new THREE.Vector3().crossVectors(direction, right);
        resize();
        const verticalSpan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * .80;
        const horizontalSpan = verticalSpan * camera.aspect;
        let distance = 32;
        const corner = new THREE.Vector3();
        for (const x of [box.min.x, box.max.x]) {
            for (const y of [box.min.y, box.max.y]) {
                for (const z of [box.min.z, box.max.z]) {
                    corner.set(x, y, z).sub(center);
                    distance = Math.max(distance, corner.dot(direction) + Math.max(
                        Math.abs(corner.dot(right)) / horizontalSpan,
                        Math.abs(corner.dot(up)) / verticalSpan,
                    ));
                }
            }
        }
        camera.position.copy(center).addScaledVector(direction, distance);
        controls.target.copy(center);
        controls.update();
        for (const button of document.querySelectorAll('[data-view]')) button.setAttribute('aria-pressed', 'false');
    }
    function showDetailView(mode, position, target, label, trigger) {
        if (view === 'walk') setView('overview');
        view = mode;stage.dataset.mode=mode;
        showContext(0, true);
        controls.enabled = mode !== 'floor';
        camera.position.fromArray(position);
        controls.target.fromArray(target);
        controls.update();
        if (mode === 'floor') {
            camera.rotation.reorder('YXZ');
            floorLook = {yaw: camera.rotation.y, pitch: camera.rotation.x, fov: 48};
        }
        for (const button of document.querySelectorAll('[data-view], [data-elevation], [data-unit]')) {
            button.setAttribute('aria-pressed', String(button === trigger));
        }
        help.textContent = label + (coarse()?' · 拖动环顾':' · 拖动环顾 · 滚轮缩放');
        resize();
    }
    // The room is a subview of the floor selector, sharing the exterior camera and daylight.
    const flat=document.querySelector('#flat'),room=document.querySelector('#room');
    const facing=document.querySelector('#facing'),enter=document.querySelector('#enter-home'),leave=document.querySelector('#leave-home');
    const homeTower=data.find(t=>t.id===12);
    let hideDecor=()=>{},switches,home,loading,request=0,journey=null,pausedRoom=null;
    const guide=document.querySelector('#guide');
    let seatedEye
    const seat=seatControl(document.querySelector('#seat-control'),handle,()=>{
        cancelGuide();keys.clear();needsFrame=true;
    });
    function cancelGuide(){
        pausedRoom=null;
        if(!journey)return;
        journey=null;delete stage.dataset.destination;
        room.value=stage.dataset.room;
    }
    function travel(key){
        seat.clear();
        cancelGuide();
        if(!guide.checked){lookFrom(home.jump(key));return;}
        const path=home.path(key);
        if(!path){room.value=stage.dataset.room;return;}
        journey={key,path};
        room.value=stage.dataset.destination=key;
        keys.clear();needsFrame=true;handle.focus({preventScroll:true});
    }
    function guideStep(dt){
        const p=home.local(),sign=home.sign();
        let remaining=Math.min(.10,dt)*1.45;
        while(journey.path.length&&remaining>1e-6){
            const q=journey.path[0],dx=(q.x-p.x)*sign,dz=q.z-p.z,d=Math.hypot(dx,dz);
            if(d<.0001){journey.path.shift();continue;}
            const t=Math.min(remaining/d,1);
            if(!home.move(dx*t,dz*t)){
                if(home.sliders.locked(p)){
                    const target=journey.key;
                    cancelGuide();pausedRoom=target;locate();needsFrame=true;return;
                }
                needsFrame=true;break;
            }
            if(t<1)break;
            remaining-=d;
            if(t===1){
                if(Math.hypot(q.x-p.x,q.z-p.z)>.001){cancelGuide();locate();return;}
                journey.path.shift();
            }
        }
        if(!journey.path.length){
            const target=home.destination(journey.key);
            const d=target.yaw-walkYaw;
            const angle=Math.atan2(Math.sin(d),Math.cos(d));
            walkYaw+=angle*(1-Math.exp(-7*dt));
            walkPitch=THREE.MathUtils.damp(walkPitch,target.pitch,7,dt);
            p.pitch=walkPitch;p.yaw=walkYaw;locate();needsFrame=true;
            if(Math.abs(angle)<.009&&Math.abs(target.pitch-walkPitch)<.009)cancelGuide();
            return;
        }
        let target=journey.path[0];
        for(const q of journey.path){
            target=q;
            if(Math.hypot(p.x-q.x,p.z-q.z)>.55)break;
        }
        const angle=Math.atan2((p.x-target.x)*sign,p.z-target.z)-walkYaw;
        walkYaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-6*dt));
        walkPitch=THREE.MathUtils.damp(walkPitch,-.11,5,dt);
        p.pitch=walkPitch;p.yaw=walkYaw;locate();needsFrame=true;
    }
    guide.onchange=()=>{cancelGuide();handle.focus({preventScroll:true});};
    const moving=()=>view==='home'||view==='walk';
    const slideButton=document.querySelector('#slide-control');
    slideButton.onclick=()=>{
        if(view!=='home')return;
        home.sliders.toggle();needsFrame=true;handle.focus({preventScroll:true});
        if(pausedRoom&&guide.checked)travel(pausedRoom);
    };
    function homePanel(inside){
        slideButton.hidden=true;delete stage.dataset.openDoors;
        document.querySelector('#decor-toggle').hidden=!inside;
        document.querySelector('#controls-toggle').hidden=!inside;
        if(!inside){hideDecor();switches?.hide();}
        else switches?.render();
        facing.hidden=inside;guide.parentElement.hidden=!inside;
        enter.hidden=inside||chosen!==12;
        leave.hidden=room.parentElement.hidden=!inside;
        flat.parentElement.hidden=chosen!==12;
    }
    function stopHome(){
        request++;enter.disabled=false;enter.textContent='进入 118㎡ 样板间';
        if(view!=='home')return;
        seat.clear();seatedEye=null;cancelGuide();home.leave();
        keys.clear();walkPointer=undefined;pad.hidden=true;
        delete stage.dataset.room;delete stage.dataset.homePosition;delete stage.dataset.homeWorld;
        delete stage.dataset.apartment;stage.dataset.roaming='false';stage.dataset.motion='';
        homePanel(false);solar.dirty();
    }
    function inspectionLens(){return home.inspecting==='entry'?115:camera.aspect<.9?98:90;}
    function locate(eye=home.local()){
        seatedEye=eye;
        if((stage.dataset.cabinet||'')!==home.inspecting){
            stage.dataset.cabinet=home.inspecting;
            camera.fov=home.inspecting?inspectionLens():camera.aspect<1.05?79:64;
            camera.updateProjectionMatrix();
            switches?.render();
        }
        const p=home.local(),place=home.location();
        if(!seat.active)seat.prompt(home.inspecting||journey?null:d1Seat(p,home.sign(),home.decor,home.furniture.pose));
        camera.position.fromArray(home.position(eye));
        camera.rotation.set(p.pitch,p.yaw,0,'YXZ');
        stage.dataset.homePosition=[p.x,p.z,p.yaw,p.pitch].map(t=>t.toFixed(3)).join(',');
        stage.dataset.homeWorld=camera.position.toArray().map(t=>t.toFixed(3)).join(',');
        if(stage.dataset.room!==place||!journey&&room.value!==place){
            stage.dataset.room=place;if(!journey)room.value=place;
            const label=room.querySelector('[value='+place+']').textContent;
            help.textContent=label+' · 靠近座位按 E 坐下或起身 · '+(coarse()?'方向键移动 · 拖动环顾':'WASD / 方向键移动 · 拖动环顾 · Esc 退出户型');
        }
    }
    function lookFrom(p){
        seat.clear();
        walkPitch=p.pitch;walkYaw=p.yaw;
        keys.clear();walkPointer=undefined;floorPointer=undefined;
        locate();needsFrame=true;handle.focus({preventScroll:true});
    }
    function showApartment(key){
        cancelGuide();
        const pose=home.mount(+flat.value,chosenFloor,key);
        for(const side of ['south','north']){
            const opt=room.querySelector('[value='+side+']');
            opt.textContent=chosenFloor===1?home.rooms[side][0].split(' ')[0]:home.rooms[side][0];
        }
        view='home';stage.dataset.mode='home';stage.dataset.roaming='true';
        stage.dataset.motion='indoor';stage.dataset.apartment=[12,chosenFloor,flat.value].join(':');
        stage.dataset.floorView='';delete stage.dataset.floorEye;
        pad.hidden=false;controls.enabled=false;homePanel(true);
        delete stage.dataset.room;lookFrom(pose);resize();solar.dirty();
    }
    async function enterHome(target){
        if(view!=='floor'||chosen!==12||enter.disabled)return;
        const ticket=++request;
        enter.disabled=true;enter.textContent='加载户型…';
        try{
            if(!home){
                loading??=import('./apartment.js?v=2801').then(mod=>mod.loadApartment({
                    tower:modelRoots.get(12),building:homeTower,renderer,scene,night:water.night,
                    progress:e=>{if(e.total&&enter.disabled)enter.textContent='加载户型 '+Math.round(e.loaded/e.total*100)+'%';}
                })).catch(e=>{loading=null;throw e;});
                const loaded=await loading;
                if(!home){
                    const {installDressing}=await import('./furnishings.js?v=45');
                    home=loaded;
                    const {installControls}=await import('./home-controls.js?v=47');
                    switches=installControls(home,()=>{cancelGuide();keys.clear();needsFrame=true;},id=>{
                        cancelGuide();keys.clear();
                        const pose=home.inspect(id);
                        if(!pose)return false;
                        lookFrom(pose);solar.dirty();return true;
                    });
                    if(query.get('fitout')==='1'){
                        home.decor.set(Object.keys(home.decor.items),false);home.redecorate();
                    }
                    hideDecor=installDressing(home.decor,home.rooms,()=>{
                        seat.clear();cancelGuide();keys.clear();home.redecorate();
                        locate();solar.dirty();needsFrame=true;
                    });
                    const {installChairPreview}=await import('./chair-preview.js?v=45');
                    installChairPreview(home.chairs,hideDecor.refresh);
                    home.furniture.install(hideDecor.refresh,()=>home.sign());
                    for(const [id,[name]] of Object.entries(home.rooms))room.add(new Option(name,id));
                    stage.dataset.homeLoaded='true';
                }
            }
            if(ticket!==request)return;
            const initial=chosenSide==='north'?'study':'living';
            showApartment(Object.hasOwn(home.rooms,target)?target:initial);
            const cabinet=query.get('cabinet');
            if(['entry','coat','wash','tea'].includes(cabinet)){
                const pose=home.inspect(cabinet);
                switches.storage();
                if(pose)lookFrom(pose);
            }
            if(query.get('layout')==='1'&&['living','dining','tv'].includes(target)){
                document.querySelector('#decor-toggle').click();
                document.querySelector('#placement').open=true;
            }
        }catch(err){
            if(ticket===request){
                home?.leave();activateFloor();help.textContent='户型加载失败，请重新点「进入 118㎡ 样板间」。';
                console.error(err);
            }
        }finally{
            if(ticket===request){enter.disabled=false;enter.textContent='进入 118㎡ 样板间';}
        }
    }
    function returnFloor(){
        chosenSide=home.local().z<5.9?'north':'south';
        activateFloor();
    }
    enter.onclick=()=>enterHome();
    leave.onclick=returnFloor;
    room.onchange=()=>travel(room.value);
    flat.onchange=()=>view==='home'?showApartment():activateFloor();

    function showFloor(item, floor, side) {
        const bays = item.floor_bays.filter(bay => bay.floors >= floor);
        const selectedBay=document.querySelector('#a3-flat').value!==''?item.floor_bays[Number(document.querySelector('#a3-flat').value)]:null;
        const bay = item.id===12 ? bays[+flat.value] : selectedBay?.area===80 && bays.includes(selectedBay) ? selectedBay : bays.reduce((best, candidate) => Math.abs(candidate.x) < Math.abs(best.x) ? candidate : best);
        const sign = side === 'north' ? 1 : -1;
        const c = Math.cos(item.angle);
        const s = Math.sin(item.angle);
        const stack=bay[side+'_balcony'];
        const balcony=stack && floor>=stack.floorStart ? stack : null;
        const eyeX=balcony ? balcony.x : bay.x;
        const height = item.base + (floor - 1) * item.floor_height + 1.55 + (balcony ? .21 : 0);
        const outward = balcony && item.id===12 ? bay[side]+sign*.26 : balcony ? balcony.eyeY : bay[side] + sign * 1.64;
        function at(x, y, z) {
            return [item.position[0] + c*x - s*y, z, -item.position[1] - s*x - c*y];
        }
        const position = at(eyeX, outward, height);
        // South frontage can see 100–400 m beyond the balcony. Keep the
        // skyline in frame, also at the top of these buildings.
        const depression=side==='south'&&item.id>=17 ? Math.min(6,(height-1)*.22) : Math.min((height-1)*.6,12);
        const target = at(eyeX, outward + sign*29, height-depression);
        showDetailView('floor', position, target, item.id + '# · ' + floor + ' 层 · 朝' + ((sign>0?'北':'南') + (balcony?(item.id===12&&chosenSide==='north'?' · 窗外花池':' · 阳台'):'')));
        stage.dataset.floorView = [item.id, floor, side, height.toFixed(2), eyeX].join(':');
        stage.dataset.floorEye = JSON.stringify(camera.position.toArray());
        stage.dataset.entryView = '';
    }
    function showEntry(item, entry, trigger) {
        const [x, y, z] = entry.point;
        const [cx, cy, cz] = entry.camera;
        showDetailView('entry', [cx, cz, -cy], [x, z + 1.27, -y],
            (entry.listedUnit == null ? entry.label : item.id + '号楼 · ' + entry.label) + ' · ' + (item.entrance_side === 'north' ? '北侧入户' : '南侧入户'), trigger);
        stage.dataset.entryView = [item.id, entry.unit].join(':');
        stage.dataset.floorView = '';
    }
    for(const item of data)buildingMenu.add(new Option(item.id+' 号楼',item.id));
    function activateFloor(){
        stopHome();homePanel(false);
        if(view==='walk')setView('overview');
        const item=data.find(t=>t.id===chosen);const max=Math.max(...item.floor_bays.map(b=>b.floors));
        if(levelMenu.options.length!==max){levelMenu.replaceChildren();for(let n=1;n<=max;n++)levelMenu.add(new Option(n+' 层',n));}
        chosenFloor=Math.min(Math.max(1,chosenFloor),max);
        buildingMenu.value=String(chosen);levelMenu.value=String(chosenFloor);
        floorTools.hidden=false;walkTools.hidden=pad.hidden=true;
        const menu=document.getElementById('a3-flat'),button=document.getElementById('enter-a3');
        const requested=item.id===Number(query.get('building'))?item.floor_bays.findIndex((v,i)=>v.area===80 && item.entrances[Math.floor(i/2)].unit===Number(query.get('unit'))&&(i%2?'east':'west')===query.get('flat')):-1;
        const old=menu.dataset.building===String(item.id)?menu.value:String(requested);
        menu.dataset.building=String(item.id);
        menu.replaceChildren();
        item.floor_bays.forEach((bay,i)=>{
            if(bay.area!==80||bay.floors<chosenFloor)return;
            const unit=item.entrances[Math.floor(i/2)].unit;
            menu.add(new Option(unit+' 单元'+(i%2?'东户':'西户'),String(i)));
        });
        menu.parentElement.hidden=button.hidden=!menu.options.length;
        if([...menu.options].some(o=>o.value===old))menu.value=old;
        else if(chosen===18 && menu.querySelector('[value="3"]'))menu.value='3';
        menu.onchange=activateFloor;
        button.onclick=()=>{
            const i=Number(menu.value),unit=item.entrances[Math.floor(i/2)].unit;
            location.href='../a3/?'+new URLSearchParams({building:chosen,floor:chosenFloor,unit,flat:i%2?'east':'west',...Object.fromEntries(context.pack())});
        };
        showFloor(item,chosenFloor,chosenSide);
        for(const b of floorTools.querySelectorAll('[data-side]'))b.setAttribute('aria-pressed',String(b.dataset.side===chosenSide));
        document.querySelector('[data-view=floor]').setAttribute('aria-pressed','true');
    }
    buildingMenu.onchange=()=>{chosen=Number(buildingMenu.value);activateFloor();};
    levelMenu.onchange=()=>{chosenFloor=Number(levelMenu.value);if(view==='home')showApartment();else activateFloor();};
    for(const b of floorTools.querySelectorAll('[data-side]'))b.onclick=()=>{chosenSide=b.dataset.side;context.track(false);activateFloor();};
    landscape.onchange=()=>{setView(landscape.value);handle.focus({preventScroll:true});needsFrame=true;};
    for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>setView(b.dataset.view);
    handle.addEventListener('pointerdown', event => {
        lastPointer = [event.clientX, event.clientY];
        if(moving() && event.button===0 && !document.pointerLockElement){
            cancelGuide();lockOnClick=false;walkPointer=event.pointerId;walkGesture=[event.clientX,event.clientY,0];
            handle.setPointerCapture(walkPointer);
        }
        if (view === 'floor' && event.button === 0) {
            floorPointer = event.pointerId;
            handle.setPointerCapture(floorPointer);
        }
    });
    handle.addEventListener('pointermove', event => {
        if(moving() && walkPointer===event.pointerId && !document.pointerLockElement){
            const dx=event.clientX-walkGesture[0],dy=event.clientY-walkGesture[1];
            walkGesture=[event.clientX,event.clientY,walkGesture[2]+Math.abs(dx)+Math.abs(dy)];
            needsFrame=true;walkYaw-=dx*.004;walkPitch=THREE.MathUtils.clamp(walkPitch-dy*.004,-1.45,1.45);
        }
        if (view !== 'floor' || event.pointerId !== floorPointer) return;
        const dx = event.clientX - lastPointer[0];
        const dy = event.clientY - lastPointer[1];
        lastPointer = [event.clientX, event.clientY];
        if(dx||dy)context.track(false);
        const sensitivity=.004*Math.min(1,floorLook.fov/45);
        floorLook.yaw -= dx * sensitivity;
        floorLook.pitch = THREE.MathUtils.clamp(floorLook.pitch - dy * sensitivity, -1.47, 1.47);
        camera.rotation.set(floorLook.pitch, floorLook.yaw, 0, 'YXZ');
        needsFrame = true;
    });
    handle.addEventListener('lostpointercapture', () => { floorPointer = undefined; });
    handle.addEventListener('wheel', event => {
        if (view !== 'floor') return;
        event.preventDefault();
        floorLook.fov = THREE.MathUtils.clamp(floorLook.fov + Math.sign(event.deltaY) * (floorLook.fov<20?1.5:3), 8, 68);
        resize();
    }, {passive:false});
    handle.addEventListener('pointerup', event => {
        if (view === 'floor'||view==='home') return;
        if (event.button !== 0 || !lastPointer || Math.hypot(event.clientX-lastPointer[0], event.clientY-lastPointer[1]) > 5) return;
        if (view === 'walk') {
            lockOnClick=event.pointerType==='mouse' && !document.pointerLockElement && (walkGesture?.[2]??0)<5;
            walkPointer=undefined;
            return;
        }
        const rect = handle.getBoundingClientRect();
        cursor.set((event.clientX-rect.left)/rect.width*2-1, 1-(event.clientY-rect.top)/rect.height*2);
        ray.setFromCamera(cursor, camera);
        const hits = ray.intersectObjects(selectable.filter(group => group.visible), true);
        if(context.picked(ray,hits[0]?.distance))return;
        let group = hits[0]?.object;
        while (group && !selectable.includes(group)) group = group.parent;
        const item = data.find(item => modelRoots.get(item.id) === group);
        if (!item && (view === 'floor' || view === 'entry')) return;
        if(item){chosen=item.id;activateFloor();}
        else if(['district','siliconGate','chengyuanCourt','taoAFront','xisanqiLook','xinduLook','mixcLook','jinyuLook','mapleLook','feiliLook','streetsLook','xinduRoadLook','avenueLook','planeLook','makersLook','campusLook','feiliGateLook','taoGateLook','officeGateLook','gardenGateLook'].includes(view))placeFromMap();
    });
    handle.addEventListener('lostpointercapture',()=>{walkPointer=undefined;});
    for(const b of stage.querySelectorAll('[data-step]')){
        let pointer=null;
        b.addEventListener('pointerdown',e=>{
            if(!moving()||landing||pointer!==null)return;cancelGuide();e.preventDefault();pointer=e.pointerId;
            b.setPointerCapture(pointer);keys.add(b.dataset.step);needsFrame=true;
        });
        for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,e=>{if(e.pointerId===pointer){keys.delete(b.dataset.step);pointer=null;}});
        b.addEventListener('click',e=>{
            if(!air||landing||!['KeyE','KeyQ'].includes(b.dataset.step))return;
            // Keyboard activation or a short tap remains effective between animation frames.
            if(e.detail===0 || (e.detail===1 && !b._held)){airspace.move(air,0,0,b.dataset.step==='KeyE'?1:-1);recordPosition();needsFrame=true;}
        });
        b.addEventListener('pointerdown',()=>{b._held=false;b._since=performance.now();});
        b.addEventListener('pointerup',()=>{b._held=performance.now()-b._since>190;});
    }
    handle.addEventListener('click',()=>{
        if(view!=='walk'||!lockOnClick)return;lockOnClick=false;
        try{handle.requestPointerLock?.()?.catch(()=>{});}catch{}
    });
    document.addEventListener('pointerlockerror',syncWalk);
    document.addEventListener('pointerlockchange',()=>{keys.clear();if(view==='walk')syncWalk();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)keys.clear();});
    const canPan=()=>controls.enabled && Object.hasOwn(points,view) && view!=='walk';
    const translation=new THREE.Vector3();
    // The camera's right axis stays horizontal even in a vertical plan view.
    // Move the pivot with the camera so the next orbit keeps its radius.
    function panOverview(dt){
        const f=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
        const r=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
        if(!f&&!r)return false;
        const span=2*camera.position.distanceTo(controls.target)*Math.tan(camera.fov*Math.PI/360);
        const speed=THREE.MathUtils.clamp(span*.48,3,650)*(keys.has('ShiftLeft')||keys.has('ShiftRight')?2:1);
        const a=controls.getAzimuthalAngle(),c=Math.cos(a),s=Math.sin(a);
        translation.set(c*r-s*f,0,-s*r-c*f).multiplyScalar(speed*Math.min(.09,dt)/Math.hypot(f,r));
        camera.position.add(translation);
        controls.target.add(translation);
        fitOverview=false;
        return true;
    }
    addEventListener('keydown', event => {
        if(view==='home' && event.code==='Escape'){if(seat.active){seat.toggle();return;}if(!document.querySelector('#home-controls').hidden)switches.hide();else if(!document.querySelector('#decor').hidden)hideDecor();else returnFloor();return;}
        if(view==='walk' && event.code==='Escape'){if(!document.pointerLockElement)exitWalk();return;}
        if(event.isComposing||event.target.isContentEditable||event.target.matches?.('input,select,textarea') || event.ctrlKey || event.metaKey || event.altKey)return;
        if(view==='home' && event.code==='KeyE'){event.preventDefault();if(!event.repeat)seat.toggle();return;}
        if(view==='walk' && event.code==='KeyF'){event.preventDefault();if(!event.repeat)(air?descend:fly)();return;}
        if(view==='walk' && air && ['Space','KeyE','KeyQ'].includes(event.code)){if(event.code==='Space' && event.target.closest?.('button'))return;event.preventDefault();keys.add(event.code);needsFrame=true;return;}
        if(view==='walk' && /^(Digit|Numpad)[1-4]$/.test(event.code)){
            event.preventDefault();setSpeed(speeds[Number(event.code.slice(-1))-1]);return;
        }
        if(canPan()&&['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight'].includes(event.code)){
            if(!event.code.startsWith('Shift'))event.preventDefault();
            keys.add(event.code);
            if(!event.repeat&&event.code.startsWith('Key')&&panOverview(1/60))needsFrame=true;
            return;
        }
        if (!moving() || !['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code)) return;
        cancelGuide();event.preventDefault();
        keys.add(event.code);needsFrame=true;
    });
    addEventListener('keyup', event => keys.delete(event.code));
    addEventListener('blur', () => keys.clear());
    document.addEventListener('mousemove', event => {
        if (view !== 'walk' || document.pointerLockElement !== handle) return;
        needsFrame=true;walkYaw -= event.movementX * .002;
        walkPitch = THREE.MathUtils.clamp(walkPitch - event.movementY * .002, -1.50, 1.50);
    });
    function updateWalk(dt) {
        camera.rotation.set(walkPitch, walkYaw, 0, 'YXZ');
        const forward = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'));
        const sideways = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
        if(view==='home'){
            if(home.updateDoors(dt,!!(journey||forward||sideways)))needsFrame=true;
            const action=home.sliders.prompt();
            const caption=action&&pausedRoom?action+'并继续步行':action;
            if(slideButton.textContent!==caption)slideButton.textContent=caption;
            slideButton.hidden=!caption||!!journey||seat.active;
            const doors=home.sliders.opened();
            if(stage.dataset.openDoors!==doors)stage.dataset.openDoors=doors;
            if(journey){guideStep(dt);return;}
            const p=home.local();
            p.pitch=walkPitch;p.yaw=walkYaw;
            if(seat.active){
                const eye=seat.frame(dt,{...p,h:1.55},forward||sideways)
                p.pitch=walkPitch=eye.pitch;p.yaw=walkYaw=eye.yaw;
                locate(eye);if(seat.moving)needsFrame=true;
                return;
            }
            const step=Math.min(.12,dt)*(keys.has('ShiftLeft')||keys.has('ShiftRight')?2.45:1.32)/Math.max(1,Math.hypot(forward,sideways));
            home.move((-Math.sin(walkYaw)*forward+Math.cos(walkYaw)*sideways)*step,
                (-Math.cos(walkYaw)*forward-Math.sin(walkYaw)*sideways)*step);
            locate();return;
        }
        if(air){
            const dtSafe=Math.min(.16,dt),p=air;
            if(landing){
                const {g,cruise}=landing;
                if(landing.phase===0){p.z=Math.min(cruise,p.z+dtSafe*25);if(p.z>=cruise-.01)landing.phase=1;}
                else if(landing.phase===1){const dx=g.x-p.x,dy=g.y-p.y,len=Math.hypot(dx,dy),f=len?Math.min(1,dtSafe*24/len):1;p.x+=dx*f;p.y+=dy*f;if(f===1)landing.phase=2;}
                else{const goal=g.z+eyeHeight;p.z=Math.max(goal,p.z-Math.max(3,Math.min(33,(p.z-goal)*2.1))*dtSafe);
                    if(p.z<=goal+.005){feet=g;air=landing=null;keys.clear();syncWalk();}}
            }else{
                const up=Number(keys.has('KeyE')||keys.has('Space'))-Number(keys.has('KeyQ'));
                const speed=Math.max(4,walkSpeed*1.75)*((keys.has('ShiftLeft')||keys.has('ShiftRight'))?1.65:1);
                const step=dtSafe*speed/Math.max(1,Math.hypot(forward,sideways,up));
                airspace.move(p,(-Math.sin(walkYaw)*forward+Math.cos(walkYaw)*sideways)*step,
                    (Math.cos(walkYaw)*forward+Math.sin(walkYaw)*sideways)*step,up*step);
            }
            camera.position.set(p.x,p.z,-p.y);recordPosition();return;
        }
        if (forward || sideways) {
            const speed=walkSpeed*((keys.has('ShiftLeft')||keys.has('ShiftRight'))?1.65:1);
            const step=Math.min(dt,.16)*speed/Math.hypot(forward,sideways);
            walkGrid.move(feet,(-Math.sin(walkYaw)*forward+Math.cos(walkYaw)*sideways)*step,
                (Math.cos(walkYaw)*forward+Math.sin(walkYaw)*sideways)*step);
            camera.position.x=feet.x; camera.position.z=-feet.y; recordPosition();
        }
        camera.position.y=THREE.MathUtils.damp(camera.position.y,feet.z+eyeHeight,18,Math.min(.16,dt));
    }
    let test;
    function animate(now) {
        const dt = (now - lastTime) / 1000;
        lastTime = now;
        if(keys.size&&canPan()&&panOverview(dt))needsFrame=true;
        const waterMoved=water.advance(now,camera);
        if (!waterMoved && !needsFrame && (view==='home'?!keys.size:view !== 'walk' || (!keys.size && !landing && (air || Math.abs(camera.position.y-feet.z-eyeHeight)<.002)))) return;
        needsFrame = false;
        if (moving()) updateWalk(dt);
        else if (view !== 'floor') controls.update();
        test?.pose?.();
        fitDepth();
        context.frame(view,inspectionId);
        camera.getWorldDirection(vector);
        compass.style.transform = 'rotate(' + (SITE.trueNorthOnPlan*Math.PI/180 - Math.atan2(vector.x, -vector.z)) + 'rad)';
        test?.before?.();
        chooseDetail(camera,inspectionId);
        accentDetail(camera,inspectionId);
        useGI(view,flat.value);
        const closeToGate=Math.hypot(camera.position.x-146,camera.position.y,camera.position.z-3)<85;
        for(const part of entryDetail)part.visible=closeToGate;
        if(updateDoors(camera.position,dt,view==='walk'))needsFrame=true;
        advanceFountain(camera,inspectionId);
        // Shadow casters, apartment cutaways, picking and the reflected
        // camera must never inherit the main camera's visibility mask.
        const local=!inspectionId&&view!=='home'&&!sunlight.shadow.needsUpdate;
        water.reflect(now,camera,local?chooseDetail.reflection:null);
        if(view==='home')home.reflect(camera,seatedEye);
        if(local){
            visibility.cull(camera);
            chooseDetail.mainPass(true);
        }
        try{ renderer.render(scene,camera); }
        finally{
            if(local){
                chooseDetail.mainPass(false);
                visibility.restore();
            }
        }
        test?.after(now);
    }
    const {compareUI}=await import('./gi.js');
    const query=new URLSearchParams(location.search);
    let exterior=null;
    if(!query.has('baseline')){
        status.textContent='正在载入全区光照…';
        try{
            const {installEstate}=await import('./estate.js?v=2403');
            exterior=await installEstate(gltf.scene,stage,renderer);
        } catch(e){console.warn('已回退到实时光照',e);}
    }
    surfaceFinish(gltf.scene,stage);
    const solar=installSunlight({stage,renderer,scene,model:gltf.scene,hemi,sun:sunlight,fill,facades,water,invalidate:()=>{needsFrame=true;}});
    stage.dataset.packedDraws=String(batchScene(gltf.scene,modelRoots,data));
    const features=featureDetail(gltf.scene,coarseIndex);
    const chooseDetail=distanceDetail(gltf.scene,gardenTiles,modelRoots,features);
    const visibility=towerVisibility(modelRoots,data);
    const contextRoots=gltf.scene.children.filter(object=>!selectable.includes(object));
    const ash=gardenTiles.find(t=>t.asset==='ash');
    let tree=null;
    if(ash && parkIndex?.byteLength===3480){
        const geo=new THREE.BufferGeometry();
        for(const [k,v] of Object.entries(ash.b.geometry.attributes))geo.setAttribute(k,v);
        geo.setIndex(new THREE.BufferAttribute(new Uint16Array(parkIndex),1));
        tree={geo,near:ash.levels[1],mid:ash.levels[2],distant:ash.levels[4],mat:ash.b.material};
    }
    const context=surroundings({scene,stage,camera,solar,query,tree,streetTrees,toStreet,
        onChange(){
            if(view!=='walk')return;
            // A layer may have just been restored over a pedestrian or a landing.
            if(air){
                const retry=!!landing;landing=null;
                airspace.move(air,0,0,0);
                if(retry)descend();
            }else if(!walkGrid.place(feet.x,feet.y,feet.z)){
                feet=airspace.landing(feet.x,feet.y,feet.z+eyeHeight);
                camera.position.set(feet.x,feet.z+eyeHeight,-feet.y);
                recordPosition();
            }
        },
        select:name=>{
            if(name!=='demo'){setView(name);return;}
            chosen=10;chosenFloor=4;chosenSide='south';
            activateFloor();
            const menu=document.querySelector('#a3-flat');
            menu.value='1';activateFloor();
            context.track(true);solar.example();
        },
        aim:([x,y,z])=>{
            floorLook.yaw=Math.atan2(-x,-z);floorLook.pitch=Math.asin(y);
            camera.rotation.set(floorLook.pitch,floorLook.yaw,0,'YXZ');
        }
    });
    const verge=context.env.root.getObjectByName('东门 · 缓坡绿地');
    if(verge)verge.material=entryLawn();
    walkGrid=districtGrid(coreGrid,context.env,streetTrees);
    airspace=flightSpace(walkGrid,data,eyeHeight);
    new ResizeObserver(resize).observe(stage);
    const useGI=compareUI(stage,solar,exterior);
    if(query.get('panel')!=='sun'&&query.get('sun')!=='0')document.getElementById('sun-close').click();
    const initial=query.get('view'), inspect=data.find(b=>b.id===Number(query.get('building')));
    if(Object.hasOwn(walkStops,query.get('start')))start=query.get('start');
    if(inspect)chosen=inspect.id;
    if(Number.isInteger(Number(query.get('floor')))&&Number(query.get('floor'))>0)chosenFloor=Number(query.get('floor'));
    chosenSide=query.get('side')==='north'?'north':'south';
    const interior=initial==='home'&&(!inspect||inspect.id===12);
    if(interior)chosen=12;
    if(chosen===12)flat.value=String((query.get('unit')==='2'?0:2)+(query.get('flat')==='west'?0:1));
    setView(interior?'floor':initial==='floor'||Object.hasOwn(points,initial)?initial:'overview');
    if(initial==='walk'&&query.get('motion')==='fly'){
        fly();
        if(start==='northCourt'&&air){
            airspace.move(air,0,0,takeoffZ+16-air.z);
            camera.position.set(air.x,air.z,-air.y);recordPosition();
        }
    }
    if(inspect && ['northElevation','southElevation','eastElevation','westElevation','unitEntry'].includes(initial)){
        if(initial==='unitEntry'){const e=inspect.entrances.find(e=>e.unit===(Number(query.get('unit'))||1));if(e)showEntry(inspect,e);}
        else showElevation(inspect,initial.replace('Elevation',''));
    }
    stage.classList.add('loaded');
    status.hidden = true;
    if(query.has('check')){
        const {setup}=await import('./check.js?v=2603');
        test=setup({camera,controls,renderer,setView,fly,redraw:()=>{needsFrame=true;}});
    }
    renderer.setAnimationLoop(animate);
    document.body.dataset.ready = 'true';
    if(interior)enterHome(query.get('room'));
} catch (error) {
    status.textContent = location.protocol === 'file:' ? '请通过项目的本地 HTTP 服务打开预览。' : '三维模型未能加载。可打开高清鸟瞰查看。';
    console.error(error);
}
