const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const window=new EventTarget();
const stage=Object.assign(new EventTarget(),{
  style:{}, matches:()=>false, setPointerCapture(){},
  getBoundingClientRect:()=>({left:100,top:50,width:800,height:600})
});
window.matches=()=>false;
const code=['model','camera'].map(n=>fs.readFileSync('web/'+n+'.js','utf8')).join('\n');
const {newCamera,bindCamera}=vm.runInNewContext(code+'\n;({newCamera,bindCamera})',{window});
let cam=newCamera();
bindCamera(stage,()=>cam,()=>{});
const fire=(type,data={},target=stage)=>{
  const e=Object.assign(new Event(type,{cancelable:true}),{button:0,clientX:600,clientY:400},data);
  target.dispatchEvent(e);
  return e.defaultPrevented;
};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
const touch=(type,id,x,y=400)=>fire('pointer'+type,{pointerType:'touch',pointerId:id,clientX:x,clientY:y});
touch('down',1,550);touch('down',2,650);
touch('move',1,500);touch('move',2,700);
near(cam.zoom,2);near(cam.x,-100);near(cam.y,-50);
touch('move',1,550);touch('move',2,650);
near(cam.zoom,1);near(cam.x,0);near(cam.y,0);
touch('cancel',1);touch('up',2);
assert.ok(!fire('wheel',{deltaY:-100}));
assert.ok(fire('wheel',{deltaY:-100,ctrlKey:true}));
near(cam.zoom,Math.E);near(cam.x+100*cam.zoom,100);
fire('wheel',{deltaY:100,ctrlKey:true});near(cam.zoom,1);
fire('gesturestart');
for(const scale of [1.2,1.7,2]) fire('gesturechange',{scale});
fire('wheel',{ctrlKey:true,deltaY:100});
near(cam.zoom,2);near(cam.y,-50);
fire('gesturechange',{scale:.5});near(cam.zoom,.5);
fire('gestureend');
fire('wheel',{ctrlKey:true,deltaY:2000});near(cam.zoom,.35);
fire('wheel',{ctrlKey:true,deltaY:-2000});near(cam.zoom,16);
cam=newCamera();
fire('keydown',{code:'Space'},window);
fire('pointerdown');fire('pointermove',{clientX:677,clientY:380});fire('pointerup');
near(cam.x,77);near(cam.y,-20);near(cam.yaw,0);
fire('keyup',{code:'Space'},window);
fire('pointerdown',{altKey:true});fire('pointermove',{altKey:true,clientX:612,clientY:425});
near(cam.yaw,.084);near(cam.pitch,.715);near(cam.x,77);
fire('blur',{},window);
fire('pointermove',{altKey:true,clientX:890});near(cam.yaw,.084);
console.log('PASS: touch pinch, focal point, ctrl-wheel, WebKit gesture, zoom bounds, pan, orbit and blur');
