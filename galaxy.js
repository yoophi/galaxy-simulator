// The reference span is Neptune's orbit, not the heliopause or Oort cloud.
// NASA: https://imagine.gsfc.nasa.gov/science/featured_science/milkyway/
const galaxyRatio=100000*63241/(2*planets.at(-1).au);
const flight={progress:0,running:false,direction:1,from:0,time:0};
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const starRandom=rng(612);
const streams=Array.from({length:620},()=>({
  angle:starRandom()*TAU,depth:starRandom(),size:.35+starRandom()**4*1.7
}));
let spiral,snapshot;
function makeSpiral(){
  const g=layer(1600),rand=rng(310);
  const normal=()=>rand()+rand()+rand()-1.5;
  g.translate(800,800);
  g.globalCompositeOperation='lighter';
  glow(g,0,0,790,[[0,'#fff2c660'],[.32,'#6b86e333'],[.74,'#4268c313'],[1,'#2e468600']]);
  const haze=['#497cea','#ab9aff','#f492b9','#ffcb88'].map(color=>{
    const puff=layer(96);
    glow(puff,48,48,48,[[0,color+'af'],[.45,color+'58'],[1,color+'00']]);
    return puff.canvas;
  });
  // Clusters scatter around four logarithmic arms. Project the finished disc
  // once per frame rather than recomputing the star field on every zoom.
  for(let i=0;i<6800;i++){
    const arm=i%4,r=.125+rand()*.87;
    const a=arm*Math.PI/2+3.8*Math.log(r/.52)-.43+.13*Math.sin(22*r+arm)+normal()*.24;
    const x=740*r*Math.cos(a)+normal()*27,y=740*r*Math.sin(a)+normal()*27;
    const width=18+70*rand();
    g.globalAlpha=(.05+.22*rand())*clamp((1-r)*4);
    const tint=r<.24?3:rand()<.06?2:rand()<.64?0:1;
    g.drawImage(haze[tint],x-width/2,y-width/2,width,width);
    for(let j=0;j<13;j++){
      const sx=x+normal()*width,sy=y+normal()*width;
      g.globalAlpha=(.18+.8*rand())*clamp((1-r)*4);
      const size=.6+rand()**4*2.1;
      g.fillStyle=['#7bacff','#ffd7a6','#c3daff','#fefafb'][j%4];
      g.fillRect(sx,sy,size,size);
    }
  }
  g.globalAlpha=1;
  g.save();g.rotate(-.34);g.scale(1,.57);
  glow(g,0,0,343,[[0,'white'],[.15,'#ffe9aa'],[.46,'#ffb466a9'],[1,'#ffb05d00']]);
  g.restore();
  glow(g,0,0,190,[[0,'white'],[.3,'#ffe0ad'],[1,'#ff996600']]);
  for(let i=0;i<30000;i++){
    const r=rand()**2*710,a=rand()*TAU;
    g.globalAlpha=.1+rand()*.55;
    g.fillStyle=r<270?'#ffd7ae':'#7da0d8';
    g.fillRect(r*Math.cos(a),r*Math.sin(a),1.6,1.6);
  }
  g.globalAlpha=1;
  return g.canvas;
}
function flightLabel(){
  $('fly').textContent=flight.running?'일시정지':flight.progress>=1?'태양계까지 확대':
    flight.progress<=0?'우리 은하까지 축소':'계속 보기';
}
function startFlight(direction){
  flight.direction=direction;
  flight.from=flight.progress;
  flight.time=0;
  flight.running=true;
  flightLabel();
}
$('galaxy').onclick=()=>{
  snapshot=layer(canvas.width,canvas.height);
  snapshot.drawImage(canvas,0,0);
  if(!spiral)spiral=makeSpiral();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  flight.progress=reduced?1:0;
  flight.running=false;
  changeMode('galaxy');
  if(!reduced)startFlight(1);
  flightLabel();
};
$('fly').onclick=()=>{
  if(flight.running)flight.running=false;
  else startFlight(flight.progress===1?-1:flight.progress===0?1:flight.direction);
  flightLabel();dirty=true;
};
$('span').oninput=e=>{
  flight.running=false;
  flight.progress=Number(e.target.value)/1000;
  flightLabel();dirty=true;
};
function advanceFlight(dt){
  flight.time+=dt;
  const destination=flight.direction===1?1:0;
  const duration=1+6.6*Math.abs(destination-flight.from);
  const t=clamp(flight.time/duration);
  flight.progress=flight.from+(destination-flight.from)*smooth(t);
  if(t>=1){
    flight.progress=destination;flight.running=false;flightLabel();
  }
}
function drawGalaxy(){
  c.clearRect(0,0,w,h);
  const p=flight.progress, ratio=galaxyRatio**p;
  const size=Math.min(w*.83,h*1.32);
  const solarRadius=size/2/ratio,galacticRadius=solarRadius*galaxyRatio;
  const reveal=smooth((p-.77)/.23);
  const tilt=.57+.09*reveal,angle=-.49+.32*reveal;
  const offsetX=.52*Math.cos(-.43),offsetY=.52*Math.sin(-.43)*tilt;
  const dx=offsetX*Math.cos(angle)-offsetY*Math.sin(angle);
  const dy=offsetX*Math.sin(angle)+offsetY*Math.cos(angle);
  const x=w/2+dx*size/2*reveal,y=h/2+dy*size/2*reveal;
  const intensity=flight.running?Math.sin(p*Math.PI):0;
  c.save();
  c.globalCompositeOperation='lighter';
  if(p>.74){
    c.save();
    c.globalAlpha=smooth((p-.74)/.17);
    c.translate(x-dx*galacticRadius,y-dy*galacticRadius);
    c.rotate(angle);c.scale(1,tilt);
    const extent=galacticRadius*800/740;
    c.drawImage(spiral,-extent,-extent,extent*2,extent*2);
    c.restore();
  }
  // Streaks contract toward our Sun on the outward flight and stretch on return.
  c.globalAlpha=smooth(p*14)*(1-reveal);
  if(c.globalAlpha>.001){
    glow(c,x,y,Math.max(w,h)*.65,[[0,'#528cff26'],[.5,'#5752ca14'],[1,'#53319c00']]);
    for(const star of streams){
      const d=(star.depth+10-7*p)%1;
      const r=10+d*d*Math.hypot(w,h)*.65;
      const theta=star.angle+p*.56;
      const u=Math.cos(theta),v=Math.sin(theta);
      const len=1+intensity**2*r*.21*star.size;
      c.lineWidth=star.size;
      c.strokeStyle='rgba(174,213,255,'+(.76*Math.sin(Math.PI*d))+')';
      c.beginPath();c.moveTo(x+u*r,y+v*r);c.lineTo(x+u*(r+len),y+v*(r+len));c.stroke();
    }
  }
  c.globalAlpha=1;
  if(p<.3){
    c.globalAlpha=1-smooth(p/.24);
    const sw=w/ratio,sh=h/ratio;
    c.drawImage(snapshot.canvas,x-sw/2,y-sh/2,sw,sh);
  }
  c.globalAlpha=smooth(p/.12);
  glow(c,x,y,24+intensity*48,[[0,'#fffbd5'],[.09,'#ffca61cc'],[.38,'#ff9c2448'],[1,'#ffa53500']]);
  disk(c,x,y,3.4,'#fff8ba');
  c.restore();
  if(p>.08){
    c.save();
    c.globalAlpha=smooth((p-.08)/.09);
    c.strokeStyle='#ffe19a';c.lineWidth=2;
    c.beginPath();c.arc(x,y,Math.max(14,solarRadius+6),0,TAU);c.stroke();
    const left=x>w-155,sign=left?-1:1;
    c.beginPath();c.moveTo(x+sign*11,y+10);c.lineTo(x+sign*32,y+41);c.lineTo(x+sign*48,y+41);c.stroke();
    c.textAlign=left?'right':'left';
    c.fillStyle='#ffdf91';c.font='bold 19px system-ui';
    c.shadowBlur=6;c.shadowColor='#000';
    c.fillText('우리 태양계',x+sign*54,y+48);
    c.restore();
  }
  const label=ratio<10000?Math.round(ratio).toLocaleString('ko-KR')+'배':
    ratio<1e8?Math.floor(ratio/10000).toLocaleString('ko-KR')+'만 배':'약 1억 배';
  $('factor').textContent=label;
  $('span').value=Math.round(p*1000);
  $('span').setAttribute('aria-valuetext',label);
  $('compare').textContent=p>.98?'은하 지름을 100m로 줄이면 해왕성 궤도는 지름이 약 0.001mm예요.':
    '기준 길이 안에 해왕성 궤도 지름이 몇 개 들어가는지 보세요.';
}
