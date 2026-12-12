import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { seesReflectingGround } from '../src/reflections.js'

test('Mirror pass is skipped only when every corner ray is above the horizon',()=>{
  let guaranteed=0, needed=0
  for(const [fov,aspect] of [[64,16/9],[82,.55],[72,1.3]])for(const yaw of [-2.7,0,1.2]){
    const c=new T.PerspectiveCamera(fov,aspect,.115,2100)
    c.position.set(1,1.69,1)
    for(const roll of [-.09,0,.09])for(let pitch=-1.42;pitch<1.46;pitch+=.034){
      c.rotation.set(pitch,yaw,roll,'YXZ')
      const a=Math.tan(fov*Math.PI/360)
      const rays=[-1,1].flatMap(x=>[-1,1].map(y=>
        new T.Vector3(a*aspect*x,a*y,-1).applyQuaternion(c.quaternion).y))
      const minimum=Math.min(...rays), visible=seesReflectingGround(c)
      if(minimum<0){assert.ok(visible);needed++}
      if(minimum>.01){assert.ok(!visible);guaranteed++}
    }
    c.position.y=.6
    c.rotation.x=1.42
    assert.ok(seesReflectingGround(c),'near water level the conservative path is retained')
  }
  assert.ok(guaranteed>300&&needed>300)
})
