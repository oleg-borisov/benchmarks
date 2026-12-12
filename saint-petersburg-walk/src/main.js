import { addWinterCanal } from './winterCanal.js'
import { addFrontages } from './frontages.js'
import { addKazan } from './kazan.js'
import { makeReflections } from './reflections.js'
import * as T from 'three'
import { setupUI } from '../interface.js'
import { setupMap } from '../map.js'
import { Walkable, project, clamp } from './geography.js'
import { createEnvironment } from './environment.js'
import { addBlocks } from './facades.js'
import { addGround, surfaceData } from './ground.js'
import { addIronwork } from './ironwork.js'
import { addStreet } from './street.js'
import { makeVisibility, motionBudget, frameQueue } from './performance.js'
import { makeOptics } from './optics.js'
import { addPalaceSquare } from './landmarks.js'
import { addAdmiralty } from './admiralty.js'
import { controls } from './motion.js'
import { ambience } from './audio.js'
import { places, initialPlace } from './places.js'
import { squareLimits } from './palaceArea.js'
import { cityDataLoader } from './cityData.js'

const canvas=document.querySelector('#world')
const params=new URLSearchParams(location.search)
const loadCityData=cityDataLoader()
const defaults={
  dayTime:.72,exposure:0,motion:matchMedia('(prefers-reduced-motion: reduce)').matches?0:.35,
  lens:.24,quality:'balanced',sharpness:.52,flashlight:false,bounce:true,sunshafts:true,
  reflections:true,sound:true,
}
const options={...defaults}
const qualityKey='petersburg-walk:quality'
const isQuality=value=>['low','balanced','high','ultra'].includes(value)
try {
  const saved=localStorage.getItem(qualityKey)
  if(isQuality(saved))options.quality=saved
}catch{/* Storage can be disabled in embedded or private browsing contexts. */}
if(isQuality(params.get('quality')))options.quality=params.get('quality')
const player={...places[0]}, collider=new Walkable()
const audio=ambience(options)
let map,env,rain,street,inputs,renderer,optics,scene,camera,ready=false,dirty=true,last=0,placeIndex=0
let fallback=false,panels,clock=0,qualityScale=1,limit
let visibility,fullWidth,fullHeight,scaleNow=1,idleMs=0,queue,pendingMs=0
const budget=motionBudget()
const lastPosition=new T.Vector3(),lastOrientation=new T.Quaternion()
const ui=setupUI({options,places,actions:{
  play(){if(fallback)return;inputs?.lock();audio.state(true);dirty=true},
  pause(){inputs?.stop();audio.state(false);dirty=true},
  update, teleport, screenshot,
  reset(){Object.assign(options,defaults);teleport(0);update('quality')},
  map(){map?.open()},
}})

