#!/usr/bin/env python3
"""Exercise the actual page, keyboard, touch, collisions, photo and WebGL-free map.
Usage: python tools/smoke.py [path/to/index.html] [screenshot-directory]
Requires Python 3.10+, playwright and Chromium. CHROMIUM may select a local build.
"""
import json
import os
from pathlib import Path
import sys
import time
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
src = Path(sys.argv[1]) if len(sys.argv)>1 else root / 'index.html'
out = Path(sys.argv[2]) if len(sys.argv)>2 else None
if out: out.mkdir(parents=True, exist_ok=True)
url = src.resolve().as_uri()

def inspect(page, name):
    if out: page.screenshot(path=str(out / (name+'.png')), timeout=60000)
    print(name, flush=True)

def main(pw):
    errors=[]
    requests=[]
    args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']
    b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=args)
    def create(*, width=1180, height=704, touch=False, fallback=False):
        p=b.new_page(viewport=dict(width=width,height=height),is_mobile=touch,has_touch=touch,
                     accept_downloads=True, device_scale_factor=1)
        p.set_default_timeout(120000)
        if not fallback:
            p.on('pageerror',lambda e: errors.append(str(e)))
            p.on('console',lambda m: errors.append(m.text[:550]) if m.type=='error' else None)
        p.on('request',lambda r: requests.append(r.url) if r.url.startswith(('http:','https:')) else None)
        p.on('requestfailed',lambda r: errors.append(r.url[:120]))
        if fallback:
            p.add_init_script("""const real=HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext=function(name,...args){
              return name==='webgl2'?null:real.call(this,name,...args)};""")
        p.goto(url)
        p.wait_for_function('!document.querySelector("#loading").hidden === false')
        if not fallback:
            assert p.locator('#intro').is_visible(), (p.locator('body').inner_text()[:250],errors)
        return p
    desktop=create()
    inspect(desktop,'intro')
    assert desktop.locator('#start').is_visible()
    desktop.locator('#start').click()
    desktop.wait_for_function('document.querySelector("#intro").hidden')
    desktop.keyboard.press('m')
    desktop.locator('#atlas').wait_for()
    before=desktop.locator('#map').get_attribute('data-location')
    inspect(desktop,'atlas')
    map_canvas=desktop.locator('#map')
    map_base=map_canvas.evaluate('canvas=>canvas.toDataURL()')
    desktop.locator('#evidenceToggle').check()
    assert desktop.locator('#evidenceLegend').is_visible()
    legend_counts=desktop.locator('#evidenceLegend li').all_text_contents()
    assert len(legend_counts)==3
    assert sum(int(x.rsplit(' · ',1)[1]) for x in legend_counts)==desktop.evaluate('PRIPYAT_MAP.buildings.length')

    assert map_canvas.get_attribute('data-layer')=='evidence'
    assert map_canvas.evaluate('canvas=>canvas.toDataURL()')!=map_base
    inspect(desktop,'evidence')
    desktop.locator('#evidenceToggle').uncheck()
    assert desktop.locator('#evidenceLegend').is_hidden()
    assert map_canvas.evaluate('canvas=>canvas.toDataURL()')==map_base

    desktop.keyboard.press('m')
    assert desktop.locator('#atlas').is_hidden() and desktop.locator('#panel').is_hidden()
    desktop.keyboard.down('w')
    desktop.wait_for_function('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))')
    desktop.keyboard.up('w')
    desktop.keyboard.down('ArrowLeft')
    desktop.wait_for_timeout(500)
    desktop.keyboard.up('ArrowLeft')
    desktop.keyboard.press('m')
    desktop.locator('#atlas').wait_for()
    after=desktop.locator('#map').get_attribute('data-location')
    print('Walk:',before,after,flush=True)
    assert before!=after,(before,after,errors)
    desktop.locator('[data-stop="square"]').click()
    desktop.keyboard.press('f')
    assert desktop.locator('#torchButton').get_attribute('aria-pressed')=='true'
    desktop.keyboard.press('g')
    desktop.keyboard.press('Escape')
    desktop.locator('#panel').wait_for()
    assert not desktop.locator('#bounce').is_checked()
    desktop.select_option('#quality','low')
    desktop.locator('#exposure').focus()
    desktop.keyboard.press('ArrowRight')
    assert '+0.1 EV' in desktop.locator('#ev').inner_text()
    inspect(desktop,'settings')
    desktop.locator('#resume').click()
    with desktop.expect_download(timeout=60000) as ev:
        desktop.keyboard.press('p')
    download=ev.value
    content=download.path().read_bytes()
    assert content[:2]==b'\xff\xd8' and len(content)>9000
    print('JPEG:',download.suggested_filename,len(content),flush=True)
    if out: download.save_as(str(out/'photo.jpg'))
    ids=desktop.locator('#locations button').evaluate_all('xs=>xs.map(x=>x.dataset.stop)')
    assert len(ids)>=10
    details=desktop.locator('#studies button').evaluate_all('xs=>xs.map(x=>x.dataset.inspect)')
    assert {'booth','bench','whitehouse','wheel-booth','school5'}.issubset(details)
    for detail in details:
        desktop.keyboard.press('m')
        desktop.locator('#atlas').wait_for()
        desktop.locator('[data-inspect="'+detail+'"]').click()
        desktop.wait_for_function('document.querySelector("#atlas").hidden')
        assert not desktop.locator('#notice').inner_text().startswith('Место занято')
    for name in ids:
        desktop.keyboard.press('m')
        desktop.locator('#atlas').wait_for()
        desktop.locator('[data-stop="'+name+'"]').click()
        desktop.wait_for_function('document.querySelector("#atlas").hidden')
        desktop.wait_for_timeout(75)
        assert not desktop.locator('#notice').inner_text().startswith('Место занято')
        if name=='bank': inspect(desktop,'shore')
    desktop.keyboard.press('m');desktop.locator('#atlas').wait_for()
    assert desktop.locator('#map').get_attribute('data-location')=='bank'
    desktop.locator('#map').click(position={'x':90,'y':165})
    desktop.wait_for_function('document.querySelector("#atlas").hidden')
    desktop.keyboard.press('Escape')
    desktop.locator('#reset').click()
    assert desktop.locator('#intro').is_visible()
    test=desktop.evaluate("""()=>{
      const f=new Zone.Field();
      f.register(Zone.rect(0,-3,20,.04,.16));
      const w=new Zone.Walker(f,new Zone.Field());
      w.go({view:[0,0,0,1.77,-4]}); w.held.add('KeyW'); w.held.add('ShiftLeft');
      for(let i=0;i<200;i++)w.walk(.09);
      const z=w.z; w.held.add('KeyC'); for(let i=0;i<50;i++)w.walk(.03);
      const y=w.y; w.held.clear(); w.held.add('KeyD');for(let i=0;i<30;i++)w.walk(.03);
      return {z,y,x:w.x,free:w.free(w.x,w.z)}
    }""")
    print('Collision/crouch:',test,flush=True)
    assert -3<test['z']<-2 and test['y']<1.2 and test['x']>.5 and test['free']
    desktop.close()
    mobile=create(width=390,height=844,touch=True)
    inspect(mobile,'mobile')
    mobile.locator('#start').tap()
    mobile.locator('#stick').wait_for()
    mobile.locator('#atlasButton').tap()
    mobile.locator('#atlas').wait_for()
    old=mobile.locator('#map').get_attribute('data-location')
    inspect(mobile,'mobile-atlas')
    mobile.locator('#atlas .close').tap()
    box=mobile.locator('#stick').bounding_box()
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    cdp=mobile.context.new_cdp_session(mobile)
    def touch(kind,points):
        cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=points))
    touch('Start',[dict(id=1,x=x,y=y)])
    touch('Move',[dict(id=1,x=x,y=y-55)])
    mobile.wait_for_function('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))')
    touch('End',[])
    touch('Start',[dict(id=2,x=310,y=400)])
    touch('Move',[dict(id=2,x=240,y=389)])
    touch('End',[])
    mobile.locator('#duck').tap()
    assert mobile.locator('#duck').get_attribute('aria-pressed')=='true'
    mobile.locator('#atlasButton').tap()
    mobile.locator('#atlas').wait_for()
    now=mobile.locator('#map').get_attribute('data-location')
    print('Touch walk:',old,now,flush=True)
    assert old!=now
    mobile.locator('[data-stop="bank"]').tap()
    mobile.locator('#settingsButton').tap()
    mobile.locator('#panel').wait_for()
    assert mobile.evaluate('document.documentElement.scrollWidth <= innerWidth')
    inspect(mobile,'mobile-settings')
    mobile.close()
    simple=create(width=900,height=680,fallback=True)
    assert 'WebGL 2' in simple.locator('#mapHelp').inner_text()
    simple.locator('[data-stop="pool"]').click()
    assert 'часы' in simple.locator('#description').inner_text().lower()
    inspect(simple,'fallback')
    simple.close()
    b.close()
    print('Network:',requests[:5], 'Errors:',errors[:8],flush=True)
    assert not errors and not requests
    print(f'PASS: offline desktop, touch, {len(ids)} stops, {len(details)} closeups, arbitrary map jump, JPEG, settings, collision, fallback.')
if __name__=='__main__':
    with sync_playwright() as pw:main(pw)
