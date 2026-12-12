'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const {stops,clamp,dist}=Zone;
 const canvas=$('frame'),map=$('map'),ctx=map.getContext('2d'),data=window.PRIPYAT_MAP;
 const coarse=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
 const audio=new Zone.Soundscape();
 let renderer,player,mode='loading',previous='intro',current=stops[0],last=0,dirt=true,ready=false,still=false;
 let noticeTimeout,stickId,drag,lockHint=false;
 const mapState={x:-72,z:-150,width:1240};
 const show=(id,on)=>$(id).hidden=!on;
 const pauseFrame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 function stage(label,n){$('stage').textContent=label;$('bar').style.width=n+'%'}
 function toast(text,ms=2300){
   clearTimeout(noticeTimeout);$('notice').textContent=text;show('notice',true);
   noticeTimeout=setTimeout(()=>show('notice',false),ms);
 }
 function nearStop(){
   let best=stops[0],d=Infinity;
   for(const s of stops){
    if(!!s.shore!==!!player.shore)continue;
    const value=dist(player.x,player.z,s.view[0],s.view[1]);if(value<d){best=s;d=value}
   }
   return best;
 }
 function panel(next){
   if(next==='atlas'||next==='panel')previous=mode==='intro'?'intro':'walk';
   mode=next;
   show('loading',false);show('intro',mode==='intro');show('atlas',mode==='atlas');show('panel',mode==='panel');
   show('controls',ready&&(mode==='intro'||mode==='walk'&&!still));show('touchPad',coarse&&mode==='walk'&&!still);
   show('veil',mode==='panel'||mode==='atlas');show('notice',false);
   if(mode!=='walk'){
     if(document.pointerLockElement)document.exitPointerLock();
     if(player.clear)player.clear();
     clearStick();drag=null;
   }
   if(mode==='atlas'){
     current=nearStop();$('description').textContent=current.text;
     for(const btn of $('locations').children)btn.classList.toggle('current',btn.dataset.stop===current.id);
     resetMap();$('atlas').scrollTop=0;
   }
   if(mode==='atlas'||mode==='panel'){
     const dialog=$(mode);dialog.querySelector('.close').focus({preventScroll:true});
   }else if(mode==='intro')document.activeElement?.blur();
   else document.activeElement?.blur();
   audio.volume(mode==='walk');
   last=performance.now();dirt=true;
 }
 function lock(){
   if(coarse||document.pointerLockElement||!canvas.requestPointerLock)return;
   try{const p=canvas.requestPointerLock();if(p?.catch)p.catch(()=>{})}catch{}
 }
 function enter(grab=false){
   if(!ready)return;
   audio.unlock().then(()=>audio.volume(mode==='walk'));
   still=false;panel('walk');
   if(grab)lock();
 }
 function close(){
   if(!ready)return;
   if(previous==='intro')panel('intro');else enter(false);
 }
 function relocate(stop,play=true){
   if(!player.go(stop))return toast('Место занято. Выберите точку рядом.');
   current=stop;
   renderer.place(player.shore);
   resize();dirt=true;
   if(play){enter(false);toast(stop.name)}
 }
 function resize(){
   if(!renderer||!player)return;
   if(mode==='atlas')drawMap();
   $('resolution').textContent=renderer.resize($('quality').value);
   const portrait=innerWidth<innerHeight;
   renderer.cam.fov=portrait?(player.shore?75:82):(player.shore?49:61);
   renderer.cam.updateProjectionMatrix();dirt=true;
 }
 function resetMap(){
   mapState.x=-70;mapState.z=-160;mapState.width=1280;
   if(!player.shore&&(Math.abs(player.x)>535||Math.abs(player.z)>570))mapState.width=2470;
   drawMap();
 }
 function landmark(s){
   if(s.id==='hotel')return [66.8,-106.9];
   if(s.id==='square')return [-41,-45];
   return [s.view[0],s.view[1]];
 }
 function drawMap(){
   const w=map.width,k=w/mapState.width;
   const X=x=>w*.5+(x-mapState.x)*k,Z=z=>w*.5+(z-mapState.z)*k;
   function path(points){
    ctx.beginPath();
    for(let i=0;i<points.length;i++){
     const x=X(points[i][0]),y=Z(points[i][1]);
     if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
    }
   }
   function dot(x,y,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
   ctx.fillStyle='#212824';ctx.fillRect(0,0,w,w);
   ctx.strokeStyle='#495147';ctx.lineWidth=2;ctx.strokeRect(X(-1200),Z(-1200),k*2400,k*2400);
   for(const parcel of data.areas){
     path(parcel.points);ctx.fillStyle={water:'#344b53',wood:'#2a362a',park:'#364336',pedestrian:'#46453c',stadium:'#394530'}[parcel.type]||'#303831';ctx.fill();
   }
   ctx.lineCap=ctx.lineJoin='round';
   for(const r of data.roads){
    path(r.points);ctx.lineWidth=Math.max(1,(Zone.streetWidth[r.type]||3)*k);
    ctx.strokeStyle=ctx.lineWidth>=4?'#686860':'#414c45';ctx.stroke();
   }
   for(const house of data.buildings){
    path(house.points);ctx.fillStyle=house.landmark?'#c5b99d':'#898c80';ctx.fill();
    for(const hole of house.holes||[]){path(hole);ctx.fillStyle='#212824';ctx.fill()}
   }
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 27px Arial';
   for(let i=0;i<stops.length;i++){
    const s=stops[i];if(s.shore)continue;
    const [a,b]=landmark(s),x=X(a),y=Z(b);
    dot(x,y,25,'#232823');dot(x,y,21,current===s?'#ffe9b8':'#ddac67');
    ctx.fillStyle='#282615';ctx.fillText(String(i+1),x,y+1);
   }
   if(!player.shore){
     const x=X(player.x),y=Z(player.z);
     ctx.save();ctx.translate(x,y);ctx.rotate(-player.yaw);
     ctx.fillStyle='#ffffffac';ctx.beginPath();ctx.moveTo(-10,-25);ctx.lineTo(0,-48);ctx.lineTo(10,-25);ctx.closePath();ctx.fill();ctx.restore();
     dot(x+16,y+16,11,'#172223');dot(x+16,y+16,7,'#b3fff5');
   }
   ctx.fillStyle='#e2e4d9';ctx.font='28px monospace';ctx.fillText('С ↑',w-59,51);
   const m=mapState.width>1600?250:mapState.width>650?100:50;
   ctx.fillRect(28,w-38,k*m,3);ctx.textAlign='left';ctx.fillText(m+' м',28,w-65);
   map.dataset.location=player.shore?'bank':player.x.toFixed(2)+','+player.z.toFixed(2);
 }
 function changeZoom(factor){
   mapState.width=clamp(mapState.width*factor,210,2530);drawMap();
 }
 function jump(px,pz){
   const x=(px-.5)*mapState.width+mapState.x,z=(pz-.5)*mapState.width+mapState.z;
   const hit=stops.filter(s=>!s.shore&&dist(x,z,...landmark(s))<mapState.width*.030).sort((a,b)=>dist(x,z,...landmark(a))-dist(x,z,...landmark(b)))[0];
   if(hit)return selectStop(hit);
   if(!ready)return toast('Трёхмерная прогулка требует WebGL 2.');
   if(Math.abs(x)>1180||Math.abs(z)>1180)return toast('Это за краем модели. Выберите точку ближе к центру.');
   relocate({name:'На улицах Припяти',view:[x,z,x-40*Math.sin(player.yaw),2,z-40*Math.cos(player.yaw)]});
 }
 function selectStop(stop){
   if(!ready){
     current=stop;$('description').textContent=stop.text;
     for(const btn of $('locations').children)btn.classList.toggle('current',btn.dataset.stop===current.id);
     if(!stop.shore){mapState.x=stop.view[0];mapState.z=stop.view[1];mapState.width=680}
     drawMap();return;
   }
   relocate(stop);
 }
 function setAtlas(){
  for(const [i,s] of stops.entries()){
   const button=document.createElement('button');button.dataset.stop=s.id;
   const num=document.createElement('span');num.textContent=String(i+1).padStart(2,'0');
   button.append(num,s.name);button.onclick=()=>selectStop(s);
   button.onmouseenter=button.onfocus=()=>{$('description').textContent=s.text};
   $('locations').append(button);
  }
  $('more').onclick=()=>changeZoom(.64);$('less').onclick=()=>changeZoom(1/.64);
  $('center').onclick=()=>{
   if(player.shore)return resetMap();
   mapState.x=player.x;mapState.z=player.z;mapState.width=680;drawMap();
  };
  map.addEventListener('wheel',e=>{e.preventDefault();changeZoom(e.deltaY>0?1.19:.84)},{passive:false});
  let grab;
  map.onpointerdown=e=>{
    map.setPointerCapture(e.pointerId);
    grab={x:e.clientX,z:e.clientY,a:mapState.x,b:mapState.z,moved:false};
  };
  map.onpointermove=e=>{
    if(!grab)return;
    const dx=e.clientX-grab.x,dz=e.clientY-grab.z;
    if(Math.hypot(dx,dz)>4)grab.moved=true;
    if(!grab.moved)return;
    const k=mapState.width/map.getBoundingClientRect().width;
    mapState.x=clamp(grab.a-dx*k,-1140,1140);mapState.z=clamp(grab.b-dz*k,-1140,1140);drawMap();
  };
  map.onpointerup=e=>{
   if(grab&&!grab.moved){const r=map.getBoundingClientRect();jump((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)}
   grab=null;
  };
  map.onpointercancel=()=>{grab=null};
 }
 function apply(){
   if(!renderer)return;
   const u=renderer.finish.uniforms,ev=+$('exposure').value;
   $('ev').textContent=(ev>0?'+':'')+ev.toFixed(1)+' EV';
   u.ev.value=2**ev;u.lens.value=+$('lens').value;u.sharp.value=+$('sharp').value;
   u.shafts.value=$('shafts').checked;
   renderer.hemi.intensity=$('bounce').checked?1.26:.34;
   renderer.reflections=$('reflections').checked;
   renderer.torch.intensity=$('torch').checked?118:0;
   $('torchButton').setAttribute('aria-pressed',String($('torch').checked));
   player.motion=+$('motion').value;
   const enabled=$('sound').checked;
   const begin=!audio.enabled&&enabled;
   audio.enabled=enabled;
   if(begin)audio.unlock();
   audio.volume(mode==='walk');dirt=true;
 }
 function toggle(id){$(id).checked=!$(id).checked;apply()}
 async function full(){
   try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
    else throw Error();
   }catch{toast('Полный экран недоступен в этом браузере.')}
 }
 function photo(){
   if(!ready)return;
   renderer.lastMirror=-Infinity;
   renderer.draw(player,performance.now()/1000);
   canvas.toBlob(blob=>{
    if(!blob)return toast('Не удалось создать кадр.');
    const a=document.createElement('a'),url=URL.createObjectURL(blob);
    a.download='Pripyat-'+nearStop().id+'-'+Date.now()+'.jpg';
    a.href=url;a.click();
    setTimeout(()=>URL.revokeObjectURL(url),20000);
    toast('Кадр без интерфейса · '+$('resolution').textContent);
   },'image/jpeg',.95);
 }
 function clearStick(){
   $('stick').firstElementChild.style.transform='';stickId=null;$('duck').setAttribute('aria-pressed','false');
   if(player){player.jx=player.jy=0}
 }
 function controls(){
  $('start').onclick=()=>enter(true);
  $('settingsButton').onclick=()=>panel('panel');
  $('openAtlas').onclick=$('atlasButton').onclick=()=>panel('atlas');
  $('resume').onclick=()=>enter(false);
  $('veil').onclick=close;
  document.querySelectorAll('.close').forEach(b=>b.onclick=close);
  $('reset').onclick=()=>{relocate(stops[0],false);panel('intro')};
  $('torchButton').onclick=()=>toggle('torch');
  $('fullscreen').onclick=full;$('capture').onclick=$('photo').onclick=photo;
  if(!document.fullscreenEnabled)$('fullscreen').hidden=true;
  $('panel').querySelectorAll('input').forEach(input=>input.oninput=apply);
  $('quality').onchange=resize;
  addEventListener('resize',resize);
  addEventListener('keydown',e=>{
    if(!ready||e.metaKey||e.altKey||e.ctrlKey)return;
    const k=e.code;
    if(mode==='panel'||mode==='atlas'){
      if(k==='Escape'||k==='KeyM'&&mode==='atlas'){e.preventDefault();close()}
      return;
    }
    if(['ArrowLeft','ArrowUp','ArrowDown','ArrowRight','KeyW','KeyS','KeyA','KeyD','KeyC','ShiftLeft','ShiftRight'].includes(k)){
      e.preventDefault();if(mode==='intro')enter(false);player.held.add(k);return;
    }
    if(e.repeat)return;
    if(k==='Escape'&&mode==='walk')panel('panel');
    if(k==='KeyM')panel('atlas');
    if(k==='KeyF')e.shiftKey?full():toggle('torch');
    if(k==='KeyG')toggle('bounce');
    if(k==='KeyP')photo();
    if(k==='KeyH'&&mode==='walk'){still=!still;show('controls',!still);show('touchPad',coarse&&!still)}
  });
  addEventListener('keyup',e=>player.held.delete(e.code));
  addEventListener('blur',()=>{player.clear();clearStick();drag=null});
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden&&mode==='walk')panel('panel');
  });
  document.addEventListener('pointerlockchange',()=>{
    if(!document.pointerLockElement&&mode==='walk')panel('panel');
  });
  document.addEventListener('pointerlockerror',()=>{
    if(!lockHint){lockHint=true;toast('Удерживайте мышь и тяните для обзора.')}
  });
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===canvas&&mode==='walk')player.look(e.movementX*.00235,e.movementY*.00235);
  });
  canvas.onpointerdown=e=>{
    if(mode!=='walk'||document.pointerLockElement)return;
    canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0};
  };
  canvas.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id||mode!=='walk')return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.travel+=Math.hypot(dx,dy);
    const factor=e.pointerType==='touch'?.0045:.0035;
    player.look(dx*factor,dy*factor);drag.x=e.clientX;drag.y=e.clientY;
  };
  canvas.onpointerup=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(drag.travel<4&&e.pointerType==='mouse')lock();
    drag=null;
  };
  canvas.onpointercancel=()=>{drag=null};
  const stick=$('stick');
  function joystick(e){
    if(e.pointerId!==stickId||mode!=='walk')return;
    const r=stick.getBoundingClientRect(),rx=e.clientX-r.left-r.width/2,ry=e.clientY-r.top-r.height/2;
    const scale=Math.max(r.width*.37,Math.hypot(rx,ry));
    player.jx=rx/scale;player.jy=ry/scale;
    stick.firstElementChild.style.transform='translate('+player.jx*r.width*.29+'px,'+player.jy*r.height*.29+'px)';
  }
  stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);joystick(e)};
  stick.onpointermove=joystick;
  stick.onpointercancel=stick.onpointerup=e=>{if(e.pointerId===stickId)clearStick()};
  $('duck').onclick=()=>{player.crouch=!player.crouch;$('duck').setAttribute('aria-pressed',String(player.crouch))};
 }
 function animate(now){
   const dt=clamp((now-last)/1000,0,.36);last=now;
   if(mode==='walk'){
     if(player.walk(dt))audio.step(player.shore?'paving':player.field.ground(player.x,player.z));
     dirt=true;
   }
   if(dirt){
     renderer.draw(player,now/1000);dirt=false;
   }
   requestAnimationFrame(animate);
 }
 async function start(){
  setAtlas();
  try{
   renderer=new Zone.Painter(canvas);
   stage('Свет и поверхности',19);await pauseFrame();
   renderer.load(await Zone.materials());
   stage('Улицы и дворы',43);await pauseFrame();
   Zone.cityGround(renderer.city,data);Zone.town(renderer.city,data);
   stage('Парк и деревья',67);await pauseFrame();
   Zone.furniture(renderer.city,data);Zone.vegetation(renderer.city,data);
   Zone.river(renderer.coast);
   stage('Проявляем первый кадр',88);await pauseFrame();
   if(coarse&&innerWidth*innerHeight>1000000)$('quality').value='low';
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)$('motion').value=0;
   player=new Zone.Walker(renderer.city.field,renderer.coast.field);
   const stop=stops.find(s=>s.id===location.hash.slice(1))||stops[0];
   relocate(stop,false);
   controls();apply();
   renderer.draw(player,0);
   stage('Готово',100);await pauseFrame();
   ready=true;panel('intro');requestAnimationFrame(animate);
   canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();panel('panel');toast('Потерян 3D-контекст. Подождите восстановления или обновите страницу.',16000);
   });
   canvas.addEventListener('webglcontextrestored',()=>{renderer.shadowAt.x=1e6;dirt=true});
  }catch(e){
   console.error('Scene unavailable',e);
   player={x:0,z:0,yaw:0,shore:false};
   $('atlasTitle').textContent='Карта Припяти';
   $('atlas').querySelector('.close').hidden=true;
   $('mapHelp').textContent=(e.message==='WebGL 2'?'Для прогулки нужен WebGL 2. Проверьте аппаратное ускорение браузера.':'Сцена не загрузилась. Проверьте комплект файлов и обновите страницу.')+' Пока можно изучить карту.';
   panel('atlas');
  }
 }
 start();
})();
