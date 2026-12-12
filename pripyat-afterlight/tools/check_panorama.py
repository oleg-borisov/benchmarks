#!/usr/bin/env python3
"""Photo controls, return to the walk and the no-WebGL route, offline.

Usage: python tools/check_panorama.py [index.html|Pripyat.html] [output-directory]
Requires Playwright for Python + Chromium. Optionally set CHROMIUM to the
executable path. No network resources are required after installation.
"""
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
src = Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'index.html'
out = Path(sys.argv[2]) if len(sys.argv) > 2 else None
if out:
    out.mkdir(parents=True, exist_ok=True)


def check(pw):
    external, errors = [], []
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
                                 args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader',
                                       '--disable-dev-shm-usage'])

    def page(mobile=False, fallback=False):
        p = browser.new_page(viewport=dict(width=390, height=844) if mobile
                             else dict(width=1136, height=688),
                             has_touch=mobile, is_mobile=mobile, device_scale_factor=1)
        p.set_default_timeout(90000)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('request', lambda r: external.append(r.url)
             if r.url.startswith(('http:', 'https:')) else None)
        p.on('requestfailed', lambda r: errors.append(r.url[:120]))
        p.on('console', lambda m: errors.append(m.text[:550])
             if m.type == 'error' and not (fallback and 'Scene unavailable' in m.text) else None)
        if fallback:
            p.add_init_script('''const old=HTMLCanvasElement.prototype.getContext;
              HTMLCanvasElement.prototype.getContext=function(name,...args){
                return name==='webgl2'?null:old.call(this,name,...args)};''')
        p.goto(src.resolve().as_uri())
        p.locator('#loading').wait_for(state='hidden')
        assert p.locator('#atlas' if fallback else '#intro').is_visible(), (p.locator('body').inner_text()[:250], errors)
        return p

    def snapshot(p, name):
        if out:
            p.screenshot(path=str(out / (name+'.jpg')), quality=92)
        print(name, flush=True)

    def shown(p, name):
        p.locator('#panorama[data-ready="yes"][data-photo="'+name+'"]').wait_for()
        assert '2019' in p.locator('#sphereDate').inner_text()
        assert 'Omar David Sandoval Sida' in p.locator('#sphereSource').inner_text()
        assert p.locator('#sphereSource').get_attribute('href').endswith(
            'PripyatLow.jpg' if name == 'square' else 'Chernobyl_nuclear_plant_from_cooling_tower.jpg')
        assert p.evaluate('''() => [...document.querySelectorAll('#panorama button,#panorama a')].every(e=>{
           const r=e.getBoundingClientRect();
           return r.left>=-1 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1 && r.top>=-1;
        })''')
        return p.locator('#panorama').get_attribute('data-view')

    p = page()
    snapshot(p, 'intro')
    p.locator('#openPanorama').click()
    init = shown(p, 'square')
    snapshot(p, 'square-360')
    p.mouse.move(626, 327)
    p.mouse.down()
    p.mouse.move(346, 411, steps=4)
    p.mouse.up()
    p.wait_for_function('previous=>document.querySelector("#panorama").dataset.view!==previous', arg=init)
    p.mouse.wheel(0, -235)
    p.wait_for_function('Number(document.querySelector("#panorama").dataset.view.split(",")[2])>1.3')
    p.locator('#sphereHome').click()
    p.wait_for_function('previous=>document.querySelector("#panorama").dataset.view===previous', arg=init)
    p.locator('#swapSphere').click()
    shown(p, 'shore')
    snapshot(p, 'shore-360')
    p.keyboard.press('Escape')
    p.locator('#intro').wait_for()
    p.locator('#openAtlas').click()
    p.locator('#atlas').wait_for()
    snapshot(p, 'atlas')
    bounds = p.locator('#map').bounding_box()
    pos = lambda x, z: dict(x=bounds['width']*(.5+(x+70)/1280),
                             y=bounds['height']*(.5+(z+160)/1280))
    p.locator('#map').click(position=pos(6.9, 26.2))
    shown(p, 'square')
    p.locator('#leaveSphere').click()
    p.locator('#intro').wait_for()
    p.locator('#start').click()
    p.keyboard.press('m')
    p.locator('#atlas').wait_for()
    before = p.locator('#map').get_attribute('data-location')
    p.keyboard.press('m')
    p.keyboard.press('=')
    p.wait_for_function('Number(document.querySelector("#frame").dataset.zoom)>1')
    p.keyboard.press('v')
    shown(p, 'square')
    p.keyboard.press('v')
    p.locator('#panorama').wait_for(state='hidden')
    assert float(p.locator('#frame').get_attribute('data-zoom')) > 1
    p.keyboard.press('m')
    p.locator('#atlas').wait_for()
    assert before == p.locator('#map').get_attribute('data-location')
    p.locator('[data-stop=bank]').click()
    p.keyboard.press('v')
    shown(p, 'shore')
    p.locator('#leaveSphere').click()
    p.keyboard.press('m')
    p.locator('#atlas').wait_for()
    assert p.locator('#map').get_attribute('data-location') == 'bank'
    p.close()

    p = page(mobile=True)
    snapshot(p, 'mobile-intro')
    p.locator('#openPanorama').tap()
    shown(p, 'square')
    snapshot(p, 'mobile-square-360')
    cdp = p.context.new_cdp_session(p)
    def touch(kind, points):
        cdp.send('Input.dispatchTouchEvent', dict(type='touch'+kind, touchPoints=points))
    touch('Start', [dict(id=1, x=160, y=373), dict(id=2, x=230, y=410)])
    touch('Move', [dict(id=1, x=114, y=347), dict(id=2, x=270, y=440)])
    touch('End', [])
    p.wait_for_function('Number(document.querySelector("#panorama").dataset.view.split(",")[2])>1.4')
    p.locator('#swapSphere').tap()
    shown(p, 'shore')
    snapshot(p, 'mobile-shore-360')
    p.locator('#leaveSphere').tap()
    p.locator('#start').tap()
    p.locator('#stick').wait_for()
    p.locator('#panoButton').tap()
    shown(p, 'square')
    p.locator('#leaveSphere').tap()
    p.locator('#stick').wait_for()
    p.close()

    p = page(fallback=True)
    p.locator('#atlasPanorama').click()
    shown(p, 'square')
    p.wait_for_timeout(225)
    assert p.evaluate('document.getElementById("sphere").getContext("2d")!==null')
    snapshot(p, 'software-360')
    p.locator('#swapSphere').click()
    shown(p, 'shore')
    p.keyboard.press('Escape')
    p.locator('#atlas').wait_for()
    p.close()
    browser.close()
    assert not external and not errors, (external, errors)
    print('PASS: offline square + station photos, drag, zoom, touch, map, position, fallback.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        check(pw)