function update(key) {
  if(key==='sound')audio.state(ui.isPlaying()&&!map?.isOpen())
  if(key==='quality'){
    try{localStorage.setItem(qualityKey,options.quality)}catch{/* No persistent storage. */}
    resize()
  }
  if(key==='dayTime'||key==='quality'||key==='flashlight'||key==='bounce'||key==='reflections'){
    const relight=key==='dayTime'||key==='quality'
    env?.apply(relight)
    if(street&&relight)street(env.common.daylight.value)
    rain?.invalidate()
  }
  dirty=true
}
function jump(x,z){
  if(!limit?.contains(x,z))return false
  const valid=collider.nearest(x,z,12)
  if(!valid||fallback)return false
  player.x=valid[0];player.z=valid[1];player.pitch=.045
  dirty=true;return true
}
function teleport(index) {
  const pos=places[index]
  if(!pos)return
  placeIndex=index
  Object.assign(player,pos)
  ui.setPlace(index)
  dirty=true
  if(fallback)panels.choose(index)
}
function resize(){
  if(!renderer||!camera)return
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)
  camera.aspect=w/h
  camera.fov=clamp(64+Math.max(0,1.4-camera.aspect)*24,64,88)
  camera.updateProjectionMatrix()
  const scale=({low:.60,balanced:Math.min(devicePixelRatio,1.24),high:Math.min(devicePixelRatio,2.4),ultra:Math.max(1.5,Math.min(devicePixelRatio*1.35,2.8))})[options.quality]
  const max=({low:650000,balanced:1720000,high:4050000,ultra:7900000})[options.quality]
  qualityScale=Math.min(scale,Math.sqrt(max/w/h))
  fullWidth=Math.max(2,Math.round(w*qualityScale))
  fullHeight=Math.max(2,Math.round(h*qualityScale))
  budget.reset()
  setScale(1)
  rain?.resize(fullWidth,fullHeight)
  renderer.shadowMap.enabled=options.quality!=='low'
  dirty=true
}
function setScale(scale){
  scaleNow=scale
  const w=Math.max(2,Math.round(fullWidth*scale)),h=Math.max(2,Math.round(fullHeight*scale))
  renderer.setSize(w,h,false)
  optics.resize(w,h)
  ui.setDimensions(w,h)
}
function drawFrame(dt=0,interval=0) {
  inputs.simulate(dt,collider,camera,audio)
  // Controls and collisions keep running when the GPU is busy. Submit only
  // the newest pose and adapt to the actual interval between rendered views.
  if(interval&&!queue.hasRoom()){pendingMs+=interval;return}
  if(interval)interval+=pendingMs
  pendingMs=0
  const moving=!camera.position.equals(lastPosition)||!camera.quaternion.equals(lastOrientation)
  lastPosition.copy(camera.position);lastOrientation.copy(camera.quaternion)
  const scale=interval&&options.quality==='balanced'?budget.sample(interval,moving):1
  if(scale!==scaleNow){setScale(scale);dirty=true}
  // Keep sampling controls at full speed. Only water animates when still.
  idleMs+=interval
  if(interval&&!moving&&!dirty&&idleMs<50)return
  idleMs=0
  env.tick(clock)
  scene.userData.pavingDetail(camera.position,options.quality)
  scene.userData.canopyDetail(camera.position,options.quality)
  scene.userData.cityDetail?.(camera.position,options.quality)
  visibility(camera.position,options.quality)
  rain.draw()
  optics.render()
  if(interval)queue.mark()
  dirty=false
}
async function screenshot(){
  if(fallback)return false
  rain.invalidate()
  drawFrame(0)
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.962))
  if(!blob)throw new Error('Empty frame')
  const url=URL.createObjectURL(blob),link=document.createElement('a')
  link.download='Петербург – '+places[placeIndex].name+'.jpg';link.href=url
  link.click();setTimeout(()=>URL.revokeObjectURL(url),20000)
}
function frame(now){
  if(!ready||fallback)return
  requestAnimationFrame(frame)
  if(document.hidden||map.isOpen()){last=0;budget.pause();return}
  const interval=last?now-last:0
  if(!ui.isPlaying()){
    last=0;budget.pause()
    if(dirty)drawFrame()
    return
  }
  last=now
  const dt=clamp(interval/1000,0,.175)
  clock+=dt
  drawFrame(dt,interval)
}
const yieldToPage=()=>new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
async function stage(percent,label){
  ui.onProgress(percent,label)
  await yieldToPage()
}
function mountMap(data){
  limit??=squareLimits(data.areas)
  map=setupMap({data,places,player,ui,limit,
    onOpen(){inputs?.stop();audio.state(false)},
    onClose(){if(ui.isPlaying()&&!fallback){audio.state(true);inputs?.lock()}dirty=true},
    onTravel:jump,
  })
}
async function openGalleryMap(){
  try {
    const data=await loadCityData()
    if(!map)mountMap(data)
    map.open()
  }catch(e){
    console.error(e)
    ui.toast('Не удалось загрузить карту. Попробуйте ещё раз.')
  }
}
async function start(){
  await stage(.08,'Читаем план города')
  const gl=params.has('gallery')?null:canvas.getContext('webgl2',{alpha:false, antialias:false,powerPreference:'high-performance'})
  if(!gl){
    fallback=true
    const {openGallery}=await import('./gallery.js')
    panels=openGallery({canvas,places,ui,openMap:openGalleryMap,goTo:teleport})
    Object.assign(player,places[panels.getIndex()]); ui.ready()
    return
  }
  const inputsReady=Promise.all([loadCityData(),surfaceData()])
  queue=frameQueue(gl)
  renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false,antialias:false})
  renderer.shadowMap.type=T.PCFSoftShadowMap
  scene=new T.Scene()
  camera=new T.PerspectiveCamera(64,1,.115,2100)
  const missing=[]
  let resolveTextures
  const loaded=new Promise(r=>resolveTextures=r)
  let sealed=false
  const manager=T.DefaultLoadingManager
  manager.onError=url=>missing.push(url)
  manager.onLoad=()=>{if(sealed)resolveTextures()}
  manager.itemStart('city:build')
  env=createEnvironment(scene,camera,options)
  optics=makeOptics(renderer,camera,scene,env,options)
  resize()
  const [data,surfaces]=await inputsReady
  const {buildings,areas,roads}=data
  limit=squareLimits(areas);collider.limit=limit
  await stage(.21,'Мостовые, реки и мосты')
  const level=new T.Group();scene.add(level)
  scene.userData.pavingDetail=addGround(level,surfaces,roads,collider)
  // Let opaque architecture reject expensive pavement samples first.
  level.traverse(m=>{if(m.isMesh)m.renderOrder=5})
  rain=makeReflections(renderer,scene,camera,level,env,options)
  resize()
  await stage(.38,'Зимний дворец и Главный штаб')
  const reserved=new Set()
  for (const create of [addPalaceSquare,addAdmiralty,addKazan,addFrontages,addWinterCanal]){
    const result=create(T,scene,project,buildings)
    for(const id of result.exclude)reserved.add(id)
    for(const poly of result.obstacles)collider.obstacle([poly])
    await yieldToPage()
  }
  await stage(.56,'Фасады и дворы')
  addBlocks(scene,buildings,reserved,collider)
  await stage(.71,'Сады, фонари и набережные')
  addIronwork(scene,areas,collider)
  street=addStreet(scene,data,collider);street(env.common.daylight.value)
  visibility=makeVisibility(scene)
  sealed=true;manager.itemEnd('city:build')
  await stage(.84,'Загружаем фотографии и фактуры')
  await loaded
  if(missing.length)throw Error('Missing images: '+missing.join(', '))
  for(const p of places){
    const spawn=collider.nearest(p.x,p.z,70)
    if(!spawn)throw Error('Unreachable location: '+p.name)
    ;[p.x,p.z]=spawn
  }
  mountMap(data)
  inputs=controls({canvas,player,ui,options,settings:update,map:()=>map})
  teleport(initialPlace(params.get('place')))
  await stage(.94,'Выставляем свет')
  if(params.has('time')){options.dayTime=clamp(Number(params.get('time'))||0,0,1);update('dayTime')}
  drawFrame()
  await yieldToPage()
  ui.ready()
  ready=true
  requestAnimationFrame(frame)
  if(params.has('diagnostics')){
    window.walkTest={player,places,ui,options,collider,drawFrame,renderer,scene,camera,teleport,jump,update,ready,env}
  }
}
window.addEventListener('resize',resize)
canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault();ready=false;ui.error('Браузер освободил видеопамять. Перезапустите прогулку.')
})
start().catch(e=>{console.error(e);ui.error('Не удалось собрать сцену. Проверьте подключение и повторите загрузку.')})
