import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {makeVisibility, motionBudget, frameQueue} from '../src/performance.js'

test('One slow frame, a pause and the first frame back cannot reduce resolution',()=>{
  const budget=motionBudget()
  assert.equal(budget.sample(16,true),1)
  assert.equal(budget.sample(300,true),1)
  budget.pause()
  assert.equal(budget.sample(3500,true),1)
  assert.equal(budget.sample(26,true),1)
})

test('Sustained slow motion adapts; stills, fast hardware and reset restore full size',()=>{
  const budget=motionBudget()
  let scale
  for(let i=0;i<20;i++)scale=budget.sample(66,true)
  assert.equal(scale,.55)
  assert.equal(budget.sample(120,false),.55)
  assert.equal(budget.sample(160,false),1)
  assert.equal(budget.sample(16,true),.55)
  for(let i=0;i<305;i++)scale=budget.sample(16,true)
  assert.equal(scale,1)
  for(let i=0;i<20;i++)scale=budget.sample(50,true)
  assert.ok(scale<1)
  budget.pause()
  assert.equal(budget.sample(16,false),1)
  budget.reset()
  assert.equal(budget.sample(16,true),1)
})

test('Range and LOD use the nearest instance in a transformed batch; Ultra keeps full geometry',()=>{
  const scene=new T.Scene(),group=new T.Group()
  group.position.set(200,0,50);group.rotation.y=Math.PI/2
  scene.add(group)
  const full=new T.BoxGeometry(2,2,2),far=new T.BoxGeometry()
  const mesh=new T.InstancedMesh(full,new T.MeshBasicMaterial(),2)
  mesh.setMatrixAt(0,new T.Matrix4().makeTranslation(0,0,-100))
  mesh.setMatrixAt(1,new T.Matrix4().makeTranslation(0,0,100))
  mesh.userData.range=200
  mesh.userData.lod={at:100,far}
  group.add(mesh)
  const update=makeVisibility(scene)
  update(new T.Vector3(100,0,40),'balanced')
  assert.equal(mesh.geometry,full)
  update(new T.Vector3(100,0,-70),'balanced')
  assert.equal(mesh.geometry,far)
  assert.equal(mesh.visible,true)
  update(new T.Vector3(100,0,-70),'ultra')
  assert.equal(mesh.geometry,full)
  update(new T.Vector3(200,0,-180),'balanced')
  assert.equal(mesh.visible,false)
  update(new T.Vector3(300,0,60),'balanced')
  assert.equal(mesh.visible,true)
  assert.equal(mesh.geometry,full)
})

test('A busy GPU coalesces frames, never blocks, and releases completed fences in order',()=>{
  let next=0,completed=0
  const released=[]
  const q=frameQueue({
    SYNC_GPU_COMMANDS_COMPLETE:1,TIMEOUT_EXPIRED:2,
    fenceSync(){return ++next},
    clientWaitSync(sync,flags,timeout){
      assert.equal(flags,0)
      assert.equal(timeout,0)
      return sync<=completed?3:2
    },
    deleteSync(sync){released.push(sync)},
  })
  for(let i=0;i<20;i++)if(q.hasRoom())q.mark()
  assert.equal(next,2)
  assert.deepEqual(released,[])
  completed=1
  assert.ok(q.hasRoom())
  q.mark()
  assert.equal(q.hasRoom(),false)
  assert.deepEqual(released,[1])
  completed=3
  assert.ok(q.hasRoom())
  assert.deepEqual(released,[1,2,3])
})
