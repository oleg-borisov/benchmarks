import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Walkable, contains } from '../src/geography.js'
import { palaceId, squareLimits } from '../src/palaceArea.js'
import { places, initialPlace } from '../src/places.js'

const data=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const areas=data('areas'), square=squareLimits(areas)
const [ring]=square.rings

test('Palace Square uses the mapped outline; all bookmarks stay in the allowed area',()=>{
  assert.equal(areas.find(a=>a.id===palaceId).name,'Дворцовая площадь')
  assert.equal(ring.length,46)
  assert.ok(places.every(p=>square.contains(p.x,p.z,.34)))
  assert.equal(initialPlace('7'),7)
  for(const invalid of ['8','15','-1','1e9','2.1',' ',null])assert.equal(initialPlace(invalid),0)
  for(const [x,z] of [[94.6,124.1],[-350,243],[304,321],[-192,-230],[-25,-154],[322,-5]]) {
    assert.equal(square.contains(x,z),false)
    assert.equal(new Walkable(square).clear(x,z),false)
  }
  assert.equal(square.contains(NaN,0),false)
  assert.equal(square.contains(Infinity,0),false)
  assert.throws(()=>squareLimits([]),/Missing Palace Square boundary/)
})

test('All 46 sides block walking and teleport placement with an inset for the player',()=>{
  const coll=new Walkable(square)
  let tested=0
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i], [u,v]=ring[(i+1)%ring.length]
    const len=Math.hypot(u-x,v-z)
    const mx=(x+u)/2,mz=(z+v)/2
    const px=(z-v)/len,pz=(u-x)/len
    const direction=contains(mx+px*.01,mz+pz*.01,square.rings)?1:-1
    const q={x:mx-px*.31*direction,z:mz-pz*.31*direction}
    assert.equal(coll.clear(q.x,q.z),false, `exterior of segment ${i}`)
    assert.equal(coll.clear(mx,mz),false)
    // A very narrow point in a mapped polygon may not fit a body. Walk
    // real adjacent lines on the other segments, then verify the entire ring.
    const inset=[.65,.85,1.2,2,3].find(d=>coll.clear(mx+px*d*direction,mz+pz*d*direction))
    if(inset){
      const start={x:mx+px*inset*direction,z:mz+pz*inset*direction}
      coll.move(start,-px*(inset+1)*direction,-pz*(inset+1)*direction)
      assert.ok(square.contains(start.x,start.z,.34), `movement leaked through segment ${i}`)
      tested++
    }
    const near=coll.nearest(q.x,q.z,4)
    if(near)assert.ok(square.contains(...near,.34))
  }
  assert.ok(tested>=42, `only ${tested}/46 sides admit a full body probe`)
})
