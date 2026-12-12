#!/usr/bin/env python3
"""Check the real browser entry link and intended pilotis passage.
Requires playwright, Chromium chosen with CHROMIUM, no network in the app.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, sys
p=Path(sys.argv[1]).resolve(); temp=p.with_name('school-qacheck.html')
code=p.read_text(encoding='utf-8')
hook="ready=true;panel('intro');requestAnimationFrame(animate);"
assert hook in code
temp.write_text(code.replace(hook,"window.auditSchool={renderer,player};"+hook,1))
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
    args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
  tab=b.new_page(viewport={'width':960,'height':650})
  errors=[];tab.on('pageerror',lambda e: errors.append(str(e)))
  tab.on('console',lambda m: errors.append(m.text[:500]) if m.type=='error' else None)
  network=[]; tab.on('request',lambda r:network.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
  tab.goto(temp.as_uri()+'#school5')
  tab.wait_for_function('!!window.auditSchool',timeout=85000)
  tab.locator('#start').click()
  pose=tab.evaluate("""()=>{
    const player=auditSchool.player, field=player.field, c=.819,s=.574;
    const free=(x,z)=>field.free(-204+c*x+s*z,-701-s*x+c*z,.34);
    const clear=Array.from({length:86},(_,i)=>free(-49+i*.47,3.8)).every(Boolean);
    return {start:[player.x,player.z],clear,throughWall:free(20,0),insideButFree:free(-12,3.8),hitsColumn:free(-35.87,1.37)};
  }""")
  assert -249<pose['start'][0]<-246 and -674<pose['start'][1]<-671,pose
  assert pose['clear'] and pose['insideButFree'] and not pose['throughWall'] and not pose['hitsColumn'],pose
  tab.keyboard.down('w')
  tab.wait_for_function('awaitDummy=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))',timeout=15000)
  tab.keyboard.up('w')
  moved=tab.evaluate('[auditSchool.player.x,auditSchool.player.z]')
  assert moved!=pose['start'],(moved,pose)
  assert not errors and not network,(errors,network)
  print('PASS #school5, keyboard W, continuous pilotis route, column and wing collisions, zero application HTTP requests',pose)
  b.close()
finally:
 temp.unlink(missing_ok=True)
