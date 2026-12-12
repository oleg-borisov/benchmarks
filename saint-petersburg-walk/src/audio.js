// Locally synthesized wind and shoe transients. No external sound service.
export function ambience(options) {
  let ctx,bus,buffer
  function state(playing){
    if(!playing||!options.sound){ctx?.suspend().catch(()=>{});return}
    if(!window.AudioContext)return
    if(!ctx){
      ctx=new AudioContext()
      bus=ctx.createGain();bus.gain.value=.45;bus.connect(ctx.destination)
      buffer=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate)
      const samples=buffer.getChannelData(0)
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
      const breeze=ctx.createBiquadFilter();breeze.type='lowpass';breeze.frequency.value=310
      const breezeLevel=ctx.createGain();breezeLevel.gain.value=.074
      const wind=ctx.createBufferSource();wind.buffer=buffer;wind.loop=true
      wind.connect(breeze).connect(breezeLevel).connect(bus);wind.start()
      const gust=ctx.createOscillator(),swing=ctx.createGain()
      gust.frequency.value=.13;swing.gain.value=110
      gust.connect(swing).connect(breeze.frequency);gust.start()
    }
    ctx.resume().catch(()=>{})
  }
  function step(hurry){
    if(!options.sound||!ctx||ctx.state!=='running')return
    const g=ctx.createGain(),filter=ctx.createBiquadFilter(),source=ctx.createBufferSource()
    filter.type='lowpass';filter.frequency.value=450+Math.random()*650
    source.buffer=buffer;source.playbackRate.value=.78+Math.random()*.32
    const t=ctx.currentTime
    g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(hurry?.28:.18,t+.012)
    g.gain.exponentialRampToValueAtTime(.001,t+.146)
    source.connect(filter).connect(g).connect(bus);source.start(t,Math.random()*4,.2)
  }
  return {state,step}
}
