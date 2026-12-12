/* node tools/school3.test.cjs. Run without external packages or a display. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ctx=vm.createContext({atob});
ctx.window=ctx;
for(const name of ['vendor/three.min.js','geometry.js','pripyat-map.js','elevation-grid.js','terrain.js','walk.js','school3.js']){
  const src=path.resolve(name==='school3.js'||!process.argv[2]?path.resolve(__dirname,'..'):process.argv[2],name);
  vm.runInContext(fs.readFileSync(src,'utf8'),ctx);
}
const {Field,World,Walker,T}=ctx.Zone;
const footprint=ctx.PRIPYAT_MAP.buildings.find(o=>o.id==='r2815251');
const [x0,z0]=footprint.points[9],[x1,z1]=footprint.points[8];
const yaw=Math.atan2(z0-z1,x1-x0),c=Math.cos(yaw),s=Math.sin(yaw);
const pt=(u,v)=>[x0+u*c+v*s,z0-u*s+v*c];
for(const survey of [false,true]){
  const field=new Field(),world=new World(new T.Scene(),{},field);
  if(survey)field.elevation=ctx.cityElevation;
  field.stepAt=(x,z)=>x===70&&z===84?.157:0;
  ctx.buildSchoolThree(world,footprint);
  assert.equal(field.stepAt(70,84),.157);
  const height=field.groundY(...pt(35,21));
  const parts={};
  for(const g of world.groups.values()){
    const n=g.matrices.length/16;
    parts[g.shape]=(parts[g.shape]||0)+n;
    assert.notEqual(g.material,'glass');
    assert.ok(g.colors.every(Number.isFinite));
    for(let i=0;i<g.matrices.length;i+=16){
      const m=new T.Matrix4().fromArray(g.matrices,i);
      assert.ok(m.determinant()>1e-8,'Degenerate/inverted instance');
    }
  }
  for(const q of footprint.points)assert.equal(field.groundY(...q),height);
  assert.equal(world.schoolThreeSurvey.voids,3);
  assert.ok(world.schoolThreeSurvey.open>0 && world.schoolThreeSurvey.glass>0);
  const controls=[[74.55,-12.47],[28.69,28.735],[73.04,65.455]];
  function inside(p,q,r,t) {
    const sign=(a,b)=>Math.sign((p[0]-b[0])*(a[1]-b[1])-(p[1]-b[1])*(a[0]-b[0]));
    return Math.abs(sign(q,r)+sign(r,t)+sign(t,q))===3;
  }
  for(const control of controls){
    const p=pt(...control);
    assert.ok(field.free(...p),'Court blocked by collision');
    assert.notEqual(field.ground(...p),'covered','Court covered by floor');
    for(const g of world.tri.values())for(let j=0;j<g.vertices.length;j+=9){
      const v=i=>[g.vertices[j+i],g.vertices[j+i+2]];
      assert.ok(!inside(p,v(0),v(3),v(6)),'Slab bridges courtyard');
    }
  }
  for(const uv of [[26.2,0],[28.72,10.03],[9.03,12.99],[11.3,36]])assert.ok(field.free(...pt(...uv)));
  for(const uv of [[19,0],[21,10.03],[9.03,18],[4.4,15.2],[11.2,47.38]])assert.ok(!field.free(...pt(...uv)));
  const player=new Walker(field);
  player.go({view:[...pt(31,-17),0,1.77,0]});
  player.held.add('KeyW');
  let steps=0;
  const walk=[[26.2,-4],[26.2,1.6],[26.2,6.8],[28.72,8.18],[28.72,12.75],[28.72,8.12],[26,6.7],[11.3,6.7],
    [11.3,12.99],[6.76,12.99],[3.188,12.99],[3.188,22.713],[3.188,12.99],[11.3,12.99],[11.3,44],[11.3,6.7],[26.2,6.7],[26.2,-3.97]];
  for(const uv of walk){
    const [x,z]=pt(...uv);
    let i=0;
    for (;i<1200&&Math.hypot(x-player.x,z-player.z)>.06;i++){
      player.yaw=Math.atan2(player.x-x,player.z-z);
      player.walk(1/60);
    }
    assert.ok(i<1200,'Walker blocked en route to '+uv);
    steps+=i;
  }
  assert.ok(Math.abs(player.y-height-1.77)<.1);
  console.log(JSON.stringify({survey,height,steps,parts,...world.schoolThreeSurvey}));
}
