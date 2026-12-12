/* node tools/sport.test.cjs. No packages, no graphics driver required. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ctx=vm.createContext({});
ctx.window=ctx;
for(const name of ['vendor/three.min.js','geometry.js','pripyat-map.js','walk.js','sport.js'])
  vm.runInContext(fs.readFileSync(path.resolve(__dirname,'..',name),'utf8'),ctx);
const {Field,World,Walker,T}=ctx.Zone;
const field=new Field(), world=new World(new T.Scene(),{},field);
field.stepAt=(x,z)=>x===70&&z===84?.157:0;
const builder=world.builder();
let labels=0;
builder.label=()=>{labels++};
ctx.buildSports(builder,world);
assert.equal(field.stepAt(70,84),.157,'Existing step callback lost');
const parts={};
for(const g of world.groups.values()){
  assert.ok(g.matrices.every(Number.isFinite));
  assert.ok(g.colors.every(Number.isFinite));
  const n=g.matrices.length/16;
  parts[g.shape]=(parts[g.shape]||0)+n;
  assert.notEqual(g.material,'glass','Opaque pane');
  for(let i=0;i<g.matrices.length;i+=16){
    const m=new T.Matrix4().fromArray(g.matrices,i);
    assert.ok(m.determinant()>1e-8,'Degenerate or inverted geometry');
  }
}
function frame(name,i,j){
  const pts=ctx.PRIPYAT_MAP.buildings.find(o=>o.landmark===name).points;
  const [x0,z0]=pts[i],[x1,z1]=pts[j];
  const yaw=Math.atan2(z0-z1,x1-x0),c=Math.cos(yaw),s=Math.sin(yaw);
  return (u,v)=>[x0+u*c+v*s,z0-u*s+v*c];
}
const p=frame('pool',8,7);
const stand=frame('grandstand',7,0);
const free=(u,v)=>field.free(...p(u,v),.32);
const step=(u,v)=>field.stepAt(...p(u,v));
const pathUV=[[25.85,-5],[25.85,2.38],[17.55,2.38],[17.55,32.5],[1.23,32.5],[1.23,2.25],[8.02,2.25]];
let maxRise=0,samples=0;
function checkPath(points){
  for(let i=1;i<points.length;i++){
    const [u,v]=points[i-1],[x,z]=points[i];
    const n=Math.ceil(Math.hypot(u-x,v-z)/.08);
    let prev=step(u,v);
    for(let j=0;j<=n;j++){
      const a=u+(x-u)*j/n,b=v+(z-v)*j/n;
      assert.ok(free(a,b),'Blocked path at '+[a,b]);
      if(b>.43)assert.equal(field.ground(...p(a,b)),'covered');
      maxRise=Math.max(maxRise,Math.abs(step(a,b)-prev));
      prev=step(a,b);
      samples++;
    }
  }
}
checkPath(pathUV);
checkPath(pathUV.slice().reverse());
assert.ok(maxRise<.16 && maxRise>.15);
assert.ok(step(17.5,2.2)===4.18 && step(25.85,-4)===0);
assert.ok(!free(9,20)&&!free(9.4,2.1));
assert.ok(!free(33.67,18)&&!free(.1,17)&&!free(17,35.22));
assert.ok(!field.free(...stand(40,-5)));
for(let v=1;v>-15;v-=.11)assert.ok(field.free(...stand(59.04,v),.32));
assert.ok(!field.free(...stand(59.04,-15.58),.32));
for(let i=0;i<=335;i++){
  const u=i*.1;
  if(u<24.88||u>26.82)assert.ok(!free(u,.13),'Second door at '+u);
}
for (const [x,z] of [[-534.09,-112.19],[-174,-489]])assert.ok(field.free(x,z,.5));
// Exercise actual dual-axis walker collision and smoothing on the route.
const player=new Walker(field);
[player.x,player.z]=p(...pathUV[0]);
player.held.add('KeyW');
for(const [u,v] of pathUV.slice(1)){
  const [x,z]=p(u,v);
  let i=0;
  for (;i<1200 && Math.hypot(x-player.x,z-player.z)>.06;i++){
    player.yaw=Math.atan2(player.x-x,player.z-z);
    player.walk(1/60);
  }
  assert.ok(i<1200,'Walker blocked en route to '+[u,v]);
}
assert.ok(Math.abs(player.y-5.95)<.1);
console.log(JSON.stringify({parts,labels,samples,maxRise,deckEye:player.y}));
