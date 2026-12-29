const $=id=>document.getElementById(id);
const stage=$('stage'), canvas=$('scene'), c=canvas.getContext('2d');
let w,h,dpr,dirty=true,last=performance.now(),mode='solar';
function overview(){
  // A view closer to overhead keeps the inner orbits apart on narrow screens.
  return newCamera(stage.clientWidth<650?1.02:.54);
}
const solar={cam:overview(),running:true,elapsed:0};
let state=solar;
const labels=new Map();
let pinned=null,preview=null;
function showInfo(body){
  $('info').hidden=!body;
  for(const [b,el] of labels) el.setAttribute('aria-pressed',String(pinned===b));
  if(!body)return;
  $('name').textContent=body.name;
  $('name').style.color=body.color;
  $('fact').textContent=body.fact;
  $('detail').textContent=bodyDetail(body);
  const right=labels.get(body).getBoundingClientRect().left>w/2;
  $('info').style.left=right?'3%':'auto';
  $('info').style.right=right?'auto':'3%';
}
function bodyDetail(body){
  return body===halley?'1P/Halley · 1968년 기준 근사 궤도예요. 현재 위치와 달라요.':
    body===sun?'태양계의 중심에 있어요.':
    '한 바퀴 도는 시간은 약 '+(body.days<730?Math.round(body.days)+'일':(body.days/365.25).toFixed(1)+'년')+'이에요. 지름을 약 '+body.factor+'배 키웠어요.';
}
function dismiss(){
  pinned=preview=null;
  showInfo(null);
}
for(const body of bodies){
  const el=document.createElement('button');
  el.className='body';
  el.innerHTML='<span>'+body.name+(body.factor?'<small>'+body.factor+'배</small>':'')+'</span>';
  el.setAttribute('aria-label',body.name+'. '+body.fact+' '+bodyDetail(body));

  el.setAttribute('aria-pressed','false');
  if(body===sun||body===halley)el.style.color=body.color;
  const show=()=>{preview=body;showInfo(body)};
  const hide=()=>{if(preview===body){preview=null;showInfo(pinned)}};
  el.onpointerenter=e=>{if(e.pointerType!=='touch' && !e.buttons && !pinned)show()};
  el.onpointerleave=hide;
  el.onfocus=()=>{if(el.matches(':focus-visible'))show()};
  el.onblur=hide;
  el.onclick=()=>{
    if(pinned===body)return dismiss();
    pinned=body;
    showInfo(body);
  };
  stage.append(el);
  labels.set(body,el);
}
$('close').onclick=dismiss;
canvas.onclick=dismiss;
$('guide').onclick=()=>{$('help').showModal()};
function invalidate(){dirty=true;dismiss()}
const resetInput=bindCamera(stage,()=>state.cam,invalidate);
function resetView(){
  state.cam=mode==='history'?newCamera(.8,.09):overview();
  invalidate();
}
$('reset').onclick=resetView;
for(const [key,factor] of [['minus',.8],['plus',1.25]]){
  $(key).onclick=()=>{zoomAt(state.cam,factor);invalidate()};
}
function playback(){
  $('play').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+
    (state.running?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3l15 9-15 9z')+'"/></svg>'+
    (state.running?'일시정지':'재생');
}
$('play').onclick=()=>{
  if(mode==='history' && state.jd>=endJD)state.jd=startJD;
  state.running=!state.running;
  playback();
};
function changeMode(next){
  const previous=mode;
  mode=next;
  const galaxy=mode==='galaxy';
  state=galaxy?flight:mode==='history'?decade:solar;
  $('voyage').hidden=!galaxy;
  for(const id of ['controls','keys'])$(id).hidden=galaxy;
  stage.style.pointerEvents=galaxy?'none':'';
  stage.setAttribute('aria-label',galaxy?'우리 은하와 태양계의 크기 비교':mode==='history'?'1980년대 핼리 혜성의 경로':'태양계의 천체들');
  resetInput();invalidate();
  for(const id of ['note','hint','history','galaxy'])$(id).hidden=mode!=='solar';
  for(const id of ['source','timeline'])$(id).hidden=mode!=='history';
  $('back').hidden=mode==='solar';
  $('title').textContent=galaxy?'우리 은하':mode==='history'?'핼리 혜성의 1980년대':'태양계 여행';
  for(const [body,el] of labels)el.hidden=galaxy || mode==='history' && body!==sun && body!==halley;
  if(!galaxy)playback();
  resize();
  $(mode==='solar'?previous:'back').focus();
}
$('back').onclick=()=>changeMode('solar');
window.addEventListener('keydown',e=>{
  if($('help').open || mode==='galaxy')return;
  if(e.key==='Escape')dismiss();
  if(!e.key.startsWith('Arrow') || e.target.matches('input') || e.metaKey || e.ctrlKey)return;
  e.preventDefault();
  const cam=state.cam;
  cam.yaw+=.12*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));
  cam.pitch=clamp(cam.pitch+.12*((e.key==='ArrowUp')-(e.key==='ArrowDown')),-Math.PI/2,Math.PI/2);
  invalidate();
});
function resize(){
  w=stage.clientWidth;h=stage.clientHeight;
  dpr=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  c.setTransform(dpr,0,0,dpr,0,0);
  const sky=$('sky');
  sky.width=innerWidth*dpr;sky.height=innerHeight*dpr;
  const bg=sky.getContext('2d');
  bg.scale(dpr,dpr);stars(bg,innerWidth,innerHeight);
  dirty=true;
}
new ResizeObserver(resize).observe(stage);
window.addEventListener('resize',resize);

