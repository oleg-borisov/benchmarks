'use strict';
// Exercise the real resource-budget controller without relying on a slow GPU.
const assert=require('node:assert/strict');
global.Zone={T:{Vector3:class{normalize(){return this}}}};
require('../render.js');
const adapt=Zone.Painter.prototype.adapt;
const create=quality=>({quality,renderScale:1,slowFrames:0,quickFrames:0,lastAdjust:-Infinity,
  resize(){return this.renderScale}});
const q=create('balanced');
for(let i=1;i<=200;i++)adapt.call(q,63,i*63);
assert.equal(q.renderScale,.56);
for(let i=1;i<=5000;i++)adapt.call(q,1000/60,20000+i*1000/60);
assert.equal(q.renderScale,1);
let frames=0;for(let i=1;i<=600;i++)if(adapt.call(q,i%3===0?36:20,110000+i*20))frames++;
assert.equal(frames,0);
for(const name of ['low','native','ultra']){
 const fixed=create(name);
 for(let i=1;i<=100;i++) assert.equal(adapt.call(fixed,120,i*120),false);
 assert.equal(fixed.renderScale,1);
}
console.log('PASS: balanced lowers quickly, recovers gradually, ignores isolated spikes; fixed modes unchanged');
