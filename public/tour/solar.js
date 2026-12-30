// NOAA/Meeus apparent solar longitude and equation of time. Civil inputs are Asia/Shanghai (UTC+8).
export const SITE = Object.freeze({latitude:40.0567, longitude:116.3706, trueNorthOnPlan:5.9873, offsetMinutes:480});
const R=Math.PI/180, D=1/R, day=86400000, mod=(x,n)=>(x%n+n)%n;
export const beijingDate=(ms=Date.now())=>new Date(ms+8*3600000).toISOString().slice(0,10);
export const clockTime=m=>{const t=mod(Math.round(m),1440);return [Math.floor(t/60),t%60].map(v=>String(v).padStart(2,'0')).join(':');};
export function validDate(s){return /^20\d\d-\d\d-\d\d$/.test(s||'') && Number.isFinite(Date.parse(s+'T00:00:00Z')) && new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;}
function ephemeris(ms){
 const T=(ms/day+2440587.5-2451545)/36525,L=mod(280.46646+T*(36000.76983+.0003032*T),360),M=(357.52911+T*(35999.05029-.0001537*T))*R,e=.016708634-T*(.000042037+.0000001267*T);
 const C=Math.sin(M)*(1.914602-T*(.004817+.000014*T))+Math.sin(2*M)*(.019993-.000101*T)+.000289*Math.sin(3*M);
 const O=(125.04-1934.136*T)*R, lambda=L+C-.00569-.00478*Math.sin(O);
 const ob=(23+(26+(21.448-T*(46.815+T*(.00059-T*.001813)))/60)/60+.00256*Math.cos(O))*R;
 const y=Math.tan(ob/2)**2,l=L*R;
 const eq=4*D*(y*Math.sin(2*l)-2*e*Math.sin(M)+4*e*y*Math.sin(M)*Math.cos(2*l)-.5*y*y*Math.sin(4*l)-1.25*e*e*Math.sin(2*M));
 return {lambda:mod(lambda,360),decl:Math.asin(Math.sin(ob)*Math.sin(lambda*R)),eq};
}
export function solarPosition(date,minutes,site=SITE){
 const ms=Date.parse(date+'T00:00:00Z')+(minutes-site.offsetMinutes)*60000;
 const {decl,eq}=ephemeris(ms),lat=site.latitude*R;
 const ha=(mod(minutes+eq+4*site.longitude-site.offsetMinutes,1440)/4-180)*R;
 const el=Math.asin(Math.max(-1,Math.min(1,Math.sin(lat)*Math.sin(decl)+Math.cos(lat)*Math.cos(decl)*Math.cos(ha))));
 const az=mod(Math.atan2(Math.sin(ha),Math.cos(ha)*Math.sin(lat)-Math.tan(decl)*Math.cos(lat))*D+180,360);
 const a=(az+site.trueNorthOnPlan)*R,c=Math.cos(el);
 return {height:el*D,azimuth:az,hourAngle:ha*D,vector:[Math.sin(a)*c,Math.sin(el),-Math.cos(a)*c]};
}
function root(lo,hi,f){const rising=f(hi)>f(lo);for(let k=0;k<34;k++){const mid=(lo+hi)/2;if((f(mid)<0)===rising)lo=mid;else hi=mid;}return (lo+hi)/2;}
export function dayEvents(date){
 const noon=root(500,900,m=>solarPosition(date,m).hourAngle);
 const f=m=>solarPosition(date,m).height+.833;
 return {rise:root(0,noon,f),noon,set:root(noon,1440,f)};
}
const seasonCache=new Map();
export function seasonDates(year){
 if(!seasonCache.has(year))seasonCache.set(year,[2,5,8,11].map((month,i)=>{
  // Two spring crossings are within the low-order approximation's error of Beijing midnight.
  // These civil dates were checked against Swiss Ephemeris (Moshier), see check_solar_terms.py.
  if(i===0&&(year===2051||year===2084))return year+'-03-20';
  const f=ms=>mod(ephemeris(ms).lambda-i*90+180,360)-180;
  return beijingDate(root(Date.UTC(year,month,18),Date.UTC(year,month,25),f));
 }));return seasonCache.get(year);
}
export const directionName=az=>['北','东北','东','东南','南','西南','西','西北'][Math.round(az/45)%8];
