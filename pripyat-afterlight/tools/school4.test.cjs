/* node tools/school4.test.cjs. Run without external packages or a display. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ctx=vm.createContext({atob});
ctx.window=ctx;
for(const name of ['vendor/three.min.js','geometry.js','pripyat-map.js','elevation-grid.js','terrain.js','walk.js','school4.js']){
  const src=path.resolve(name==='school4.js'||!process.argv[2]?path.resolve(__dirname,'..'):process.argv[2],name);
  vm.runInContext(fs.readFileSync(src,'utf8'),ctx);
}
const {Field,World,Walker,T}=ctx.Zone;
const footprint=ctx.PRIPYAT_MAP.buildings.find(o=>o.id==='r2815667');
const [x0,z0]=footprint.points[0],[x1,z1]=footprint.points[1];
const yaw=Math.atan2(z0-z1,x1-x0),c=Math.cos(yaw),s=Math.sin(yaw);
const pt=(u,v)=>[x0+u*c+v*s,z0-u*s+v*c];
for(const survey of [false,true]){
  // The stadium registers sportBrick on the same material dictionary.
  // Never reuse its key or skip this building's three shader variants.
  const sportBrick=new T.MeshStandardMaterial();
  const concrete=new T.MeshStandardMaterial({map:new T.Texture(),normalMap:new T.Texture(),roughnessMap:new T.Texture()});
  const materials={sportBrick,concrete,stone:concrete,chips:concrete,plaster:concrete};
  const field=new Field(),world=new World(new T.Scene(),materials,field);
  if(survey)field.elevation=ctx.cityElevation;
  field.stepAt=(x,z)=>x===70&&z===84?.157:0;
  for(const area of ctx.PRIPYAT_MAP.areas)if(['r10842647','w776620963'].includes(area.id))field.register(area.points,'paving',area.holes);
  ctx.buildSchoolFour(world,footprint);
  assert.equal(field.stepAt(70,84),.157);assert.equal(materials.sportBrick,sportBrick);
  for(const name of ['eduFourBrick','eduFourStone','eduFourPlaster']){
    const material=materials[name];
    assert.ok(material&&material!==sportBrick);
    const shader={uniforms:{},vertexShader:'#include <uv_vertex>',fragmentShader:'#include <map_fragment>'};
    material.onBeforeCompile(shader);
    assert.ok(shader.vertexShader.includes('wallFour'));
    assert.ok(shader.fragmentShader.includes('mossFour'));
    assert.equal(material.customProgramCacheKey(),name);
  }
  const height=field.groundY(...pt(24,-19));
  const parts={};
  for(const g of world.groups.values()){
    const n=g.matrices.length/16;
    parts[g.shape]=(parts[g.shape]||0)+n;
    assert.notEqual(g.material,'glass');assert.notEqual(g.material,'sportBrick');
    assert.ok(g.colors.every(Number.isFinite));
    for(let i=0;i<g.matrices.length;i+=16){
      const m=new T.Matrix4().fromArray(g.matrices,i);
      assert.ok(m.determinant()>1e-8,'Degenerate/inverted instance');
    }
  }
  for(const q of footprint.points.concat(...footprint.holes))assert.equal(field.groundY(...q),height);
  const model=world.schoolFourSurvey;
  assert.equal(model.stories,4);assert.equal(model.portico,8);assert.equal(model.bays,7);
  assert.ok(model.openings>220&&model.panes>150);
  assert.equal(model.entries.map(v=>v[0]).join(','),'7316863929,7316863930');
  // Raw n7316863929/30, transformed by the shared tangent plane. The landing
  // is outside the solids; the marked threshold itself is closed.
  for(const [u,x,z] of [[21.33,-798.79,-251.97],[25.79,-802.45,-249.44]]){
    const P=pt(u,.017);
    assert.ok(Math.hypot(x-P[0],z-P[1])<.025);
    assert.ok(!field.free(x,z));assert.ok(field.free(...pt(u,.58)));
    for(let i=0;i<5;i++){
      const y=field.stepAt(...pt(u,2.612-(i+.5)*.346));
      assert.ok(Math.abs(y-(.038+.168*(i+1)))<1e-5,'stair height '+i+' at '+u);
    }
  }
  for(const [u,v] of [[23.562,.87],[3.194,10.231],[45.33,10.221],[44,2.46],[16.36,3.98],
    [12.4,-12],[24,-9.6],[47.81,-18.5],[14.04,-40.2],[32,-40.31]]){
    assert.ok(!field.free(...pt(u,v)),'missing collider '+[u,v]);
  }
  // All seven front spans and the spine of the walk are continuous.
  const surfaces=[];
  for(const g of world.groups.values())if(g.shape==='box'){
    for(let k=0;k<g.matrices.length;k+=16){
      const m=new T.Matrix4().fromArray(g.matrices,k);
      const e=m.elements,hy=.5*(Math.abs(e[1])+Math.abs(e[5])+Math.abs(e[9]));
      if(e[13]+hy>height+1.50&&e[13]-hy<height+2.01)surfaces.push(m.invert());
    }
  }
  const check=(u,v)=>{
    const [x,z]=pt(u,v);
    assert.ok(field.free(x,z,.44),'passage obstructed '+[u,v]);
    assert.equal(field.ground(x,z),'paving');
    const pivot=new T.Vector3(x,height+1.77,z);
    for(const inverse of surfaces){
      const p=pivot.clone().applyMatrix4(inverse);
      assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>.49999,'visual obstruction '+[u,v]);
    }
  };
  for(let i=0;i<7;i++){
    const u=3.1965+i*6.0187+3.00936;
    for(let v=6;v<13;v+=.29)check(u,v);
    assert.ok(!field.free(...pt(3.1965+6.0187*i,10.28)));
  }
  for(let u=-2;u<50;u+=.41)check(u,6.83);
  for(const uv of [[24,-20],[14.23,-25],[32,-17],[29.21,-39.4],[37,6.83],[-3,7.23]]){
    assert.ok(field.free(...pt(...uv)),'closed: '+uv);
  }
  // No slab, even on the fourth storey, may bridge the mapped light well.
  for(const uv of [[24,-20],[14.24,-25],[32,-17]]){
    const p=pt(...uv);
    const sign=(a,b)=>(p[0]-b[0])*(a[1]-b[1])-(p[1]-b[1])*(a[0]-b[0]);
    for(const g of world.tri.values())for(let j=0;j<g.vertices.length;j+=9){
      const v=i=>[g.vertices[j+i],g.vertices[j+i+2]];
      const s=[sign(v(0),v(3)),sign(v(3),v(6)),sign(v(6),v(0))];
      assert.ok(Math.min(...s)<0&&Math.max(...s)>0,'floor across court');
    }
  }
  const player=new Walker(field);
  const start=[-829.678,-238.016,-820.822,2.106,-244.843];
  assert.ok(player.go({view:start}));assert.equal(player.x,start[0]);assert.equal(player.z,start[1]);
  player.held.add('KeyW');
  let steps=0;
  const walk=[[49,6.83],[39.34,6.83],[25.79,6.83],[25.79,.596],[25.79,6.83],
    [21.33,6.83],[21.33,.596],[21.33,6.83],[4.02,6.83],[-3.64,6.83],[-3.64,16.664],
    [18.243,16.664],[18.243,6.83],[30.275,6.83],[30.275,18.999],[54.62,18.999],
    [54.62,-45.139],[28.84,-45.139],[28.84,-39.412],[28.84,-46.987]];
  for(const uv of walk){
    const [x,z]=pt(...uv);
    let i=0;
    for(;i<1700&&Math.hypot(x-player.x,z-player.z)>.06;i++){
      player.yaw=Math.atan2(player.x-x,player.z-z);
      player.walk(1/60);
    }
    assert.ok(i<1700,'Walker blocked en route to '+uv);
    if(uv[1]===.596)assert.ok(Math.abs(player.y-height-2.648)<.1,'landing');
    steps+=i;
  }
  assert.ok(Math.abs(player.y-field.groundY(player.x,player.z)-1.77)<.1);
  console.log(JSON.stringify({survey,height,steps,parts,...model}));
}
