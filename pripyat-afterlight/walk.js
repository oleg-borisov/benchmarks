'use strict';
Object.assign(Zone, (()=>{
 const {dist,clamp}=Zone;
 // Landmarks are camera viewpoints, not entrances; storage units remain metres.
 const stops=[
   {id:'wheel',name:'Колесо обозрения',view:[-97,-224,-113.7,11,-254.7],text:'Двадцать жёлтых кабин над парком. Если смотреть на колесо, карусель и автодром останутся слева.'},
   {id:'square',name:'Центральная площадь',view:[-22,-19,-47,8,-61],text:'Перед вами дворец культуры «Энергетик». Справа от него открытая галерея изгибается к гостинице.'},
   {id:'hotel',name:'Гостиница «Полесье»',view:[5,-24,67,13,-104],text:'Наверху читается «ГОТЕЛЬ ПОЛІССЯ». Верхняя галерея с тремя проёмами показана по снимкам 2009 года.'},
   {id:'cars',name:'Автодром',view:[-166,-160,-154,1.75,-174],text:'Ржавые фермы, выцветшие машинки и открытая площадка. Можно пройти между машинами.'},
   {id:'pool',name:'Бассейн «Лазурный»',view:[-563.2543,-126.8735,-568.1637,6.5,-96.1506],text:'Квадратные часы на углу крыши. Вход под козырьком со стороны пожарной лестницы. Поднимитесь, чтобы осмотреть чашу. Внутренний маршрут реконструирован приблизительно.'},
   {id:'stadium',name:'Стадион «Авангард»',view:[-178,-517,-178,4.3,-535],text:'За парком расположена трибуна старого стадиона. Над рядами скамеек видны кирпичная ложа и широкий навес. Нижний проход открыт до ограждения.'},
   {id:'homes',name:'Жилой квартал',view:[21,106,108,10,64],text:'Девятиэтажный «Белый дом» у площади. Контуры и этажность домов взяты с карты, отделка и повреждения воссозданы приблизительно.'},
   {id:'raduga',name:'Магазин «Радуга»',view:[89.18,39.17,93.72,1.68,43.08],text:'Углублённый вход со следами утраченной облицовки. Детали восстановлены по фотографиям разных лет. За порогом можно осмотреть тамбур, дальше прохода нет.'},
   {id:'courtyard',name:'Одноэтажный корпус',view:[-7.34,291.88,-6.02,2.10,288.23],text:'Пример типовой застройки. Оконные откосы, остатки остекления и фрагменты помещений видны вблизи. Разрушения условны.'},
   {id:'bank',name:'Берег у ЧАЭС',view:[-191,280,-80,40,0],shore:true,text:'Отдельная панорама у воды. Вид до установки новой арки: старое укрытие и полосатая труба. Берег условный, точной привязки к местности нет.'}
 ];
 class Walker {
  constructor(field,shore){
    this.cityArea=Zone.cityArea?.()??{contains:(x,z)=>Math.abs(x)<1199&&Math.abs(z)<1199};
    this.field=field;this.shoreField=shore;this.held=new Set();this.jx=this.jy=0;
    this.x=this.z=this.pitch=this.yaw=this.roll=this.phase=0;this.y=1.77;this.motion=.64;this.crouch=false;
    this.stepDist=0;this.shore=false;
  }
  clear(){this.held.clear();this.jx=this.jy=0;this.crouch=false}
  free(x,z,r=.32){
    return this.shore ? Math.abs(x)<627&&z>273.2&&z<396&&this.shoreField.free(x,z,r)
                      : this.cityArea.contains(x,z)&&this.field.free(x,z,r);
  }
  safe(x,z){
    if(this.free(x,z,.5))return [x,z];
    for(let r=.5;r<48;r+=.5)for(let k=0;k<32;k++){
      const a=x+r*Math.sin(k*Math.PI/16),b=z+r*Math.cos(k*Math.PI/16);
      if(this.free(a,b,.5))return [a,b];
    }
    return null;
  }
  floor(x,z){
    return this.shore?0:this.field.groundY(x,z)+(this.field.stepAt?.(x,z)||0);
  }
  go(stop){
    const wasShore=this.shore;
    this.shore=!!stop.shore;
    const [x,z,a,y,b]=stop.view,spot=this.safe(x,z);
    if(!spot){this.shore=wasShore;return false}
    this.clear();[this.x,this.z]=spot;
    this.y=1.77+this.floor(this.x,this.z);this.roll=this.phase=this.stepDist=0;this.yaw=Math.atan2(this.x-a,this.z-b);
    this.pitch=Math.atan2(y+(this.shore?0:this.field.groundY(a,b))-this.y,dist(this.x,this.z,a,b));
    return true;
  }
  look(dx,dy){
    this.yaw-=dx;
    this.pitch=clamp(this.pitch-dy,-1.47,1.47);
  }
  walk(dt){
    const k=key=>Number(this.held.has(key));
    this.look((k('ArrowRight')-k('ArrowLeft'))*dt*1.52,(k('ArrowDown')-k('ArrowUp'))*dt*1.10);
    const sx=k('KeyD')-k('KeyA')+this.jx,sz=k('KeyW')-k('KeyS')-this.jy;
    const slow=this.crouch||k('KeyC'),fast=k('ShiftLeft')||k('ShiftRight')||Math.hypot(this.jx,this.jy)>.86;
    const speed=(slow?1.5:fast?6.25:2.9)/Math.max(1,Math.hypot(sx,sz));
    const dx=(sx*Math.cos(this.yaw)-sz*Math.sin(this.yaw))*speed*dt;
    const dz=(-sx*Math.sin(this.yaw)-sz*Math.cos(this.yaw))*speed*dt;
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.14)),x=this.x,z=this.z;
    // Resolve each axis separately so that oblique contact slides along a facade.
    for(let j=0;j<n;j++){
      if(this.free(this.x+dx/n,this.z))this.x+=dx/n;
      if(this.free(this.x,this.z+dz/n))this.z+=dz/n;
    }
    const moved=dist(x,z,this.x,this.z);
    const stride=slow?.57:fast?1.23:.86;
    this.stepDist+=moved;this.phase+=moved*Math.PI/stride;
    const motion=this.motion*Math.min(1,moved/(dt*2+.0001))*(fast?1.35:1);
    const kSmooth=1-Math.exp(-dt*12);
    this.y+=((slow?1.09:1.77)+this.floor(this.x,this.z)+motion*.045*Math.sin(this.phase*2)-this.y)*kSmooth;
    this.roll+=(Math.sin(this.phase)*.011*motion-this.roll)*kSmooth;
    if(this.stepDist>=stride){this.stepDist%=stride;return true}
    return false;
  }
 }
 class Soundscape {
  constructor(){this.ctx=null;this.enabled=true}
  async unlock(){
    const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx||!this.enabled)return;
    try{
      if(!this.ctx){
        const c=this.ctx=new Ctx(),main=this.main=c.createGain();main.gain.value=.0001;main.connect(c.destination);
        const length=c.sampleRate*6,field=this.field=c.createBuffer(1,length,c.sampleRate),wave=field.getChannelData(0);
        for(let i=0;i<length;i++)wave[i]=Math.random()*2-1;
        const wind=c.createBufferSource(),low=c.createBiquadFilter(),amp=c.createGain(),lfo=c.createOscillator(),amount=c.createGain();
        wind.buffer=field;wind.loop=true;low.type='lowpass';low.frequency.value=485;low.Q.value=.34;
        amp.gain.value=.16;lfo.frequency.value=.077;amount.gain.value=.071;
        lfo.connect(amount).connect(amp.gain);wind.connect(low).connect(amp).connect(main);
        lfo.start();wind.start();
      }
      if(this.ctx.state==='suspended')await this.ctx.resume();
    }catch{this.enabled=false}
  }
  volume(playing){
    if(this.ctx&&this.main)this.main.gain.setTargetAtTime(this.enabled&&playing?.43:.0001,this.ctx.currentTime,.13);
  }
  step(ground){
    const c=this.ctx;if(!c||!this.enabled||!this.main)return;
    const now=c.currentTime,noise=c.createBufferSource(),damp=c.createBiquadFilter(),amp=c.createGain();
    noise.buffer=this.field;damp.type='lowpass';damp.frequency.value=ground==='soil'?1420:620;
    amp.gain.setValueAtTime(.42,now);amp.gain.exponentialRampToValueAtTime(.001,now+.20);
    noise.connect(damp).connect(amp).connect(this.main);
    noise.start(now,Math.random()*4,.24);
    const tap=c.createOscillator(),g=c.createGain();tap.frequency.setValueAtTime(116,now);tap.frequency.exponentialRampToValueAtTime(48,now+.11);
    g.gain.setValueAtTime(.076,now);g.gain.exponentialRampToValueAtTime(.0001,now+.16);
    tap.connect(g).connect(this.main);tap.start(now);tap.stop(now+.18);
  }
 }
 return {stops,Walker,Soundscape};
})());
