/* node tools/colonnade.test.cjs — no browser, network or modules required. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
const ctx=vm.createContext({atob});ctx.window=ctx;
for(const name of ['vendor/three.min.js','geometry.js','pripyat-map.js','elevation-grid.js','terrain.js','walk.js','monuments.js'])
  vm.runInContext(fs.readFileSync(path.resolve(__dirname,'..',name),'utf8'),ctx);
const {Field,World,Walker,T}=ctx.Zone;
const site=ctx.PRIPYAT_MAP.buildings.find(o=>o.id==='w278811217');
const start=[6.684,-60.156,7.83,2.77,-82.714];
const at=(t,r)=>[-2.804+r*Math.sin(t),-33.094-r*Math.cos(t)];
const arc=Array.from({length:29},(_,i)=>at(-.38+i*.045,49.12));
const crossing=[[5.98,-80.13],[6.33,-86.31],[9.67,-78.87],[9.76,-85.46]];
const route=[crossing[0],crossing[1],[6.39,-95],[9.85,-95],crossing[3],crossing[2],[9.67,-74],
  at(.242,49.12),...arc.slice(0,14).reverse(),...arc.slice(1),at(.873,49.12),at(.873,52.46),
  [39.76,-64.47],at(.873,52.46),at(.873,49.12),at(.793,49.12),at(.793,44.08),at(.793,49.12)];
for(const survey of [false,true]){
  const field=new Field(),w=new World(new T.Scene(),{},field);
  if(survey)field.elevation=ctx.cityElevation;
  field.stepAt=(x,z)=>x===70&&z===84?.157:0;
  // Include both adjoining buildings. The stub skips only lettering.
  for(const [name,x,z] of [['buildRestaurant',53.075,-81.068],['buildEnergetik',-68.887,-65.433]]){
    const b=w.builder(x,z,.6);b.label=()=>{};ctx[name](b);
  }
  const geo=ctx.buildColonnade(w,site);
  assert.equal(geo.axes.length,12);assert.equal(geo.ribs,24);
  assert.equal(field.stepAt(70,84),.157);
  assert.ok(!field.free(40.67,-65.01),'side doorway must remain closed');
  assert.ok(!field.free(-18.11,-81.25),'board across first bay');
  // Approximate cylindrical panorama fit of the front face centres, not a
  // separate survey nor a claim of centimetre-accurate post placement.
  const observed=[799.4,906.5,1029.6,1170,1330.7,1513.9,1701.3,1888.1,2064,2223.9,2367.3,2490.3];
  let err=0;
  for(const [i,[x,z]] of geo.axes.entries()){
    assert.ok(!field.free(x,z,.05),'open pier '+i);
    const X=x-(x+2.804)*.66/50.651,Z=z-(z+33.094)*.66/50.651;
    const px=1457.946+693.835*Math.atan2(X-6.684,-60.156-Z);
    err+=(px-observed[i])**2;
  }
  const fit=Math.sqrt(err/observed.length);assert.ok(fit<3,'panorama residual '+fit);
  let faces=0,instances=0;
  const underside=[...w.tri.values()].find(g=>g.material==='shopSoffit');
  for(const [x,z] of site.points){
    assert.ok(underside.vertices.some((v,i,a)=>i%3===0&&Math.hypot(v-x,a[i+2]-z)<1e-5),'lost control '+[x,z]);
  }
  for(const g of w.tri.values()){
    const p=g.vertices;
    assert.ok(p.every(Number.isFinite)&&g.uv.every(Number.isFinite));
    for(let i=0;i<p.length;i+=9){
      const cross=(p[i+3]-p[i])*(p[i+8]-p[i+2])-(p[i+5]-p[i+2])*(p[i+6]-p[i]);
      assert.ok(g===underside?cross>1e-6:cross< -1e-6,'folded strip '+[g.material,i,cross]);
      faces++;
    }
  }
  for(const g of w.groups.values()){
    assert.ok(g.matrices.every(Number.isFinite));
    for(let i=0;i<g.matrices.length;i+=16){
      const m=new T.Matrix4().fromArray(g.matrices,i);
      assert.ok(m.determinant()>1e-9,'non-positive geometry');instances++;
    }
  }
  for(const [x,z] of crossing)assert.ok(field.free(x,z,.51),'mapped crossing obstructed');
  const player=new Walker(field);
  assert.ok(player.go({view:start}));assert.equal(player.x,start[0]);assert.equal(player.z,start[1]);
  player.held.add('KeyW');
  let steps=0,peak=0,highest=0;
  for(const [x,z] of route){
    let i=0;
    for(;i<1300&&Math.hypot(x-player.x,z-player.z)>.06;i++){
      const before=player.floor(player.x,player.z);
      player.yaw=Math.atan2(player.x-x,player.z-z);player.walk(1/60);
      assert.ok(field.free(player.x,player.z,.31));
      const dy=Math.abs(player.floor(player.x,player.z)-before);
      assert.ok(dy<=.185,'step '+[dy,player.x,player.z]);
      peak=Math.max(peak,dy);highest=Math.max(highest,field.stepAt(player.x,player.z));steps++;
    }
    assert.ok(i<1300,'blocked '+[player.x,player.z]+' -> '+[x,z]);
  }
  assert.ok(highest>.92);
  console.log({survey,steps,peak,highest,faces,instances,fit:+fit.toFixed(2)});
}
