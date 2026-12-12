/* node tools/school1.test.cjs. Run without external packages or a display. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ctx=vm.createContext({atob});
ctx.window=ctx;
for(const name of ['vendor/three.min.js','geometry.js','pripyat-map.js','elevation-grid.js','terrain.js','walk.js','school1.js']){
  const src=path.resolve(name==='school1.js'||!process.argv[2]?path.resolve(__dirname,'..'):process.argv[2],name);
  vm.runInContext(fs.readFileSync(src,'utf8'),ctx);
}
const {Field,World,Walker,T}=ctx.Zone;
const footprint=ctx.PRIPYAT_MAP.buildings.find(o=>o.id==='w291269234');
const [x0,z0]=footprint.points[0],[x1,z1]=footprint.points[1];
const yaw=Math.atan2(z0-z1,x1-x0),c=Math.cos(yaw),s=Math.sin(yaw);
const pt=(u,v)=>[x0+u*c+v*s,z0-u*s+v*c];
for(const survey of [false,true]){
  const field=new Field(),world=new World(new T.Scene(),{},field);
  if(survey)field.elevation=ctx.cityElevation;
  field.stepAt=(x,z)=>x===70&&z===84?.157:0;
  ctx.buildSchoolOne(world,footprint);
  assert.equal(field.stepAt(70,84),.157);
  const height=field.groundY(...pt(-12,-34));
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
  for(const g of world.tri.values())assert.ok(g.vertices.every(Number.isFinite));
  for(const q of footprint.points)assert.equal(field.groundY(...q),height);
  const spec=world.schoolOneSurvey;
  assert.equal(spec.storeys.join(','),'4,2');
  assert.equal(spec.cuts.join(','),'775135037');
  assert.equal(spec.stairPanels,8);assert.equal(spec.ribs,8);
  assert.ok(spec.openings>220&&spec.panes>150);
  const building=field.shapes[0],debris=field.shapes[1];
  assert.equal(building.kind,'wall');assert.equal(debris.kind,'wall');
  // October 2010: 2005 court notch is NOT a solid block, but its spoil
  // is impassable. Both absent-in-OSM 2013 wall sections are still present.
  for(const uv of [[1,-52],[.56,-54.4],[2.25,-48.3]]){
    assert.ok(!field.contains(building,...pt(...uv)));
    assert.ok(field.contains(debris,...pt(...uv)));
  }
  for(const uv of [[10,-20],[10,-28.3],[-38,-63],[-42,-56.6]]){
    assert.ok(!ctx.Zone.pointIn(...pt(...uv),footprint.points));
    assert.ok(field.contains(building,...pt(...uv)));
  }
  const roof=(uv,h)=>{
    const p=pt(...uv),e=1e-5;
    const sign=(a,b)=>(p[0]-b[0])*(a[1]-b[1])-(p[1]-b[1])*(a[0]-b[0]);
    for(const g of world.tri.values()){
      if(g.material!=='road')continue;
      for(let j=0;j<g.vertices.length;j+=9){
        const v=i=>[g.vertices[j+i],g.vertices[j+i+2]];
        if(Math.abs(g.vertices[j+1]-h-height)>e)continue;
        const q=[sign(v(0),v(3)),sign(v(3),v(6)),sign(v(6),v(0))];
        if(Math.min(...q)>=-e||Math.max(...q)<=e)return true;
      }
    }
    return false;
  };
  assert.ok(roof([10,-21],14.042));assert.ok(roof([-40,-58],7.322));
  assert.ok(roof([-14,-35],7.322));assert.ok(!roof([-14,-35],14.042));
  for(const uv of [[1.1,-51.8],[-14,-53],[-12,-18]]){
    assert.ok(!roof(uv,14.042));assert.ok(!roof(uv,7.322));
  }
  for(const uv of [[-11,-57],[-21,-71],[-3.29,-50],[-17,-19],[16,-20],[-46,-60]]){
    assert.ok(field.free(...pt(...uv)),'closed: '+uv);
  }
  for(const uv of [[-1.42,-49],[1.3,-52],[13.93,-22],[-44.27,-62],[-15,-36],[.14,-45],[.22,-27]]){
    assert.ok(!field.free(...pt(...uv)),'passable wall: '+uv);
  }
  const player=new Walker(field);
  const start=[407.002,7.734,416.474,6.901,24.464];
  assert.ok(player.go({view:start}));assert.equal(player.x,start[0]);assert.equal(player.z,start[1]);
  player.held.add('KeyW');
  let steps=0;
  const walk=[[-9,-52.7],[-3.581,-51.766],[-3.617,-56.721],[-12.6,-57.727],[-19.1,-54.4],
    [-21,-60.551],[-21,-77.288],[16.741,-77.288],[16.741,-70.533],[16.741,-19.665],
    [16.741,2.573],[-15.142,2.573],[-15.142,-15.218],[-15.142,-26.317]];
  for(const uv of walk){
    const [x,z]=pt(...uv);
    let i=0;
    for (;i<1450&&Math.hypot(x-player.x,z-player.z)>.06;i++){
      player.yaw=Math.atan2(player.x-x,player.z-z);
      player.walk(1/60);
    }
    assert.ok(i<1450,'Walker blocked en route to '+uv);
    steps+=i;
  }
  assert.ok(Math.abs(player.y-field.groundY(player.x,player.z)-1.77)<.1);
  console.log(JSON.stringify({survey,height,steps,parts,...spec}));
}
