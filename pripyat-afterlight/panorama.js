/* Two fixed photographic points. No scene meshes, navigation state or network
   requests are shared with the walk. The cropped view, not the camera position,
   changes when dragging. See the always-visible photo credit for provenance. */
'use strict';
window.createPhotoSphere = function createPhotoSphere() {
  const $ = id => document.getElementById(id);
  const overlay = $('panorama'), status = $('sphereWait');
  let canvas = $('sphere');
  const stops = {
    square: { u:.44, v:.653, title:'Площадь Припяти с воздуха', day:22, other:'Окрестности ЧАЭС',
      file:'PripyatLow.jpg' },
    shore: { u:.494, v:.562, title:'Панорама окрестностей ЧАЭС', day:21, other:'Площадь Припяти',
      file:'Chernobyl_nuclear_plant_from_cooling_tower.jpg' }
  };
  const pi = Math.PI, tau = pi*2;
  const clamp = (x,l,h) => Math.max(l,Math.min(x,h));
  const points = new Map();
  let view, source, backend, returnTo, drawId = 0, sharpen, request = 0;
  let yaw = 0, pitch = 0, zoom = 1;

  // Rays point forward through a rectilinear camera. The two paths use the
  // same equirectangular projection; x wraps and y is clamped at the poles.
  function gpu(gl) {
    const program = gl.createProgram();
    function attach(type, code) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, '#version 300 es\n'+code);
      gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);gl.deleteShader(sh);
    }
    attach(gl.VERTEX_SHADER,`
      out vec2 screen;
      void main(){
        screen=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
        gl_Position=vec4(screen,0.,1.);
      }`);
    attach(gl.FRAGMENT_SHADER,`
      precision highp float;
      in vec2 screen;
      uniform sampler2D photo;
      uniform vec2 lens;
      uniform vec3 facing;
      out vec4 pixel;
      void main(){
        vec2 q=screen*lens;
        float z=facing.y-q.y*facing.z;
        float y=facing.z+q.y*facing.y;
        vec2 uv=vec2(facing.x+atan(q.x,z)*.15915494309,
                     .5-asin(clamp(y*inversesqrt(1.+dot(q,q)),-1.,1.))*.31830988618);
        pixel=vec4(texture(photo,uv).rgb,1.);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    const lens=gl.getUniformLocation(program,'lens'),face=gl.getUniformLocation(program,'facing');
    let active;
    return {
      upload(image) {
        if(active)gl.deleteTexture(active);
        active=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,active);
        // No mipmapping: the seam of an equirectangular image is a large
        // derivative, and linear filtering also saves memory on small GPUs.
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
        if(gl.getError()!==gl.NO_ERROR)throw Error('Texture allocation');
      },
      draw(a,b) {
        gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(program);
        gl.uniform2f(lens,a,b);gl.uniform3f(face,yaw/tau,Math.cos(pitch),Math.sin(pitch));
        gl.drawArrays(gl.TRIANGLES,0,3);
      },
      clear() { if(active)gl.deleteTexture(active);active=null; }
    };
  }
  // Also usable if WebGL is disabled. Resample the sphere itself, not a
  // flat copy of the panorama; refine the frame once a gesture has ended.
  function cpu() {
    const output=canvas.getContext('2d',{alpha:false});
    let pixels,sw,sh,dest;
    return {
      software:true,
      upload(image) {
        const scratch=document.createElement('canvas');
        sw=scratch.width=image.naturalWidth;sh=scratch.height=image.naturalHeight;
        const ctx=scratch.getContext('2d',{willReadFrequently:true});
        ctx.drawImage(image,0,0);pixels=ctx.getImageData(0,0,sw,sh).data;
        scratch.width=1;scratch.height=1;
      },
      draw(a,b) {
        const width=canvas.width,height=canvas.height;
        if(!dest||width!==dest.width||height!==dest.height)dest=output.createImageData(width,height);
        const dst=dest.data,s=Math.sin(pitch),c=Math.cos(pitch),step=2*a/width;
        let p=0;
        for(let j=0;j<height;j++) {
          const y=(1-(j+.5)*2/height)*b,h=c-y*s,v=s+y*c,l2=1+y*y;
          let x=-a+.5*step;
          for(let i=0;i<width;i++,x+=step) {
            const u=(yaw+Math.atan2(x,h))/tau;
            const tx=(u-Math.floor(u))*sw-.5;
            const ty=clamp((.5-Math.asin(clamp(v/Math.sqrt(l2+x*x),-1,1))/pi)*sh-.5,0,sh-1);
            const k=Math.floor(tx),m=ty|0,fx=tx-k,fy=ty-m;
            const left=(k+sw)%sw,right=(left+1)%sw;
            const lo=4*sw*m,up=m===sh-1?lo:lo+4*sw;
            for(let channel=0;channel<3;channel++){
              const l=left*4+channel,r=right*4+channel;
              const a=pixels[lo+l]*(1-fx)+pixels[lo+r]*fx;
              const b=pixels[up+l]*(1-fx)+pixels[up+r]*fx;
              dst[p++]=a*(1-fy)+b*fy;
            }
            dst[p++]=255;
          }
        }
        output.putImageData(dest,0,0);
      },
      clear(){pixels=dest=null;}
    };
  }
  function fallback() {
    // A canvas cannot switch a previously-created GPU context to 2D.
    const next=canvas.cloneNode(false);canvas.replaceWith(next);canvas=next;
    bind();backend=cpu();
  }
  function init() {
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false});
    if(!gl){backend=cpu();return;}
    if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096){fallback();return;}
    try {backend=gpu(gl);} catch {fallback();}
  }
  function field() {
    const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
    const y=clamp((view==='square'?1.04:.91)/aspect,.46,1.24)/zoom;
    return [aspect*y,y];
  }
  function paint(interactive=false) {
    if(!source || overlay.hidden)return;
    const ww=canvas.clientWidth,hh=canvas.clientHeight;
    if(!ww||!hh)return;
    const limit=backend.software?(interactive?175000:1160000):5120000;
    const scale=Math.min(devicePixelRatio||1,Math.sqrt(limit/(ww*hh)));
    const width=Math.max(1,Math.round(ww*scale)),height=Math.max(1,Math.round(hh*scale));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    backend.draw(...field());
    $('sphereHome').textContent=String(+zoom.toFixed(1)).replace('.',',')+'×';
    $('spherePlus').disabled=zoom>=4;
    $('sphereMinus').disabled=zoom<=.76;
    overlay.dataset.view=[yaw,pitch,zoom].map(x=>x.toFixed(5)).join(',');
    if(backend.software&&interactive){
      clearTimeout(sharpen);sharpen=setTimeout(()=>paint(false),170);
    }
  }
  function queue() {
    if(!drawId)drawId=requestAnimationFrame(()=>{drawId=0;paint(true);});
  }
  function reset() {
    const cfg=stops[view];
    yaw=tau*cfg.u;pitch=(.5-cfg.v)*pi;zoom=1;queue();
  }
  // Keep the ray under the midpoint of the gesture on the same feature.
  function move(x,y,nx,ny,factor=1) {
    if(!source)return;
    const w=canvas.clientWidth,h=canvas.clientHeight,[a,b]=field();
    const u=(x*2/w-1)*a,v=(1-y*2/h)*b;
    const c=Math.cos(pitch),s=Math.sin(pitch);
    const longitude=yaw+Math.atan2(u,c-s*v);
    const elevation=(s+c*v)/Math.hypot(u,v,1);
    zoom=clamp(zoom*factor,.76,4);
    const [ax,ay]=field(),dx=(nx*2/w-1)*ax,dy=(1-ny*2/h)*ay;
    if(Math.abs(pitch)>.5*pi-.18 || Math.abs(dy)>.86) {
      yaw-=(nx-x)*2*ax/w;
      pitch+=(ny-y)*2*ay/h;
    } else {
      pitch=Math.asin(clamp(elevation*Math.hypot(dx,dy,1)/Math.hypot(dy,1),-1,1))-Math.atan(dy);
      yaw=longitude-Math.atan2(dx,Math.cos(pitch)-Math.sin(pitch)*dy);
    }
    pitch=clamp(pitch,-pi/2+.001,pi/2-.001);
    yaw=(yaw%tau+tau)%tau;
    queue();
  }
  function magnify(ratio) {zoom=clamp(zoom*ratio,.76,4);queue();}
  function gesture() {
    const [a,b]=points.values();
    return b ? [(a.x+b.x)/2,(a.y+b.y)/2,Math.max(6,Math.hypot(a.x-b.x,a.y-b.y))]
             : [a.x,a.y,1];
  }
  function bind() {
    canvas.onpointerdown=e=>{
      if(e.button!==0 || points.size>=2)return;
      canvas.setPointerCapture(e.pointerId);
      points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    };
    canvas.onpointermove=e=>{
      const p=points.get(e.pointerId);if(!p)return;
      const [x,y,old]=gesture();p.x=e.clientX;p.y=e.clientY;
      const [px,py,now]=gesture();move(x,y,px,py,now/old);
    };
    canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>points.delete(e.pointerId);
    canvas.addEventListener('wheel',e=>{
      e.preventDefault();
      move(e.clientX,e.clientY,e.clientX,e.clientY,
        Math.exp(-clamp(e.deltaY*(e.deltaMode===1?15:e.deltaMode===2?250:1),-350,350)*.0018));
    },{passive:false});
    canvas.ondblclick=e=>move(e.clientX,e.clientY,e.clientX,e.clientY,zoom>1.8?1/zoom:1.75);
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();points.clear();fallback();
      if(source&&!overlay.hidden){backend.upload(source);paint();}
    });
  }
  async function load(id) {
    const epoch=++request;
    view=id;source=null;points.clear();
    const cfg=stops[id];
    overlay.dataset.photo=id;
    overlay.dataset.ready='no';
    canvas.style.visibility='hidden';
    $('sphereDate').textContent=cfg.day+' августа 2019';
    $('sphereDate').dateTime='2019-08-'+cfg.day;
    $('sphereTitle').textContent=cfg.title;
    $('swapSphere').querySelector('span').textContent=cfg.other;
    $('sphereSource').href='https://commons.wikimedia.org/wiki/File:'+cfg.file;
    status.textContent='Открываем панораму…';status.hidden=false;
    try{
      const data=window.ZONE_PHOTOS?.[id];
      if(!data?.length)throw Error('Photo data');
      const image=new Image();
      image.src='data:image/webp;base64,'+data.join('');
      await image.decode();
      if(request!==epoch)return;
      if(!backend)init();
      try{backend.upload(image);}catch{fallback();backend.upload(image);}
      source=image;reset();paint();
      status.hidden=true;canvas.style.visibility='';
      overlay.dataset.ready='yes';
    }catch(error){
      if(request!==epoch)return;
      status.textContent='Панорама не открылась. Переключите снимок или вернитесь назад.';
      overlay.dataset.ready='error';
    }
  }
  function close() {
    if(overlay.hidden)return;
    ++request;points.clear();clearTimeout(sharpen);cancelAnimationFrame(drawId);drawId=0;
    source=null;overlay.hidden=true;
    if(backend)backend.clear();
    canvas.width=1;canvas.height=1;
    returnTo();
  }
  function keys(e) {
    if(overlay.hidden||e.metaKey||e.ctrlKey||e.altKey)return;
    const key=e.code;
    const speed=.091/zoom;
    if(key==='Tab'){
      const items=Array.from(overlay.querySelectorAll('button:not(:disabled),a[href]'));
      const i=items.indexOf(document.activeElement);
      if(i<0||(!e.shiftKey&&i===items.length-1)||(e.shiftKey&&i===0)){
        e.preventDefault();items[e.shiftKey?items.length-1:0].focus();
      }
      return;
    }
    if(key==='Escape'||key==='KeyV'){if(!e.repeat)close();}
    else if(key==='ArrowLeft')yaw-=speed;
    else if(key==='ArrowRight')yaw+=speed;
    else if(key==='ArrowUp')pitch=Math.min(pi/2-.001,pitch+speed);
    else if(key==='ArrowDown')pitch=Math.max(-pi/2+.001,pitch-speed);
    else if(key==='Equal'||key==='NumpadAdd')magnify(1.23);
    else if(key==='Minus'||key==='NumpadSubtract')magnify(1/1.23);
    else if(key==='Digit0'||key==='Home'||key==='Numpad0')reset();
    else return;
    e.preventDefault();e.stopImmediatePropagation();
    if(!overlay.hidden)queue();
  }
  bind();
  $('sphereHome').onclick=reset;
  $('spherePlus').onclick=()=>magnify(1.3);
  $('sphereMinus').onclick=()=>magnify(1/1.3);
  $('swapSphere').onclick=()=>load(view==='square'?'shore':'square');
  $('leaveSphere').onclick=close;
  addEventListener('keydown',keys,true);
  addEventListener('resize',()=>{if(!overlay.hidden)queue();});
  addEventListener('blur',()=>points.clear());
  return {
    open(id,label,onReturn) {
      returnTo=onReturn;overlay.hidden=false;
      $('leaveSphere').querySelector('span').textContent=label;
      $('leaveSphere').focus({preventScroll:true});
      load(id);
    }
  };
};
