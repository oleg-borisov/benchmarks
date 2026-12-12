/* node tools/raduga-floor.test.cjs: a shop built later must not erase
   a previously registered building's walking surface. No canvas or GPU. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=process.argv[2]||path.resolve(__dirname,'..');
const ctx=vm.createContext({atob});ctx.window=ctx;
for(const name of ['vendor/three.min.js','geometry.js','pripyat-map.js','elevation-grid.js','terrain.js','walk.js','olympia.js','raduga.js']){
  vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),ctx);
}
const {World,Field,Walker,T}=ctx.Zone;
const items=ctx.PRIPYAT_MAP.buildings,shop=items.find(a=>a.landmark==='rainbow');
const cafe=items.find(a=>a.id==='w84141584');
const A=.6621448092701101,C=Math.cos(A),S=Math.sin(A);
const at=(x,z)=>[-180.5+C*x+S*z,-293.97-S*x+C*z];
assert.ok(items.indexOf(cafe)<items.indexOf(shop),'Exercise import order');
const [x0,z0]=shop.points[10],[x1,z1]=shop.points[11],L=Math.hypot(x0-x1,z0-z1);
const centre=d=>[(x0+x1)/2+(z0-z1)/L*d,(z0+z1)/2+(x1-x0)/L*d];
for(const survey of [false,true]){
  const field=new Field(),chips=new T.MeshBasicMaterial();
  chips.userData.heights=new Uint8Array(256*256*4);
  const defaults=new T.MeshBasicMaterial();
  const materials=new Proxy({chips},{get:(m,n)=>m[n]||defaults});
  const w=new World(new T.Group(),materials,field),build=w.builder.bind(w);
  w.builder=(...args)=>({...build(...args),label(){}});
  if(survey)field.elevation=ctx.cityElevation;
  field.stepAt=function(x,z){assert.equal(this,field);return x===6&&z===5?.371:0};
  ctx.buildOlympia(w,cafe);
  const door=at(20,-22);
  assert.equal(field.stepAt(...door),.313);
  ctx.buildRaduga(w,shop,4.5);
  assert.equal(field.stepAt(...door),.313,'Raduga erased earlier surface');
  assert.equal(field.stepAt(...at(32.16,-22.56)),.162);
  assert.equal(field.stepAt(6,5),.371);
  assert.equal(field.stepAt(...centre(1)),.157);
  assert.equal(field.stepAt(...centre(2.78)),.081);
  assert.equal(field.stepAt(...centre(3.1)),0);
  const walker=new Walker(field);
  assert.ok(walker.go({view:[...door,door[0]+1,1.598,door[1]]}));
  assert.ok(Math.abs(walker.y-field.groundY(...door)-2.083)<1e-6);
  console.log('Olympia + Raduga:',survey?'survey':'flat','thresholds and earlier callbacks intact');
}
