function newCamera(pitch=.54,yaw=0){
  return {yaw,pitch,x:0,y:0,zoom:1};
}

// x,y are screen pixels relative to stage center. Keep the point under the
// fingers fixed even after a previous pan, including at the zoom limits.
function zoomAt(cam,ratio,x=0,y=0){
  if(!Number.isFinite(ratio)||ratio<=0) return;
  const next=clamp(cam.zoom*ratio,.35,16);
  cam.x=x+(cam.x-x)*next/cam.zoom;
  cam.y=y+(cam.y-y)*next/cam.zoom;
  cam.zoom=next;
}

function bindCamera(stage,getCamera,invalidate){
  const pointers=new Map();
  let space=false,option=false,gesture=null,dragged=false;
  function reset(){
    pointers.clear();
    space=option=false;
    gesture=null;
    stage.style.cursor='';
  }
  function cursor(){
    stage.style.cursor=space||option ? pointers.size?'grabbing':'grab' : '';
  }
  function key(e){
    if(e.code==='Space'){
      if(e.type==='keydown' && !e.repeat) dragged=false;
      space=e.type==='keydown';
      if(!e.target.matches('button,input,a,summary') || (!space && dragged)) e.preventDefault();
    }
    option=e.altKey;
    cursor();
  }
  window.addEventListener('keydown',key);
  window.addEventListener('keyup',key);
  window.addEventListener('blur',reset);
  function point(e){
    const r=stage.getBoundingClientRect();
    return {
      x:Number.isFinite(e.clientX)?e.clientX-r.left-r.width/2:0,
      y:Number.isFinite(e.clientY)?e.clientY-r.top-r.height/2:0
    };
  }
  function pair(){
    const [a,b]=pointers.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};
  }
  stage.addEventListener('pointerdown',e=>{
    if(e.button!==0 || pointers.size>=2) return;
    if(!pointers.size) dragged=false;
    if(!space && !e.altKey && e.pointerType!=='touch') return;
    pointers.set(e.pointerId,point(e));
    // Keep the original pointer target so a tap on a planet remains a click.
    e.target.setPointerCapture(e.pointerId);
    if(pointers.size===2) dragged=true;
    cursor();
  });
  stage.addEventListener('pointermove',e=>{
    const old=pointers.get(e.pointerId);
    if(!old) return;
    const cam=getCamera(),p=point(e),dx=p.x-old.x,dy=p.y-old.y;
    if(pointers.size===2){
      const a=pair();
      pointers.set(e.pointerId,p);
      const b=pair();
      if(a.d>0 && b.d>0) zoomAt(cam,b.d/a.d,a.x,a.y);
      cam.x+=b.x-a.x;
      cam.y+=b.y-a.y;
    }else{
      if(!dragged && Math.hypot(dx,dy)<3) return;
      pointers.set(e.pointerId,p);
      if(space || e.pointerType==='touch'){
        cam.x+=dx;
        cam.y+=dy;
      }else if(e.altKey){
        cam.yaw+=dx*.007;
        cam.pitch=clamp(cam.pitch+dy*.007,-Math.PI/2,Math.PI/2);
      }else return;
    }
    dragged=true;
    invalidate();
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    stage.addEventListener(type,e=>{pointers.delete(e.pointerId);cursor()});
  }
  stage.addEventListener('click',e=>{
    if(dragged && e.detail!==0){
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },true);
  // Chromium and Firefox send control-wheel for a trackpad pinch.
  stage.addEventListener('wheel',e=>{
    if(!e.ctrlKey) return;
    e.preventDefault();
    if(gesture || pointers.size>=2) return;
    const p=point(e);
    const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?stage.clientHeight:1);
    zoomAt(getCamera(),Math.exp(-pixels*.01),p.x,p.y);
    invalidate();
  },{passive:false});
  // WebKit sends cumulative gesture scales. Ignore duplicate touch streams.
  for(const type of ['gesturestart','gesturechange','gestureend']){
    stage.addEventListener(type,e=>{
      e.preventDefault();
      if(type==='gestureend'){gesture=null;return}
      if(pointers.size>=2) return;
      if(type==='gesturestart'){
        gesture={...point(e),scale:1};
      }else if(gesture && e.scale>0){
        zoomAt(getCamera(),e.scale/gesture.scale,gesture.x,gesture.y);
        gesture.scale=e.scale;
        invalidate();
      }
    },{passive:false});
  }
  return reset;
}
