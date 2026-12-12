'use strict';
// Regression: the three parts of the public embankment share one local
// foundation without expanding the flat pad to the middle of the river.
const assert=require('node:assert/strict');
global.window=global;
require('../pripyat-map.js');
require('../elevation-grid.js');
require('../terrain.js');
const {buildings,areas}=PRIPYAT_MAP;
const ids=['w209878496','w531017927','w531017918'];
const all=[];
for(const id of ids){
 const site=[...buildings,...areas].find(p=>p.id===id);
 assert(site,id);
 const samples=site.points.map(([x,z])=>cityElevation(x,z));
 all.push(...samples);
 assert(Math.max(...samples)-Math.min(...samples)<.06,id);
}
assert(Math.max(...all)-Math.min(...all)<.06,'one shared pad');
assert(Math.abs(cityElevation(534,-216)+5.15)<.03,'previous café datum');
assert(cityElevation(650,-260)<Math.min(...all)-3,'open water retained');
assert(cityElevation(-204,-701)>2,'school slope retained');
console.log('PASS, all three embankment contours; delta',Math.max(...all)-Math.min(...all));
