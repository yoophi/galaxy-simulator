// All textures are generated locally and cached. No network or image files.
function layer(w,h=w){
  const el=document.createElement('canvas');
  el.width=w;el.height=h;
  return el.getContext('2d');
}
function rng(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
const randomNoise=rng(29);
const field=Float32Array.from({length:65536},randomNoise);
function noise(x,y){
  const a=Math.floor(x), b=Math.floor(y);
  const u=x-a,v=y-b, i=(a&255)+((b&255)<<8);
  return (field[i]*(1-u)+field[(i+1)&65535]*u)*(1-v)
    +(field[(i+256)&65535]*(1-u)+field[(i+257)&65535]*u)*v;
}
function cloud(x,y){
  return noise(x,y)*.48+noise(x*2,y*2)*.27+noise(x*5,y*5)*.15+noise(x*13,y*13)*.1;
}
function disk(c,x,y,r,color){
  c.fillStyle=color;
  c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function glow(c,x,y,r,colors){
  const light=c.createRadialGradient(x,y,0,x,y,r);
  for(const [stop,color] of colors) light.addColorStop(stop,color);
  c.fillStyle=light;
  c.fillRect(x-r,y-r,2*r,2*r);
}
function stars(c,w,h){
  const rand=rng(117);
  for(let i=0;i<w*h/670;i++){
    const x=rand()*w,y=rand()*h,r=.3+rand()**6*1.1;
    c.globalAlpha=.2+.7*rand();
    if(r>1.32)glow(c,x,y,6,[[0,'#9ecaffcc'],[1,'#6798ff00']]);
    disk(c,x,y,r,i%7?'#d3e3ff':'#ffd4ad');
  }
  c.globalAlpha=1;
}

// Simplified coastlines on a longitude-latitude grid centered on Africa.
const land=[
  [[-17,15],[-9,32],[10,37],[33,31],[44,12],[51,10],[40,-7],[36,-23],[21,-35],[13,-25],[9,2],[-11,4]],
  [[-10,36],[-8,45],[7,52],[6,60],[22,72],[40,65],[83,73],[114,65],[113,22],[97,6],[86,23],[77,7],[69,25],[56,27],[43,38],[29,41],[23,36],[14,44],[6,43]],
  [[34,32],[57,22],[44,12]],[[48,-13],[50,-20],[44,-26],[44,-18]],
  [[-83,9],[-63,12],[-48,0],[-35,-7],[-44,-24],[-67,-55],[-74,-23]],
  [[-105,11],[-100,72],[-62,60],[-54,48],[-78,29],[-84,10]],
  [[-53,59],[-68,76],[-28,84],[-20,68]],[[-7,51],[-4,59],[1,51]]
];
function onLand(lon,lat){
  return land.some(poly=>{
    let inside=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const [x,y]=poly[i],[u,v]=poly[j];
      if((y>lat)!==(v>lat) && lon<(u-x)*(lat-y)/(v-y)+x) inside=!inside;
    }
    return inside;
  });
}
function surface(id,x,y,z){
  const n=cloud(x*7,y*7),grain=cloud(x*48,y*48);
  if(id==='sun'){
    const heat=.32+.54*z+.65*(grain-.5)+.72*(n-.5)+.17*noise(x*147,y*147);
    return [255,86+151*heat,10+116*heat**2];
  }
  if(id==='earth'){
    const lon=Math.atan2(x,z)/rad+11+(grain-.5)*12,lat=-Math.asin(y)/rad+(n-.5)*9;
    const dry=clamp(1-Math.abs(Math.abs(lat)-23)/14+grain-.48);
    const base=onLand(lon,lat) ? [63+145*dry,146+27*dry,85+16*dry] : [15,77+65*n,165+76*n];
    const vapor=cloud(9*x+2*n,20*y+3*n);
    const white=clamp(Math.max((Math.abs(lat)-64)/12,(vapor-.54)*4));
    const rim=(1-z)**2;
    return base.map((b,k)=>b*(1-white)*(.65+.6*grain)+white*248+rim*[81,145,195][k]);
  }
  const rgb={mercury:[183,172,161],venus:[247,181,101],mars:[230,96,53],
    jupiter:[225,176,135],saturn:[240,203,141],uranus:[127,222,228],neptune:[66,117,243]}[id];
  const bands=y+.08*x+.05*(n-.5)+.05*x*x;
  const stripe=noise(3,bands*21)-.5;
  if(id==='jupiter'){
    if(((x+.29)/.23)**2+((y-.31)/.115)**2<1) return [214,112,71];
    const pale=.5+.4*Math.cos(18*bands)+.47*stripe;
    return [208+50*pale,136+99*pale,99+119*pale].map(v=>v*(.92+.18*grain));
  }
  const rocky=['mars','mercury'].includes(id);
  const strength=rocky ? .55*n+.55*grain+.48 : 1+.28*stripe+.16*(n-.5);
  return rgb.map(v=>v*strength);
}
function texture(id){
  const size=id==='sun'?512:256;
  const c=layer(size),data=c.createImageData(size,size);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=(2*i+1)/size-1,y=(2*j+1)/size-1,z2=1-x*x-y*y;
    if(z2<0) continue;
    const z=Math.sqrt(z2), rgb=surface(id,x,y,z),offset=4*(j*size+i);
    for(let k=0;k<3;k++) data.data[offset+k]=rgb[k]*(id==='sun'?1:.58+.5*z);
    data.data[offset+3]=255;
  }
  c.putImageData(data,0,0);
  return c.canvas;
}
const textures=new Map();
function ring(c,r,front){
  for(let i=0;i<28;i++){
    if(i===19||i===20) continue;
    const a=r*(1.24+i*.032);
    c.beginPath();c.ellipse(0,0,a,a*.29,-.3,front?0:Math.PI,front?Math.PI:TAU);
    c.lineWidth=.036*r;
    c.strokeStyle='rgba(249,221,182,'+(.38+.47*noise(5,i))+')';
    c.stroke();
  }
}
function paintBody(c,{body,x,y,r},center){
  const {id,color}=body;
  c.save();c.translate(x,y);
  const away=Math.atan2(y-center.y,x-center.x);
  if(body===halley){
    c.rotate(away);
    const length=r*10;
    const tail=c.createLinearGradient(0,0,length,0);
    tail.addColorStop(0,'#dcffff');tail.addColorStop(.28,'#69deff88');tail.addColorStop(1,'#36c2ff00');
    c.fillStyle=tail;c.beginPath();c.moveTo(0,-r*.7);
    c.lineTo(length,-r*2);c.lineTo(length,r*2);c.lineTo(0,r*.7);c.fill();
    glow(c,0,0,r*3,[[0,'white'],[.2,'#acffff'],[.42,'#37c9ff6a'],[1,'#349bff00']]);
    disk(c,0,0,r*.68,'white');
    c.restore();return;
  }
  if(!textures.has(id)) textures.set(id,texture(id));
  if(body===sun){
    glow(c,0,0,r*4.7,[[0,'#ffec86'],[.2,'#ffab34e6'],[.28,'#ff811655'],[.5,'#ff660b19'],[1,'#ef451100']]);
    glow(c,0,0,r*1.37,[[0,'white'],[.72,'#ffea74'],[.8,'#ff8a26aa'],[1,'#ff9f0000']]);
  }else{
    glow(c,0,0,r*1.52,[[0,color],[.65,color+'45'],[1,color+'00']]);
  }
  if(id==='saturn')ring(c,r,false);
  c.drawImage(textures.get(id),-r,-r,2*r,2*r);
  if(body!==sun){
    c.save();c.rotate(away);
    const shade=c.createRadialGradient(-.65*r,-.15*r,.08*r,-.63*r,-.15*r,1.74*r);
    shade.addColorStop(0,'#fffbe832');shade.addColorStop(.33,'#00112700');
    shade.addColorStop(.59,'#02092344');shade.addColorStop(.78,'#010719ca');shade.addColorStop(1,'#020619e8');
    disk(c,0,0,r,shade);
    c.beginPath();c.arc(0,0,r*.985,1.95,4.58);
    c.lineWidth=.045*r;c.strokeStyle=id==='earth'?'#b5edff':'#fff6d991';c.stroke();
    c.restore();
  }
  if(id==='saturn')ring(c,r,true);
  c.restore();
}
