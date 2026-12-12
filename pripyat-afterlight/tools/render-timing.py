"""Measure requestAnimationFrame in the real walking loop and verify quality switching."""
import json,os,sys,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
mark="ready=true;panel('intro');requestAnimationFrame(animate);"
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ["CHROMIUM"],args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 for src in map(Path,sys.argv[1:]):
  text=src.read_text();assert text.count(mark)==1
  with tempfile.NamedTemporaryFile(suffix='.html') as f:
   f.write(text.replace(mark,"window.speed={renderer,player};"+mark,1).encode());f.flush()
   p=b.new_page(viewport={'width':1024,'height':640})
   errors=[];web=[]
   p.on('pageerror',lambda e: errors.append(str(e)))
   p.on('console',lambda m:errors.append(m.text[:550]) if m.type=='error' else None)
   p.on('request',lambda r:web.append(r.url) if r.url.startswith(('http:','https:')) else None)
   p.goto(Path(f.name).as_uri()+'#square');p.wait_for_function('!!window.speed',timeout=120000)
   p.locator('#start').click()
   p.evaluate("""()=>{const r=speed.renderer;window.draws=0;const draw=r.draw.bind(r);r.draw=(...args)=>{window.draws++;return draw(...args)}}""")
   a=p.evaluate("""async()=>{const r=speed.renderer,w=speed.player; const times=[];let d=0,t0=0;
      const snap=()=>[window.draws,r.target.width,r.target.height,r.renderScale??1,r.stats.triangles,r.target.samples];
      const first=await new Promise(ok=>requestAnimationFrame(ok));const idle0=snap();
      for(let i=0;i<6;i++)await new Promise(ok=>requestAnimationFrame(ok));
      const idle=snap();const old=w.yaw;w.held.add('ArrowRight');
      for(let i=0;i<19;i++){const t=await new Promise(ok=>requestAnimationFrame(ok));if(i)times.push(t-t0);t0=t;}
      w.held.clear();const result=snap();times.sort((a,b)=>a-b);
      return {idleDraws:idle[0]-idle0[0],medianRaf:times[9],slowRaf:times[16],frameCount:times.length,
          width:result[1],height:result[2],scale:result[3],triangles:result[4],samples:result[5],yawChanged:Math.abs(w.yaw-old)>.25};}""")
   assert a['yawChanged'] and not errors and not web,(a,errors,web)
   print(src.name,json.dumps(a),flush=True)
   p.close()
 b.close()
