'use strict';
// A full node-only walk, not a local model check. Run once with no options,
// then once with --survey. Only WebGL, canvas text and texture decoding are
// stubbed. All PRNG-dependent material recipes, actual city meshes, field
// registration, tree rows, procedural trees and actor movement still run.
global.window=global;global.location={search:process.argv.includes('--survey')?'?terrain=survey':''};
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const hd=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const [_,n]of hd.matchAll(/<script src="([^"]+?)\.js"/g)){
 if(n.startsWith('photos/')||['render','app','panorama','stream','trees','undergrowth'].includes(n))continue;
 vm.runInThisContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),{filename:n+'.js'});
}
THREE.TextureLoader.prototype.load=()=>new THREE.Texture();
THREE.TextureLoader.prototype.loadAsync=async()=>new THREE.Texture();
global.document={createElement(type){
 const g=new Proxy({getImageData:(x,z,w,h)=>({data:new Uint8ClampedArray(4*w*h)}),measureText:()=>({width:42})},{get:(t,k)=>t[k]||(()=>g)});
 return {width:0,height:0,getContext:()=>g};
}};
(async()=>{
const {m:materials}=await Zone.materials();
materials.chips.userData.heights=new Uint8Array(256*256*4).fill(127);
const w=new Zone.World(new THREE.Scene(),materials),map=PRIPYAT_MAP,f=w.field;
Zone.cityGround(w,map);Zone.town(w,map);Zone.furniture(w,map);Zone.vegetation(w,map);
assert(w.sunshineAudit,'Sunshine model not active');
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
const ids=['ivushka','sunshine','sunshine-piano','sunshine-court'];
const frames={};
for(const id of ids){
 const match=app.match(new RegExp("id:'"+id+"',name:'[^']+',view:\\[([^\\]]+)\\]"));
 assert(match,'Missing viewpoint '+id);
 const view=match[1].split(',').map(Number);
 assert(view.length===5&&view.every(Number.isFinite));
 assert(f.free(view[0],view[1],.5),'Blocked viewpoint '+id);
 frames[id]=view.slice(0,2);
}
const s=NurseryWings.sides(map.buildings.find(o=>o.id==='w84141641').points),F=s[0],N=s[14],P=s[2];
const Y=NurseryForm.frame(...w.sunshineAudit.yard.shed);
const t=new Zone.Walker(f,new Zone.Field());t.motion=0;
const checks={};
function check(name,path,height=0){
 assert(t.go({view:[path[0][0],path[0][1],path[1][0],1.77,path[1][1]]}));
 assert(Zone.dist(...path[0],t.x,t.z)<.001,'start moved: '+name);
 t.held.add('KeyW');
 let total=0;
 // Do not call go or safe again when the direction changes.
 for(const point of path.slice(1)){
   const [u,v]=point,x=t.x,z=t.z,L=Zone.dist(u,v,x,z);
   t.yaw=Math.atan2(x-u,z-v);
   for(let left=L;left>1e-8;left-=2.9/60){
     const y=t.y;
     t.walk(Math.min(1/60,left/2.9));
     assert(t.free(t.x,t.z)&&Math.abs(t.y-y)<.061,name);
   }
   const error=Zone.dist(u,v,t.x,t.z);
   assert(error<.00001,name+' stopped at '+[t.x,t.z]+' instead of '+point);
   total+=L;
 }
 const h=t.floor(t.x,t.z)-f.groundY(t.x,t.z);
 assert(Math.abs(h-height)<.0001,name+' incorrect floor');
 checks[name]={m:+total.toFixed(3),h:+h.toFixed(3)};
}
const route=[frames.ivushka,[493.296,256.886],[403.494,128.614],[343.12,168.79],
  w.sunshineAudit.yard.gate,F.p(19.272,.865),F.p(6.822,.921),frames['sunshine-piano']];
check('walk',route);check('reverse',[...route].reverse());
assert(Math.abs(checks.walk.m-272.942)<.002);
assert.equal(checks.walk.m,checks.reverse.m);
check('stairs1',[P.p(.981,.791),P.p(8.305,.791)],3.796);
check('stairs2',[s[6].p(16.014,.791),s[6].p(8.604,.791)],3.796);
check('stairs3',[N.p(7.701,.798),N.p(1.171,.798)],3.796);
check('stairs4',[N.p(7.701,.798),N.p(14.217,.798)],3.796);
check('shelter',[Y.p(4.292,.135),Y.p(-2.919,.135)],.099);
check('back',[N.p(2.073,12.589),N.p(2.073,2.389)]);
check('gate',[F.p(19.24,12.035),F.p(19.24,-7.821)]);
check('street',map.roads.find(o=>o.id==='w279284204').points);
assert(!f.free(...F.p(5.117,-.321))&&!f.free(...F.p(35.344,9.58)),'solid wall and fence');
const treeHash=require('node:crypto').createHash('sha256').update(JSON.stringify(w.trees)).digest('hex');
console.log(JSON.stringify({relief:!!f.elevation,trees:w.trees.length,field:f.shapes.length,treeHash,checks}));
})();
