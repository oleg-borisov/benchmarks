"""Measure real requestAnimationFrame intervals on a local build of Oryol.

Usage: CHROMIUM=/path/to/chrome python tools/capture-bench/walk.py \
    --path dist --out stats.json --phase 0.5
Use a trusted local build only. No replacement entry, injected render calls,
readPixels, forced resolution, model-time edits or file-access policy overrides.
"""
import argparse
import contextlib
import functools
import http.server
import json
import math
import os
from pathlib import Path
import statistics
import threading

from playwright.sync_api import sync_playwright


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


@contextlib.contextmanager
def serve(path):
    if path.is_file():
        yield path.resolve().as_uri() + '?test'
        return
    assert (path / 'index.html').is_file(), path
    handler = functools.partial(Quiet, directory=str(path.resolve()))
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        worker = threading.Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            yield f'http://127.0.0.1:{server.server_port}/?test'
        finally:
            server.shutdown()
            worker.join()


BOOT = """
window.busy = []
if (PerformanceObserver.supportedEntryTypes.includes('longtask'))
  new PerformanceObserver(batch => {
    for(const t of batch.getEntries())busy.push([Math.round(t.startTime),Math.round(t.duration)])
  }).observe({type:'longtask',buffered:true})
"""

SEQUENCE = """
async ([count,warm,phase=0,code])=>{
  const snap=window.oryolSnapshot
  const next=()=>new Promise(requestAnimationFrame)
  const key=(type,name)=>document.querySelector('#city').dispatchEvent(new KeyboardEvent(type,{bubbles:true,code:name}))
  const t0 = performance.now()
  let prior=await next()
  let prev=snap(), log=[], earlier=performance.now(), walked=0, farthest=0
  const a=prev
  if(prev.mode!=='walk') throw new Error('enter did not start a walk')
  const mouse=!!document.pointerLockElement

  // Four quick sweeps over the same angles using the page's actual look
  // handler. Optionally bound physical movement to one increment per sweep:
  // this stops a lower frame rate from taking us into a different city block.
  for (let i=-warm; i<count; i++){
    if(phase){
      const target = phase * (i<0?1:2+Math.floor(i/8))
      key(walked<target?'keydown':'keyup',code)
    }
    const turn=i===-warm || (i>=0 && i%8===0)
    if(turn || phase){
      const x=turn ? (i<0?5:i%32===0?335:i%32===24?305:-320) : i%2===0 ? -2:2
      if(mouse){
        document.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,movementX:x,movementY:0}))
      }else{
        key('keydown',x>0?'ArrowRight':'ArrowLeft')
      }
    }
    const raf=await next(),now=performance.now(),s=snap()
    if(!mouse){key('keyup','ArrowLeft');key('keyup','ArrowRight')}
    walked+=Math.hypot(s.x-prev.x,s.z-prev.z)
    farthest=Math.max(farthest,Math.hypot(s.x-a.x,s.z-a.z))
    log.push([+(now-earlier).toFixed(2),+(raf-prior).toFixed(2),s.totalFrames-prev.totalFrames,
              s.render.triangles,s.render.calls,+s.yaw.toFixed(3),s.draw.width,s.draw.height,
              +s.x.toFixed(3),+s.z.toFixed(3),+walked.toFixed(3)])
    earlier=now;prior=raf;prev=s
  }
  await next()
  return {mouse,setup:Math.round(t0),area:a.area,quality:a.prefs.quality,effective:prev.draw.quality,
    travelled:+walked.toFixed(2), radius:+farthest.toFixed(2),
    warm:log.slice(0,warm), frames:log.slice(warm)}
}
"""

REST = """
async ()=>{
  const start=performance.now(), log=[]
  let earlier=start, prior=start, was=oryolSnapshot(), restored=null
  while(log.length<5) {
    const raf=await new Promise(requestAnimationFrame)
    const now=performance.now(),s=oryolSnapshot()
    if(!s.draw.moving && s.draw.scale===1) {
      if(restored===null)restored=Math.round(now-start)
      log.push([+(now-earlier).toFixed(2),+(raf-prior).toFixed(2),s.totalFrames-was.totalFrames,
        s.render.triangles,s.render.calls,+s.yaw.toFixed(3),s.draw.width,s.draw.height])
    }
    if(now-start>30000)throw new Error('Quality never recovered')
    earlier=now;prior=raf;was=s
  }
  return {restored,frames:log}
}
"""


