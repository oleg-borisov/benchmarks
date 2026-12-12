'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const ctx=vm.createContext({atob});ctx.window=ctx;
for(const name of ['vendor/three.min.js','geometry.js','pripyat-map.js','elevation-grid.js','terrain.js','walk.js','yubileyny.js']){
 vm.runInContext(fs.readFileSync(path.resolve(__dirname,'..',name),'utf8'),ctx);
}
const {World,Field,Walker,T}=ctx.Zone;
const a=ctx.PRIPYAT_MAP.buildings.find(o=>o.id==='w84141431'),[A,B]=a.points;
const yaw=Math.atan2(A[1]-B[1],B[0]-A[0]),c=Math.cos(yaw),s=Math.sin(yaw);
const pt=(u,v)=>[A[0]+u*c+v*s,A[1]-u*s+v*c];
for(const survey of [false,true]){
 const field=new Field(),w=new World(new T.Scene(),{},field);
 if(survey)field.elevation=ctx.cityElevation;
 assert.equal(ctx.buildYubileyny(w,{id:'other'}),false);
 assert.equal(ctx.buildYubileyny(w,a),true);
 assert.ok(w.yubileynyAudit.front>30&&w.yubileynyAudit.front<32);
 assert.ok(w.yubileynyAudit.pieces>650&&w.yubileynyAudit.panes>170&&w.yubileynyAudit.missing>90);
 for(const p of a.points) assert.ok(Math.abs(field.groundY(...p)-field.groundY(...A))<.0001);
 for(const x of [3.11,7.11,12,17,20,27])assert.ok(field.free(...pt(x,1.58),.36));
 assert.equal(field.free(...pt(12,-5),.36),false,'Indoor core stays closed');
 assert.equal(field.free(...pt(3.11,2.91),.36),false,'Pillars stop the walker');
 const walker=new Walker(field,new Field()),[x,z]=pt(3.3,1.58),[lx,lz]=pt(27,1.58);
 assert.ok(walker.go({view:[x,z,lx,1.7,lz]}));
 walker.held.add('KeyW');
 for(let i=0;i<241;i++)walker.walk(.034);
 assert.ok(Math.hypot(walker.x-lx,walker.z-lz)<.08);
 for(const g of w.groups.values())for(let i=0;i<g.matrices.length;i+=16){
  assert.ok(new T.Matrix4().fromArray(g.matrices,i).determinant()>0);
 }
 console.log(JSON.stringify({survey,...w.yubileynyAudit,porchMetres:23.7,end:[walker.x,walker.z]}));
}