function placeLabels(items){
  const occupied=[];
  for(const item of items){
    const {x,y,r,body}=item,el=labels.get(body),caption=el.firstChild;
    const size=Math.max(40,2*r);
    el.style.width=el.style.height=size+'px';
    el.style.transform='translate('+(x-size/2)+'px,'+(y-size/2)+'px)';
    const hw=body.factor?(w<600?43:50):body===sun?24:46;
    let best=Infinity,lx=x,ly=y;
    const gap=r+(body.id==='saturn'?25:21);
    const options=[[0,gap],[0,-gap],[r+hw+8,0],[-r-hw-8,0]];
    for(const d of [28,56,84,112]){
      for(const side of [0,hw,-hw,2*hw,-2*hw])options.push([side,gap+d],[side,-gap-d]);
    }
    for(const [dx,dy] of options){
      const u=clamp(x+dx,hw,w-hw),v=clamp(y+dy,15,h-15);
      let cost=Math.hypot(x+dx-u,y+dy-v)+.15*Math.hypot(dx,dy);
      for(const other of items){
        if(Math.abs(u-other.x)<hw+other.r && Math.abs(v-other.y)<16+other.r)cost+=120;
      }
      for(const rect of occupied)if(Math.abs(u-rect.u)<hw+rect.hw && Math.abs(v-rect.v)<28)cost+=150;
      if(cost<best){best=cost;lx=u;ly=v}
      if(cost<=gap*.15)break;
    }
    if(x<-r || x>w+r || y<-r || y>h+r) {
      caption.style.visibility='hidden';
    }else{
      caption.style.visibility='';
      caption.style.left=lx-x+size/2+'px';caption.style.top=ly-y+size/2+'px';
      caption.style.transform='translate(-50%,-50%)';
      occupied.push({u:lx,v:ly,hw});
      if(Math.hypot(lx-x,ly-y)>gap+19){
        c.strokeStyle=body.color+'85';c.lineWidth=1;
        c.beginPath();c.moveTo(x,y);c.lineTo(lx,ly);c.stroke();
      }
    }
  }
}
const fullPath=[];
// Sample more often near perihelion, where the comet moves fastest.
for(let i=-300;i<=300;i++){
  const f=i/300;
  fullPath.push(displayedComet(halley.tp+halley.days*.5*f**3,false));
}
function path(points,screen,color,width,dash=[]){
  c.beginPath();
  for(const v of points){
    const [x,y]=screen(v);
    c.lineTo(x,y);
  }
  c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([]);
}
function render(){
  if(mode==='galaxy')return drawGalaxy();
  const cam=state.cam;
  const history=mode==='history';
  const base=history ? Math.min((w-98)/675,(h-130)/410) :
    Math.min((w-68)/1110,(h-82)/(w<650?900:580));
  const scale=Math.max(.1,base)*cam.zoom;
  const center={x:w*(history ? .64 : .5)+cam.x,y:h*(history ? .64 : .5)+cam.y};
  const screen=v=>{
    const [x,y,z]=project(v,cam);
    return [center.x+x*scale,center.y+y*scale,z];
  };
  c.clearRect(0,0,w,h);
  if(history)drawHistory(screen,state.jd);
  else {
    for(const p of planets){
      c.beginPath();
      c.ellipse(center.x,center.y,p.orbit*scale,p.orbit*scale*Math.abs(Math.sin(cam.pitch)),0,0,TAU);
      c.strokeStyle='#a3c8ff57';c.lineWidth=1.15;c.stroke();
    }
    path(fullPath,screen,'#79e0f597',1.6,[6,7]);
  }
  const items=(history?[sun,halley]:bodies).map(body=>{
    const [x,y,z]=screen(position(body,state.elapsed,state.jd,history));
    return {body,x,y,z,r:body.size*scale};
  });
  placeLabels(items);
  items.sort((a,b)=>a.z-b.z).forEach((p,i)=>{
    labels.get(p.body).style.zIndex=i+1;
    paintBody(c,p,center);
  });
  $('zoom').textContent=Math.round(cam.zoom*100)+'%';
}
function frame(now){
  const dt=clamp((now-last)/1000,0,.1);
  last=now;
  if(state.running&&!$('help').open){
    if(mode==='galaxy')advanceFlight(dt);
    else if(mode==='history'){
      state.jd=Math.min(endJD,state.jd+dt*60);
      if(state.jd>=endJD){state.running=false;playback()}
    }else state.elapsed+=dt*6;
    dirty=true;
  }
  if(dirty){render();dirty=false}
  requestAnimationFrame(frame);
}
resize();playback();requestAnimationFrame(frame);
