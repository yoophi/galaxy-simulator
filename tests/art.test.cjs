const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const document={createElement:()=>({getContext:()=>({
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData(img){this.canvas=img.data}
})})};
const code=['model','art'].map(n=>fs.readFileSync('web/'+n+'.js','utf8')).join('\n');
const {texture,bodies}=vm.runInNewContext(code+'\n;({texture,bodies})',{document});
for(const b of bodies.slice(0,-1)){
  const image=texture(b.id), n=Math.sqrt(image.length/4);
  const pixel=(x,y,k)=>image[(x+y*n)*4+k];
  assert.equal(pixel(0,0,3),0);
  assert.equal(pixel(n/2,n/2,3),255);
  if(b.id==='sun')assert.ok(pixel(n/2,n/2,1)>pixel(2,n/2,1));
  if(b.id==='earth'){
    const blues=image.filter((v,i)=>i%4===2 && v>135 && v>image[i-1]*1.4);
    const greens=image.filter((v,i)=>i%4===1 && v>image[i-1]*1.3 && v>image[i+1]);
    assert.ok(blues.length>5000 && greens.length>500);
  }
}
console.log('PASS: generated 9 spherical textures, transparent bounds, sun shading, ocean and land');
