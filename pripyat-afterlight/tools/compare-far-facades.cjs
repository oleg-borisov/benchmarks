const replacements=[["    let front=0,best=-1;","    const profile=apartment&&window.residentialProfile?.(a);\n    let front=0,best=-1;"],["      const blank=L<(apartment?12.3:4.7)||retail;","      // Use the near model's own wall axes for stepped residential outlines.\n      const run=profile?.runs&&contour===p ? profile.runs[i]||'_' : null;\n      const blank=run ? /^_+$/.test(run) : L<(apartment?12.3:4.7)||retail;"],["      wallSurface(w,A,B,.02,h+.12,blank?'endwall':'panel',tint,units*.25,levels*.25,(i%4)*.25);","      const axes=run&&!blank ? run.length : units;\n      wallSurface(w,A,B,.02,h+.12,blank?'endwall':'panel',run?profile.wall:tint,axes*.25,levels*.25,(i%4)*.25);"],["        if(span<2.1)continue;\n        const x=left+span*.5;","        if(span<2.1)continue;\n        // Preserve the city seed even when replacing a random balcony stack.\n        if(run){for(let k=1;k<levels;k+=2)R();continue;}\n        const x=left+span*.5;"],["      if(L>20){","      if(run){\n        const step=L/run.length, pitch=profile.pitch||(levels===9?2.7:2.694), base=levels===9?.801:.759;\n        for(const m of run.matchAll(/[Gg]+|R+|[SL]/g)){\n          const x=(m.index+m[0].length/2)*step-L/2;\n          if(/[SL]/.test(m[0])){\n            wall.box(x,1.29,.19,1.83,2.48,.46,0x282420,'wood');\n            wall.box(x,2.58,.65,Math.min(step,3),.18,1.45,0x958975,'concrete');\n            continue;\n          }\n          // One continuous rail per contiguous loggia group / floor.\n          const open=m[0][0]==='R', z=open?1.06:profile.family==='court60'?.86:.36;\n          for(let k=open?1:0;k<levels;k++)\n            wall.box(x,base+k*pitch+.55,z*.5,step*m[0].length-.14,open?.71:.98,z+.06,open?0x766353:0xbdb9aa,'tile');\n        }\n        continue;\n      }\n      if(L>20){"]];
const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs'), crypto=require('node:crypto');
const read=f=>fs.readFileSync(f,'utf8');
global.window=global; vm.runInThisContext(read('vendor/three.min.js')); for(const f of ['pripyat-map.js','project-matches.js','survey-homes.js'])vm.runInThisContext(read(f));
vm.runInThisContext(read('residences.js').replace('  window.buildResidence =','  window.C = contour;window.buildResidence ='));
const homes=PRIPYAT_MAP.buildings.filter(b=>['residential','dormitory','apartments'].includes(b.type));
let src=read('city.js');
const urban=src=>{
 vm.runInThisContext(read('geometry.js'));
 vm.runInThisContext(src.replace("  w.flush();w.layer='detail';w.cell=170;",'  w.flush();return;'));
 const w=new Zone.World(new THREE.Group(),new Proxy({},{get:()=>new THREE.MeshBasicMaterial()}));
 Zone.town(w,{buildings:homes});
 const entries=w.apartments.map(({a,low})=>{
  const hash=crypto.createHash('sha256');let tris=0;
  for(const {node} of low.nodes){
    const g=node.geometry;tris+=(node.count||1)*(g.index?.count||g.attributes.position.count)/3;
    hash.update(node.name);
    for(const att of [g.attributes.position,g.attributes.color,g.attributes.uv,node.instanceMatrix,node.instanceColor]){
      if(!att) continue;
      assert(att.array.every(Number.isFinite));
      hash.update(Buffer.from(att.array.buffer));
    }
  }
  return {id:a.id,hash:hash.digest("hex"),batches:low.nodes.length,tris};
 });
 return {seed:Zone.rand(),entries};
};
const patched=urban(src);
for(const [x,y] of replacements){assert.equal(src.split(y).length,2,y);src=src.replace(y,x)}
const orig=urban(src);
assert.equal(orig.seed,patched.seed);assert.equal(orig.entries.length,homes.length);
let n=0,runs=0; const totals=[0,0,0,0]; let increased=0;
for(let i=0;i<homes.length;i++){
 const a=homes[i],prof=residentialProfile(a), old=orig.entries[i],rev=patched.entries[i];
 assert.equal(old.id,a.id);assert.equal(rev.id,a.id);
 if(!prof?.runs){assert.deepEqual(old,rev,a.id);continue;}
 const faces=C(a.points,false,prof.keepNodes);
 assert.equal(faces.length,a.points.length);
 assert(faces.every((f,k)=>f.p===a.points[k]),a.id);
 runs+=Object.keys(prof.runs).length;
 assert.notEqual(old.hash,rev.hash,a.id);
 n++;totals[0]+=old.tris;totals[1]+=rev.tris;totals[2]+=old.batches;totals[3]+=rev.batches;
 if(rev.tris>old.tris||rev.batches>old.batches){increased++; console.log(a.id,old.tris,rev.tris,old.batches,rev.batches)}
}
console.log({n,runs,totals,increased,seed:patched.seed});

