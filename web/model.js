// Distances are AU, radii km, times Julian days. Display sizes are independent.
const TAU = 2 * Math.PI, rad = Math.PI / 180;
const clamp = (x, low = 0, high = 1) => Math.max(low, Math.min(high, x));
const sun = {id:'sun', name:'태양', km:695700, size:43, color:'#ffca56',
  fact:'스스로 빛을 내는 별이에요. 태양이 주는 빛과 열 덕분에 지구에서 살 수 있어요.'};

// Rounded mean radii and orbital periods from https://ssd.jpl.nasa.gov/planets/phys_par.html
// Phase angles are chosen for the illustration, not tied to a date.
const planets = [
  ['mercury','수성',2439.4,.387,88,8,'#bfb4ac',-14,'태양에 가장 가까워요. 지구에서 88일이 지나면 수성은 벌써 한 살을 더 먹어요.'],
  ['venus','금성',6051.8,.723,224.7,12,'#ffc384',153,'두꺼운 구름에 덮여 있어요. 여덟 행성 중 표면이 가장 뜨거워요.'],
  ['earth','지구',6371,1,365.26,16,'#408fff',51,'우리가 사는 푸른 행성이에요. 표면의 약 70%가 물로 덮여 있어요.'],
  ['mars','화성',3389.5,1.524,687,10,'#f47752',-132,'흙에 있는 철이 녹슬어서 붉게 보여요. 아주 큰 화산도 있어요.'],
  ['jupiter','목성',69911,5.203,4332.6,32,'#ecb793',-29,'태양계에서 가장 큰 행성이에요. 커다란 붉은 점은 거대한 폭풍이에요.'],
  ['saturn','토성',58232,9.54,10756,26,'#f5d293',166,'빛나는 고리를 두르고 있어요. 고리는 수많은 얼음과 돌 조각으로 이루어져 있어요.'],
  ['uranus','천왕성',25362,19.19,30687,19,'#89e3e9',-112,'자전축이 크게 기울어져 있어요. 옆으로 누운 채로 태양을 돌아요.'],
  ['neptune','해왕성',24622,30.07,60190,18,'#517dff',21,'태양에서 가장 먼 행성이에요. 태양을 한 바퀴 도는 데 약 165년이 걸려요.']
].map(([id,name,km,au,days,size,color,phase,fact],i)=>({
  id,name,km,au,days,size,color,phase:phase*rad,fact,
  orbit:115+i*61, factor:Math.round(size*sun.km/(sun.size*km))
}));

// NASA/JPL SBDB, solution 75, epoch JD 2439875.5 TDB, J2000 ecliptic.
// https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=1P&full-prec=true
const halley = {id:'halley',name:'핼리 혜성',size:8,color:'#86f4ff',
  fact:'얼음과 먼지로 된 혜성이에요. 약 76년마다 태양 가까이 오고, 행성들과 반대 방향으로 돌아요.',
  epoch:2439875.5, a:17.92863504856923, e:.9679359956953211, q:.5748638313743413,
  inclination:162.1905300439129*rad, node:59.09894720612437*rad,
  peri:112.2414314637764*rad, tp:2446469.9736161467, days:27728.0460879
};
const bodies=[sun,...planets,halley];
const startJD=2444239.5, endJD=2447891.5; // Jan 1 1980 through Dec 31 1989
const dateText=jd=>new Date((Math.floor(jd-.5)+.5-2440587.5)*86400000)
  .toISOString().slice(0,10).replace(/(....)-(..)-(..)/,'$1년 $2월 $3일');

function cometPosition(jd) {
  const {a,e,inclination:i,node,peri,tp,days}=halley;
  const mean=TAU*((jd-tp)/days-Math.round((jd-tp)/days));
  let E=mean<0 ? -Math.PI : Math.PI;
  for(let n=0;n<16;n++){
    const step=(E-e*Math.sin(E)-mean)/(1-e*Math.cos(E));
    E-=step;
    if(Math.abs(step)<1e-12) break;
  }
  const x=a*(Math.cos(E)-e), y=a*Math.sqrt(1-e*e)*Math.sin(E);
  const u=x*Math.cos(peri)-y*Math.sin(peri), v=x*Math.sin(peri)+y*Math.cos(peri);
  return [u*Math.cos(node)-v*Math.cos(i)*Math.sin(node),
          u*Math.sin(node)+v*Math.cos(i)*Math.cos(node), v*Math.sin(i)];
}

// A monotone distance scale keeps Halley's path aligned with each planet's orbit.
function compress(au) {
  let from=0, to=0;
  for(const p of planets){
    if(au<=p.au) return to+(p.orbit-to)*(au-from)/(p.au-from);
    from=p.au; to=p.orbit;
  }
  return to+(au-from)*4;
}
function displayedComet(jd,history){
  const v=cometPosition(jd), r=Math.hypot(...v);
  const distance=history ? 63+450*Math.log1p(r)/Math.log(17.16) : compress(r);
  return v.map(n=>n*distance/r);
}
function position(body,elapsed,jd,history) {
  if(body===sun) return [0,0,0];
  if(body===halley) return displayedComet(history ? jd : halley.tp-430+elapsed,history);
  // Compress the spread of orbital periods so even outer planets visibly move.
  const a=body.phase+TAU*elapsed/(90*Math.pow(body.days/88,.36));
  return [body.orbit*Math.cos(a),body.orbit*Math.sin(a),0];
}
function project([x,y,z],camera){
  const {yaw,pitch}=camera;
  const u=x*Math.cos(yaw)-y*Math.sin(yaw), v=x*Math.sin(yaw)+y*Math.cos(yaw);
  return [u,-v*Math.sin(pitch)-z*Math.cos(pitch),-v*Math.cos(pitch)+z*Math.sin(pitch)];
}
