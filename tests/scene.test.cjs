// Run the real script order and event handlers with a minimal DOM/Canvas double.
const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs');
const html=fs.readFileSync('web/index.html','utf8');
const draws=[];
const gradient={addColorStop(){}};
const ctx=new Proxy({
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
  drawImage(image,...args){assert.ok(image && args.every(Number.isFinite));draws.push(args)},
  ellipse(x,y,a,b){assert.ok(a>=0 && b>=0)},
  arc(x,y,r){assert.ok(r>=0)}
},{get:(o,k)=>o[k]??(()=>{})});
class Element extends EventTarget{
  constructor(){super();this.style={};this.firstChild={style:{}};this.clientWidth=1200;this.clientHeight=650}
  getContext(){ctx.canvas=this;return ctx}
  setAttribute(k,v){this[k]=v}
  append(){}
  matches(q){return q===':focus-visible'}
  getBoundingClientRect(){return {left:0,top:0,width:1200,height:650}}
  focus(){}
  showModal(){this.open=true}
}
const els=Object.fromEntries([...html.matchAll(/id="(.*?)"/g)].map(m=>[m[1],new Element()]));
const env=vm.createContext({
  document:{createElement:()=>new Element(),getElementById:id=>els[id]},
  window:new Element(),performance:{now:()=>0},innerWidth:1200,innerHeight:850,
  ResizeObserver:class{observe(){}},requestAnimationFrame:f=>env.frameCallback=f,
  matchMedia:()=>({matches:false})
});
const run=script=>vm.runInContext(script,env);
for(const [,file] of html.matchAll(/<script src="(.*?)"/g)) run(fs.readFileSync('web/'+file,'utf8'));
const tick=ms=>env.frameCallback(ms);
tick(16);
assert.equal(draws.length,9);
const earth=run('labels.get(planets[2])');
earth.onpointerenter({pointerType:'mouse'});
assert.equal(els.name.textContent,'지구');
earth.onpointerleave();
assert.equal(els.info.hidden,true);
earth.onfocus();assert.equal(els.info.hidden,false);
earth.onblur();earth.onclick();assert.equal(els.name.textContent,'지구');
els.close.onclick();assert.equal(els.info.hidden,true);
els.play.onclick();
const frozen=run('state.elapsed');
tick(50);assert.equal(run('state.elapsed'),frozen);
els.plus.onclick();tick(60);assert.equal(els.zoom.textContent,'125%');
els.reset.onclick();els.play.onclick();tick(100);
assert.ok(run('state.elapsed')>frozen);
assert.equal(els.zoom.textContent,'100%');
console.log('PASS: script loading, rendering, hover, focus, tap, pause, zoom and reset');
els.play.onclick();
els.plus.onclick();
const before=run('JSON.stringify(solar)');
els.history.onclick();tick(200);
assert.equal(run('mode'),'history');assert.match(els.date.textContent,/1980년/);
assert.ok(run('state.jd>startJD'));
els.near.onclick();tick(300);
assert.match(els.date.textContent,/1986년 02월/);assert.match(els.distance.textContent,/0.57 AU/);
els.day.oninput({target:{value:'3652'}});tick(500);
assert.equal(els.date.textContent,'1989년 12월 31일');
els.play.onclick();tick(600);assert.match(els.date.textContent,/1980년/);
els.back.onclick();tick(650);
assert.equal(run('JSON.stringify(solar)'),before);
console.log('PASS: 1980s playback, perihelion shortcut, date slider, replay and restoring the paused camera');
els.galaxy.onclick();tick(750);
assert.equal(run('mode'),'galaxy');
assert.ok(run('flight.progress>0'));
els.fly.onclick();const held=run('flight.progress');
tick(850);assert.equal(run('flight.progress'),held);
els.fly.onclick();
for(let i=1;i<=80;i++)tick(850+100*i);
assert.equal(run('flight.progress'),1);
assert.equal(els.factor.textContent,'약 1억 배');
assert.ok(run('galaxyRatio>1e8 && galaxyRatio<1.1e8'));
els.fly.onclick();tick(9000);assert.ok(run('flight.progress<1'));
els.span.oninput({target:{value:'350'}});tick(9100);
assert.equal(run('flight.progress'),.35);
els.back.onclick();tick(9200);
assert.equal(run('JSON.stringify(solar)'),before);
console.log('PASS: galaxy transition, pause, finish, scale ratio, return flight, slider, camera restoration');
for(const width of [360,390,768,1366]){
  els.stage.clientWidth=width;
  els.stage.clientHeight=width<600?365:520;
  run('resize();resetView();render()');
  const boxes=run(`[...labels.values()].map(el=>{
    const [x,y]=el.style.transform.match(/-?[.0-9]+/g).map(Number);
    return [x+parseFloat(el.firstChild.style.left),y+parseFloat(el.firstChild.style.top),el.firstChild.style.visibility]
  })`);
  for(const [x,y,visibility] of boxes){
    assert.equal(visibility,'');
    assert.ok(x>0 && x<width && y>0 && y<els.stage.clientHeight);
  }
  for(const [x,y] of boxes)assert.equal(boxes.filter(([u,v])=>Math.abs(x-u)<60 && Math.abs(y-v)<25).length,1);
}
console.log('PASS: visible and separated overview labels at four viewport sizes');
