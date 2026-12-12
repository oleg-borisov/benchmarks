/* node tools/music.test.cjs. No additional libraries or display required. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ctx=vm.createContext({atob});ctx.window=ctx;
for(const name of ['vendor/three.min.js','geometry.js','pripyat-map.js','elevation-grid.js','terrain.js','walk.js','music.js']){
  const src=path.resolve(name==='music.js'||!process.argv[2]?path.resolve(__dirname,'..'):process.argv[2],name);
  vm.runInContext(fs.readFileSync(src,'utf8'),ctx);
}
const {Field,World,Walker,T}=ctx.Zone;
const at=id=>ctx.PRIPYAT_MAP.buildings.find(o=>o.id===id);
const site=at('w84141772'),cinema=at('w84141486'),link=at('w777845364');
const x0=237.73,z0=-172.185;
const yaw=Math.atan2(-14.89,10.36),c=Math.cos(yaw),s=Math.sin(yaw);
const pt=(u,v)=>[x0+u*c+v*s,z0-u*s+v*c];
for(const survey of [false,true]){
  const concrete=new T.MeshStandardMaterial({map:new T.Texture(),normalMap:new T.Texture(),roughnessMap:new T.Texture()});
  const materials={concrete,stone:concrete,chips:concrete};
  const field=new Field(),world=new World(new T.Scene(),materials,field);
  if(survey)field.elevation=ctx.cityElevation;
  field.stepAt=(x,z)=>x===70&&z===84?.157:0;
  assert.equal(ctx.buildMusicSchool(world,cinema),false);
  assert.equal(ctx.buildMusicSchool(world,at('w84141801')),false);
  field.register(cinema.points,'wall');
  assert.equal(ctx.buildMusicSchool(world,site),true);
  assert.equal(ctx.buildMusicSchool(world,link),true);
  assert.equal(field.stepAt(70,84),.157);
  for(const name of ['musicStone','musicSmalt']){
    const material=materials[name];
    assert.ok(material);
    const shader={uniforms:{},vertexShader:'#include <uv_vertex>',fragmentShader:'#include <map_fragment>'};
    material.onBeforeCompile(shader);
    assert.ok(shader.fragmentShader.includes('mPatina'));
  }
  const height=field.groundY(...pt(0,0)),stats=world.musicSurvey;
  const parts={},colliders=[];
  for(const g of world.groups.values()){
    const n=g.matrices.length/16;
    parts[g.shape]=(parts[g.shape]||0)+n;
    assert.notEqual(g.material,'glass');
    assert.ok(g.colors.every(Number.isFinite));
    for(let i=0;i<g.matrices.length;i+=16){
      const m=new T.Matrix4().fromArray(g.matrices,i),e=m.elements;
      assert.ok(m.determinant()>1e-8,'Degenerate/inverted instance');
      if(g.shape!=='box')continue;
      const hy=.5*(Math.abs(e[1])+Math.abs(e[5])+Math.abs(e[9]));
      const radius=.5*Math.hypot(e[0],e[2],e[4],e[6],e[8],e[10]);
      if(e[13]+hy>height+.27&&e[13]-hy<height+2.17)
        colliders.push({x:e[12],z:e[14],matrix:m.invert(),radius,mat:g.material});
    }
  }
  for(const p of site.points)assert.equal(field.groundY(...p),height);
  assert.equal(stats.portico,4);assert.equal(stats.bays,3);
  assert.ok(stats.windows>=40&&stats.panes>65);
  assert.equal(stats.ends.map(p=>p[0]).join(','),'7307839125,7307839124');
  let triangles=0,count=0,lo=Infinity,hi=-Infinity;
  for(const q of world.tri.values()){
    assert.ok(q.vertices.every(Number.isFinite)&&q.uv.every(Number.isFinite));
    assert.equal(q.vertices.length/3,q.uv.length/2);
    if(q.material!=='musicSmalt')continue;
    triangles+=q.vertices.length/9;
    for(let i=0;i<q.vertices.length;i+=9){
      const v=k=>new T.Vector3().fromArray(q.vertices,i+k),a=v(0),b=v(3),d=v(6);
      const z=s*(a.x-x0)+c*(a.z-z0);
      lo=Math.min(lo,z);hi=Math.max(hi,z);
      assert.ok(a.y-height>2.78,'low relief');
      if(b.sub(a).cross(d.sub(a)).lengthSq()<1e-16)count++;
    }
  }
  assert.equal(count,0,'degenerate relief triangles');
  assert.equal(stats.reliefTriangles,triangles);
  assert.ok(stats.flutes>=50&&triangles>10000&&hi-lo>.62);
  for(const [x,z] of [[-8.94,-.44],[8.94,-.44],[-2.99,-.42],[2.99,-.41],[0,-2.72],
     [1.046,-1.91],[-1.222,-.73],[1.235,-.744],[-21,9],[-19,-10],[-13,-5],
     [6,-13],[-9,-13],[3,-27],[-1.5,-27.82],[2.1,-28.3],[1.376,-25.648]]){
    assert.ok(!field.free(...pt(x,z)),'missing collider '+[x,z]);
  }
  for(const [x,z] of [[-6,-1.746],[6,-1.793],[0,-2.064],[-13,3],[-13,-9],[-7,-27.56],[8.8,-28.6]]){
    assert.ok(field.free(...pt(x,z),.44),'not free '+[x,z]);
  }
  const player=new Walker(field);
  const start=[234.405,-158.054,236.714,3.98,-173.452];
  assert.ok(player.go({view:start}));assert.equal(player.x,start[0]);assert.equal(player.z,start[1]);
  player.held.add('KeyW');
  let steps=0,probes=0;
  const walk=[[4.9,7.77],[5.98,2.1],[5.98,-1.79],[5.98,1.3],[0,1.3],[0,-2.064],[0,1.3],
    [-6,1.3],[-6,-1.79],[-6,1.3],[-13,1.3],[-13,-2.21],[-13,14.8],[-29,14.8],
    [-38,14.8],[-38,-14],[-13,-14],[-13,-9.6],[-13,-28.024],[-3.4,-28.024],
    [-13,-28.024],[-13,-13.6],[-37.6,-13.6],[-37.6,14.6],[-13,14.6],
    [-13,3.9],[11.79,3.9],[11.79,-28.014],[7.5,-28.014]];
  const vec=new T.Vector3();
  for(const uv of walk){
    const [x,z]=pt(...uv);
    let i=0;
    for(;i<1700&&Math.hypot(x-player.x,z-player.z)>.06;i++){
      player.yaw=Math.atan2(player.x-x,player.z-z);
      player.walk(1/60);
      for(const q of colliders){
        if(Math.abs(player.x-q.x)>q.radius+.26||Math.abs(player.z-q.z)>q.radius+.26)continue;
        for(const y of [.32,.83,1.31,1.8])for(const [dx,dz] of [[0,0],[.18,0],[0,.18],[-.18,0],[0,-.18]]){
          const p=vec.set(player.x+dx,player.floor(player.x,player.z)+y,player.z+dz).applyMatrix4(q.matrix);
          probes++;
          assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>.49999,'body hit '+q.mat+' to '+uv);
        }
      }
    }
    assert.ok(i<1700,'Walker blocked en route to '+uv);
    if(uv[1]===-2.064)assert.ok(Math.abs(player.y-height-1.849)<.017,'threshold');
    steps+=i;
  }
  console.log({survey,height,parts,stats,reliefRange:hi-lo,steps,probes});
}
