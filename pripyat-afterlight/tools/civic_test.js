/* node tools/civic_test.js — geometry checks independent of a browser or GPU. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const api = {};
const file = path.join(__dirname, '..', 'monuments.js');
vm.runInNewContext(fs.readFileSync(file, 'utf8'), {window:api});
const origin = {buildPolissya:[66.815,-106.89], buildEnergetik:[-68.887,-65.433],
                buildRestaurant:[53.075,-81.068]};
for(const method of Object.keys(origin)) {
  const calls = {};
  const b = {};
  for(const [name,n] of Object.entries({box:6,plane:5,block:4,rod:7,ball:6,label:0})){
    calls[name] = [];
    b[name] = (...args) => {
      assert(args.slice(0,n).every(Number.isFinite), name+' has a non-finite value');
      if(['box','ball','plane'].includes(name)) assert(args.slice(3,n).every(x=>x>0));
      if(name==='block') assert(args[2]>0 && args[3]>0);
      if(name==='rod') assert(args[6]>0);
      calls[name].push(args);
    };
  }
  const envelope = api[method](b);
  assert(envelope.width>0 && envelope.height>0 && envelope.depth>0);
  assert(calls.block.length>0);
  assert(api.nearCentreGlass(...origin[method]));
  const glass = calls.plane.filter(p=>p[6]==='vitre');
  assert(glass.length>10);
  if(method==='buildPolissya'){
    assert(glass.some(p=>p[1]>5 && p[2]<-5));
    assert(glass.some(p=>p[1]>5 && p[2]>5));
    assert(calls.box.filter(p=>p[7]==='hotelPanel').length===226);
    assert(!calls.box.some(p=>p[7]==='glass'));
  }
  if(method==='buildEnergetik') {
    assert(calls.box.filter(p=>p[7]==='palaceBand').length===53);
    assert(calls.box.filter(p=>p[7]==='palaceLintel').length===46);
  }
  console.log(method, {boxes:calls.box.length,rods:calls.rod.length, glazing:glass.length,
    contact:calls.plane.filter(p=>p[6]==='contact').length,colliders:calls.block.length});
}
assert(!api.nearCentreGlass(620,-681));
