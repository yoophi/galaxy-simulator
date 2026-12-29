const decade={running:true,jd:startJD,cam:newCamera(.8,.09)};
const route=[];
for(let day=startJD;day<=endJD;day+=2)route.push(displayedComet(day,true));
function drawHistory(screen,day){
  path(route,screen,'#93e9fb96',2,[6,6]);
  const past=route.slice(0,1+Math.floor((day-startJD)/2));
  past.push(displayedComet(day,true));
  c.save();
  c.shadowColor='#51dcff';c.shadowBlur=10;
  path(past,screen,'#8df6ff',3);
  c.restore();
  c.font='bold 17px system-ui';
  for(const year of [1980,1983,1985,1987,1989]){
    const jd=year===1989?endJD:Date.UTC(year,0,1)/86400000+2440587.5;
    const [x,y]=screen(displayedComet(jd,true));
    disk(c,x,y,4,'#b3ecff');
    c.fillStyle='#bedbee';
    c.textAlign=year<=1985?'left':'right';
    c.fillText(year+'년',x+(year<=1985?10:-10),y-9);
  }
  $('date').textContent=dateText(day);
  $('day').value=Math.floor(day-startJD);
  $('day').setAttribute('aria-valuetext',dateText(day));
  $('distance').textContent='태양까지 '+Math.hypot(...cometPosition(day)).toFixed(2)+' AU';
}
function seek(jd){
  decade.jd=jd;decade.running=false;
  playback();invalidate();
}
$('near').onclick=()=>seek(halley.tp);
$('day').oninput=e=>seek(startJD+Number(e.target.value));
$('history').onclick=()=>{
  decade.jd=startJD;decade.running=true;
  decade.cam=newCamera(.8,.09);
  changeMode('history');
};
