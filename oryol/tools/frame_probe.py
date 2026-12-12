"""Reproducible, synchronous scene timings for two Oryol checkouts.

This is NOT a frame-rate target. readPixels() deliberately waits for full GPU
completion, stalls the pipeline, and on SwiftShader runs all raster work on CPU.
Use browser_smoke.py as well to exercise the normal UI, which has no readback.
"""
import argparse
import json
import math
import os
from pathlib import Path
import socket
import statistics
import subprocess
import time
import urllib.request

from playwright.sync_api import sync_playwright

# Intercept only this test browser's entry module, never alter the served checkout.
# Both versions build the actual world and update LOD/lighting via their own render().
ENTRY = """
import {makeWorld} from './world.js'
import {stops} from './walk.js'
const city = await makeWorld(document.querySelector('#city'),()=>{})
window.measure=async (profile) => {
  const {rig,render,route}=city, {renderer,camera}=rig
  const gl=renderer.getContext(), px=new Uint8Array(4)
  const wait=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
  const quality=profile==='auto'?(rig.software?'low':'balanced'):profile
  const opts={lens:.25,exposure:0,motion:.52,sharpness:.55,shafts:true,bounce:true,sound:false,
    dusk:false,torch:false,reflections:quality!=='low',quality}
  const out=[]
  for(const stop of [3,0,6,4]){
    const p=route.start(stops[stop])
    camera.position.set(p.x,p.y+1.66,p.z)
    camera.rotation.set(p.pitch,p.yaw,p.roll||0,'YXZ')
    rig.resize(quality)
    render(opts,0,true,false)
    wait()
    const still={...renderer.info.render}
    if (profile==='auto')rig.resize(quality,rig.software?.5:.83)
    const ms=[], triangles=[],calls=[]
    for(let i=-8;i<24;i++){
      camera.rotation.y=p.yaw+.026*i
      const t=performance.now()
      render(opts,(i+8)/30,false,true)
      wait()
      const delta=performance.now()-t
      if(i<0)continue
      ms.push(+delta.toFixed(2))
      triangles.push(renderer.info.render.triangles)
      calls.push(renderer.info.render.calls)
    }
    const row={place:stops[stop].id,quality,
      buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],still,ms,triangles,calls}
    out.push(row)
    console.log('MEASURE '+JSON.stringify(row))
  }
  return out
}
"""


def report(msg):
    if msg.type == 'error':
        print('ERROR', msg.text[:512], flush=True)
    if not msg.text.startswith('MEASURE '):
        return
    row = json.loads(msg.text[8:])
    times = sorted(row['ms'])
    print(row['place'], row['quality'], row['buffer'],
          'median_ms', round(statistics.median(times), 2),
          'p95_ms', times[math.ceil(.95 * len(times))-1],
          'over50', sum(t > 50 for t in times),
          'median_triangles', statistics.median(row['triangles']),
          'median_draws', statistics.median(row['calls']), flush=True)


def profile(root, preset):
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0))
        port = s.getsockname()[1]
    server = subprocess.Popen(
        ['node', 'node_modules/vite/bin/vite.js', '--host', '127.0.0.1',
         '--port', str(port), '--strictPort'], cwd=root,
        stdout=subprocess.DEVNULL)
    try:
        url = f'http://127.0.0.1:{port}/'
        for _ in range(100):
            try:
                urllib.request.urlopen(url, timeout=1).close()
                break
            except OSError:
                time.sleep(.1)
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,
                args=['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
            page = browser.new_page(viewport={'width': 1120, 'height': 690})
            page.on('console', report)
            page.on('pageerror', lambda e: print('ERROR', e, flush=True))
            page.route('**/src/main.js*', lambda r: r.fulfill(
                status=200, content_type='text/javascript', body=ENTRY))
            page.goto(url, wait_until='domcontentloaded')
            page.wait_for_function('typeof window.measure==="function"', timeout=90000)
            result = page.evaluate('(profile)=>window.measure(profile)', preset)
            browser.close()
            return result
    finally:
        server.terminate()
        server.wait()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--mode', choices=['auto','low','balanced'], default='auto')
    parser.add_argument('--json', type=Path)
    args = parser.parse_args()
    result = profile(args.root, args.mode)
    if args.json:
        args.json.write_text(json.dumps(result, indent=2))
