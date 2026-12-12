// Offline geometric checks against the same land that the walk loads.
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { readFileSync } from 'node:fs';
import { createLand, JUBILEE } from '../../src/land.js';
import { buildSuspension } from '../../src/suspension.js';

const data = file => JSON.parse(readFileSync(new URL('../../data/'+file,import.meta.url), 'utf8'));
const land = createLand(data('map.json'), data('dem.json'));
const {length,width,from,y} = JUBILEE;
const model = buildSuspension(length,width,{},(u,v)=>land.ground(...from(u,v))-y-.04);
model.updateMatrixWorld(true);
const bulbMaterial=model.getObjectByName('Гирлянды и плафоны').material;
const printMaterial=model.getObjectByName('Афиша • Орёл').material;
const deck=model.getObjectByName('Покрытие');
assert.equal(deck.material.lightMap.channel,1);
assert.ok(deck.geometry.attributes.uv1);
model.userData.setDusk(true);
const lit=bulbMaterial.emissiveIntensity;
assert.ok(lit>1 && printMaterial.emissiveIntensity>0 && deck.material.lightMapIntensity>0);
model.userData.setDusk(false);
assert.ok(bulbMaterial.emissiveIntensity<lit && printMaterial.emissiveIntensity===0 && deck.material.lightMapIntensity===0);
let triangles=0;
for(const mesh of model.children) {
  const g=mesh.geometry;
  triangles += (g.index?.count ?? g.attributes.position.count)/3;
  for(const [key,attr] of Object.entries(g.attributes)) {
    assert.ok(attr.array.every(Number.isFinite),mesh.name+' '+key);
    assert.equal(attr.count,g.attributes.position.count);
  }
  if(g.index) assert.ok(g.index.array.every(v=>v<g.attributes.position.count),mesh.name);
}
const ray = new Raycaster();
const dressing = model.getObjectByName('Облицовка откосов у моста');
const check = [deck,dressing];
assert.ok(deck && dressing);
let probes=0;
for(const u of [-1.33,0,1.33]) {
  for(let i=0; i<=112; ++i) {
    const v=(i/112-.5)*(length-.12);
    ray.set(new Vector3(u,1.55,v),new Vector3(0,-1,0));
    const hit=ray.intersectObjects(check,false)[0];
    assert.ok(hit && hit.object===deck && Math.abs(hit.point.y)<.012, 'surface intruding at '+[u,v]);
    ++probes;
  }
}
console.log('OK: %d deck probes, %d draw batches, %d triangles',probes,model.children.length,triangles);