def summary(rows):
    a=sorted(r[0] for r in rows)
    return dict(n=len(a), median=round(statistics.median(a),2),
                p95=a[math.ceil(.95*len(a))-1], over100=sum(t>100 for t in a),
                worst=a[-1], submitted=sum(r[2] for r in rows),
                hz=round(1000*sum(r[2] for r in rows)/sum(a),2),
                triangles=statistics.median(r[3] for r in rows),
                calls=statistics.median(r[4] for r in rows))


def run(args):
    with serve(args.path) as url,sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv('CHROMIUM') or None,
            args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        page=browser.new_page(viewport={'width':args.width,'height':args.height},offline=url.startswith('file:'))
        page.set_default_timeout(120000)
        errors=[]
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.on('console',lambda msg:errors.append(msg.text[:240]) if msg.type=='error' else None)
        page.on('requestfailed',lambda r:errors.append(r.url[:120]))
        page.add_init_script(BOOT)
        page.goto(url,wait_until='domcontentloaded')
        page.locator('#enter').wait_for(state='visible')
        onset=page.evaluate('Math.round(performance.now())')
        gpu=page.evaluate("""()=>{
          const gl=document.querySelector('#city').getContext('webgl2')
          const ext=gl.getExtension('WEBGL_debug_renderer_info')
          return gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)
        }""")
        result={'viewport':[args.width,args.height],'ready':onset,'browser':browser.version,
                'gpu':gpu,'phaseMetres':args.phase,
                'units':['callback interval ms','raf timestamp delta ms','draw count','triangles','calls',
                         'yaw rad','width','height','east m','south m','travelled m'],
                'views':{}}
        print('Ready',onset,gpu,flush=True)
        page.locator('#enter').click()
        rows=[]
        for name,idx in [('bank',None),('bridge',3),('street',0),('square',1),('cathedral',6)]:
            if name not in args.views:
                continue
            if idx is not None:
                page.keyboard.press('m')
                page.locator('#locations button').nth(idx).click()
            key = 'd' if name == 'bank' else 'w'
            page.keyboard.down(key)
            try:
                data=page.evaluate(SEQUENCE,[args.frames,args.warm,args.phase,'Key'+key.upper()])
            finally:
                page.keyboard.up(key)
            assert not errors,errors[:3]
            assert data['travelled'] > .1,(name,'no movement')
            assert data['mouse'] and max(r[5] for r in data['frames'])-min(r[5] for r in data['frames'])>.4
            data['stats']=summary(data['frames'])
            rows.extend(data['frames'])
            result['views'][name]=data
            print(name,data['mouse'],data['travelled'],data['stats'],'warm',max(r[0] for r in data['warm']),flush=True)
            data['rest']=page.evaluate(REST)
            result['overall']=summary(rows)
            result['longtasks']=page.evaluate('busy')
            result['first5']=summary([r for view in result['views'].values() for r in view['warm'][:5]])
            result['rest5']=summary([r for view in result['views'].values() for r in view['rest']['frames']])
            args.out.write_text(json.dumps(result,ensure_ascii=False)+'\n')
        print('overall',result['overall'],flush=True)
        assert not errors,errors
        browser.close()


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--path',type=Path,required=True,help='dist/ or extracted offline index.html')
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--width',type=int,default=1120)
    p.add_argument('--height',type=int,default=690)
    p.add_argument('--frames',type=int,default=32)
    p.add_argument('--warm',type=int,default=8)
    p.add_argument('--phase',type=float,default=0,help='metres per eight frames; zero holds the key')
    p.add_argument('--views',default=['bank','bridge','street','square','cathedral'],nargs='+',
                   choices=['bank','bridge','street','square','cathedral'])
    run(p.parse_args())
