import { clamp } from './geography.js'

export function controls({canvas,player,ui,options,settings,map}) {
  const keys=new Set(), touch={}, joy=document.querySelector('#joystick'),stick=document.querySelector('#stick')
  let side=0,forward=0,drag=null,eye=1.69,phase=0,speed=0, lastLock=0, newLock=false, atSquareEdge=false
  function active(){return ui.isPlaying()&&!map()?.isOpen()}
  async function lock() {
    if(matchMedia('(pointer:coarse)').matches||!canvas.requestPointerLock||!active())return
    if(document.pointerLockElement||performance.now()-lastLock<1300)return
    newLock=true
    try{await canvas.requestPointerLock()}catch{/* A sandboxed frame can still use mouse drag. */}
  }
  function stop(){
    side=forward=speed=0;drag=null
    keys.clear();for(const id in touch)delete touch[id]
    joy.classList.remove('used')
    if(document.pointerLockElement===canvas)document.exitPointerLock()
  }
  document.addEventListener('pointerlockchange',()=>{
    if(!document.pointerLockElement){
      lastLock=performance.now()
      if(active())ui.pause()
    }
  })
  function look(x,y,sensitivity=.0024){
    player.yaw-=x*sensitivity
    player.pitch=clamp(player.pitch-y*sensitivity,-1.47,1.48)
  }
  function toggle(k){options[k]=!options[k];settings(k,options[k]);ui.sync()}
  document.addEventListener('keydown',e=>{
    if(map()?.isOpen()){
      if(e.code==='KeyM'||e.code==='Escape'){e.preventDefault();map().close()}
      return
    }
    if(!active())return
    if(e.ctrlKey||e.altKey||e.metaKey)return
    if(e.code==='Tab')return
    if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
    if(e.repeat)return
    if(e.code==='Escape'){ui.pause();return}
    if(e.code==='KeyM'){map().open();return}
    if(e.code==='KeyF'&&e.shiftKey){
      if(document.fullscreenElement)document.exitFullscreen()
      else document.documentElement.requestFullscreen?.().catch(()=>ui.toast('Полный экран недоступен в этом окне'))
      return
    }
    if(e.code==='KeyF'){toggle('flashlight');return}
    if(e.code==='KeyG'){toggle('bounce');ui.toast(options.bounce?'Отражённый свет включён':'Отражённый свет выключен');return}
    keys.add(e.code)
  })
  document.addEventListener('keyup',e=>keys.delete(e.code))
  window.addEventListener('blur',()=>{keys.clear();if(active())ui.pause()})
  canvas.addEventListener('pointerdown',e=>{
    if(!active())return
    if(e.pointerType==='mouse'){
      drag=[e.clientX,e.clientY]
      if(!document.pointerLockElement)lock()
      return
    }
    canvas.setPointerCapture(e.pointerId)
    const walk=e.clientX<innerWidth*.46
    touch[e.pointerId]={walk,x:e.clientX,y:e.clientY}
    if(walk){
      joy.style.left=e.clientX+'px';joy.style.top=e.clientY+'px'
      stick.style.transform='translate(0,0)';joy.classList.add('used')
    }
  })
  document.addEventListener('mousemove',e=>{
    if(!active())return
    if(document.pointerLockElement===canvas){
      if(newLock&&(e.movementX||e.movementY)){
        // Some browsers report the system cursor's recentering as camera input.
        newLock=false
        if(Math.max(Math.abs(e.movementX),Math.abs(e.movementY))>60)return
      }
      look(e.movementX,e.movementY);return
    }
    if(drag&&e.buttons===1){look(e.clientX-drag[0],e.clientY-drag[1],.0042);drag=[e.clientX,e.clientY]}
  })
  canvas.addEventListener('pointermove',e=>{
    if(!active())return
    const t=touch[e.pointerId]
    if(!t)return
    const dx=e.clientX-t.x,dy=e.clientY-t.y
    if(t.walk){
      const size=Math.max(42,Math.hypot(dx,dy))
      side=dx/size;forward=-dy/size
      stick.style.transform='translate('+(side*35)+'px,'+(-forward*35)+'px)'
    }else{
      look(dx,dy,2.4/Math.min(innerWidth,innerHeight));t.x=e.clientX;t.y=e.clientY
    }
  })
  function up(e){
    if(e.pointerType==='mouse')drag=null
    if(touch[e.pointerId]?.walk){side=forward=0;joy.classList.remove('used')}
    delete touch[e.pointerId]
  }
  document.addEventListener('pointerup',up)
  document.addEventListener('pointercancel',up)
  const pressed=k=>keys.has(k)?1:0
  function simulate(dt,collider,camera,audio) {
    const walk=active()
    const crouch=walk&&pressed('KeyC')
    const hurry=walk&&(pressed('ShiftLeft')||pressed('ShiftRight')||Math.hypot(side,forward)>.94)
    if(walk){
      player.yaw+=(pressed('ArrowLeft')-pressed('ArrowRight'))*dt*1.6
      player.pitch=clamp(player.pitch+(pressed('ArrowUp')-pressed('ArrowDown'))*dt*1.1,-1.47,1.48)
      const f=forward+pressed('KeyW')-pressed('KeyS'),s=side+pressed('KeyD')-pressed('KeyA')
      const d=Math.hypot(f,s),a=player.yaw
      speed=TOWARDS(speed,Math.min(1,d)*(crouch?1.38:hurry?6.6:2.55),dt*16)
      const v=d>0?speed*dt/d:0
      const x=player.x,z=player.z
      const dx=v*(s*Math.cos(a)-f*Math.sin(a)),dz=v*(-f*Math.cos(a)-s*Math.sin(a))
      const outside=d>0&&v>0&&collider.limit&&!collider.limit.contains(x+dx,z+dz,.34)
      if(outside&&!atSquareEdge)ui.toast('Граница прогулки по Дворцовой площади')
      atSquareEdge=outside
      collider.move(player,dx,dz)
      const step=Math.hypot(player.x-x,player.z-z)
      const prev=Math.floor(phase/Math.PI)
      phase+=step*(hurry?2.45:3.85)
      if(Math.floor(phase/Math.PI)!==prev)audio.step(hurry)
    }
    eye=TOWARDS(eye,crouch?1.02:1.69,dt*3.4)
    const k=options.motion*clamp(speed/2.5,0,1)
    camera.position.set(player.x,eye+Math.sin(phase*2)*k*.042,player.z)
    camera.rotation.set(player.pitch+.005*k*Math.sin(phase*2),player.yaw,.012*k*Math.sin(phase),'YXZ')
  }
  return {lock,stop,simulate}
}

const TOWARDS=(from,to,n)=>from+Math.sign(to-from)*Math.min(n,Math.abs(to-from))
