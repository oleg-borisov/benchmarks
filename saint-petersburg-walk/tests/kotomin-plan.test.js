import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Walkable } from '../src/geography.js'
import { along, kotominId, kotominPlan, mainAxes, porticoes } from '../src/kotomin-plan.js'

const data=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const building=data('buildings').find(b=>b.id===kotominId)
const links=data('roads')
const plan=kotominPlan(building)
const walk=new Walkable()
plan.volumes.forEach(v=>walk.obstacle(v))

test('Kotomin: archival upper window pitches, reversed court edges and paired colonnades',()=>{
  const {westAxes,eastAxes,west,east,eastStart,nevsky}=plan
  assert.deepEqual([westAxes.length,mainAxes(nevsky.L).length,eastAxes.length],[11,31,13])
  assert.equal(westAxes[5],west.s)
  assert.equal(eastAxes[6],eastStart.L+east.s)
  for(const {a,b,centres} of porticoes(nevsky.L)){
    assert.equal(centres.length,4)
    assert.ok(centres.every(s=>s>a&&s<b))
    assert.ok(walk.clear(...nevsky.p((a+b)/2,-.4)))
    assert.equal(walk.clear(...nevsky.p((a+b)/2,-1.5)),false)
    assert.equal(walk.clear(...nevsky.p(a-.7,-.5)),false)
  }
})

test('Kotomin: both covered OSM links remain passable through the base, not into the solid wings',()=>{
  for(const [id,street,yard] of [['w1483768147',plan.west,plan.westYard],
    ['w1483768155',plan.east,plan.eastYard]]){
    const road=links.find(r=>r.id===id)
    assert.equal(road.tunnel,true)
    for(const [i,frame] of [street,yard].entries()){
      const [x,z]=frame.p(frame.s)
      assert.ok(Math.hypot(x-road.path[i][0],z-road.path[i][1])<.006)
    }
    for(let i=0;i<=100;i++){
      const t=i/100
      assert.equal(walk.clear(...along(...road.path,t)),true)
      for(const d of [-1,1]){
        const sample=w=>along(street.p(street.s+d*w),yard.p(yard.s-d*w),t)
        assert.ok(walk.clear(...sample(1)))
        assert.equal(walk.clear(...sample(1.7)),false)
      }
    }
  }
})
