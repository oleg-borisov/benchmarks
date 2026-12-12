/* node tools/school2.test.cjs. Run without external packages or a display. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ctx=vm.createContext({atob});
ctx.window=ctx;
for(const name of ['vendor/three.min.js','geometry.js','pripyat-map.js','elevation-grid.js','terrain.js','walk.js','school2.js']){
  const src=path.resolve(name==='school2.js'||!process.argv[2]?path.resolve(__dirname,'..'):process.argv[2],name);
  vm.runInContext(fs.readFileSync(src,'utf8'),ctx);
}
const {Field,World,Walker,T}=ctx.Zone;
const footprint=ctx.PRIPYAT_MAP.buildings.find(o=>o.id==='r7618286');
const [x0,z0]=footprint.points[0],[x1,z1]=footprint.points[7];
const yaw=Math.atan2(z0-z1,x1-x0),c=Math.cos(yaw),s=Math.sin(yaw);
const pt=(u,v)=>[x0+u*c+v*s,z0-u*s+v*c];
for(const survey of [false,true]){
  const field=new Field(),world=new World(new T.Scene(),{},field);
  if(survey)field.elevation=ctx.cityElevation;
  field.stepAt=(x,z)=>x===70&&z===84?.157:0;
  ctx.buildSchoolTwo(world,footprint);
  assert.equal(field.stepAt(70,84),.157);
  const height=field.groundY(...pt(19,35));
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
  assert.equal(world.schoolTwoSurvey.stories,4);
  assert.equal(world.schoolTwoSurvey.models,2);
  assert.equal(world.schoolTwoSurvey.hoops,2);
  assert.ok(world.schoolTwoSurvey.gaps>0 && world.schoolTwoSurvey.panes>0);
  const controls=[[14.6,28],[20.7,14.4],[24.14,25.61]];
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
  for(const uv of [[22.371,49.94],[22.371,47.433],[27.83,39.46],[28.41,43.04],[32.52,44.688]])assert.ok(field.free(...pt(...uv)),'closed: '+uv);
  for(const uv of [[20.56,49.8],[20.56,47.45],[25.945,44.8],[29.505,43.397],[29.92,39.46],[19.552,34.822],[11.74,.01]])assert.ok(!field.free(...pt(...uv)),'unblocked: '+uv);
  for(let n=0;n<5;n++)assert.ok(Math.abs(field.stepAt(...pt(22.371,51.61-(n+.5)*.34))-.148*(n+1))<.0001);
  const player=new Walker(field);
  const stop=[-114.888,374.685,-116.039,1.825,374.773];
  assert.ok(player.go({view:stop}));assert.equal(player.x,stop[0]);assert.equal(player.z,stop[1]);
  if(player.floor)assert.ok(Math.abs(player.y-height-2.51)<.0001);
  player.go({view:[...pt(20.67,61.442),0,1.77,0]});
  player.held.add('KeyW');
  let steps=0;
  const walk=[[22.371, 53], [22.371, 49.94], [22.371, 44.591], [22.371, 37.325], [27.83, 37.325], [27.83, 41.925], [28.409, 43.04], [28.41, 44.688], [32.52, 44.688], [32.52, 46.13], [32.52, 44.688], [27.83, 44.688], [27.83, 37.325], [2.67, 37.325], [22.371, 37.325], [22.371, 44.591], [22.371, 49.94], [22.371, 53.79]];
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
  console.log(JSON.stringify({survey,height,steps,parts,...world.schoolTwoSurvey}));
}
