const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const model = vm.runInNewContext(fs.readFileSync('web/model.js','utf8') +
  '\n;({planets,halley,sun,position,project,cometPosition,startJD,endJD,dateText,compress})');
const {planets,halley:h,sun,position,project,cometPosition,startJD,endJD,dateText,compress}=model;
const near = (x,y)=>assert.ok(Math.abs(x-y)<1e-6, x+' != '+y);
assert.equal(planets.length,8);
for(const p of planets){
  assert.equal(p.factor,Math.round(p.size*sun.km/p.km/sun.size));
  near(compress(p.au),p.orbit);
  const v=position(p,1);
  assert.notDeepEqual(v,position(p,0));
  near(Math.hypot(...v),p.orbit);
  near(Math.hypot(...project(v,{yaw:.9,pitch:.4})),p.orbit);
}
assert.equal(dateText(startJD),'1980년 01월 01일');
assert.equal(dateText(endJD),'1989년 12월 31일');
near(Math.hypot(...cometPosition(h.tp)),h.q);
near(Math.hypot(...cometPosition(h.tp+h.days/2)),2*h.a-h.q);
near(360*((h.epoch-h.tp)/h.days+1),274.3823371366792);
const [x,y]=cometPosition(h.tp), [u,v]=cometPosition(h.tp+1);
assert.ok(x*v-y*u<0,'retrograde orbit');
for(let d=startJD;d<=endJD;d++){
  const r=Math.hypot(...cometPosition(d));
  assert.ok(r>=h.q-1e-8 && r<16.16);
}
console.log('PASS: eight planets, projection, Halley epoch, apsides, direction and 3653 dates');
