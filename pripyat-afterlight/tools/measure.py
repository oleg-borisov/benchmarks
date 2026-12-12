#!/usr/bin/env python3
"""Measure draw calls/triangles of a packed walkthrough at matched first-person poses.
Uses Playwright and a temporary, instrumented copy of a trusted local build.
Example: python tools/measure.py Pripyat.html --png ./frames --quality native
"""
import argparse
import base64
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

# Eye XZ, target XYZ. Eye height = 1.77 m, city vertical field of view = 61 degrees.
VIEWS = {
    'homes': [21, 106, 108, 10, 64],
    'block2': [4, 190, -60, 14, 190],
    'entry': [-22.55, 161, -21.7, 3.5, 167.7],
    'wheel': [-97, -224, -113.7, 11, -254.7],
    'square': [-22, -19, -47, 8, -61],
    'hotel': [5, -24, 67, 13, -104],
    'cars': [-166, -160, -154, 1.75, -174],
    'raduga': [89.18,39.17,93.72,1.68,43.08],
    'courtyard': [-7.34,291.88,-6.02,2.10,288.23],
    'booth': [66.21,75.38,67.43,1.21,73.02],
    'bench': [66.87,79.48,64.7,.58,80.8],
    'whitehouse': [76.85,97.47,97.75,20.5,85.5],
    'foyer': [92.3,41.02,93.72,1.13,43.08],
    'bank': [-191, 280, -80, 40, 0],
    'pool': [-534, -112, -548, 5.8, -90],
    'stadium': [-174, -489, -175, 5, -539],
    'sky1': [0, 0, -300, 90, .5],
    'sky2': [0, 0, -300, 90, 25],
    'sky3': [0, 0, -300, 90, -75]
}

DRAW = """({args,name,quality,save})=>{
  const [x,z,a,y,b]=args, p=window.localAudit, bank=name==='bank';
  p.place(bank); p.resize(quality);
  const pose={x,z,y:1.77,pitch:Math.atan2(y-1.77,Math.hypot(a-x,b-z)),yaw:Math.atan2(x-a,z-b)};
  p.city.root.visible=!bank&&!name.startsWith('sky');
  p.draw(pose,1.2);
  // Fill the view-dependent ground-cover queue as if the observer stood still.
  const st=(bank?p.coast:p.city).stream;
  if(st){
    for(let i=0;i<60;i++) st.litter.update(x,z,quality);
    p.draw(pose,1.2);
  }
  const {triangles,calls}=p.stats;
  const png=save?p.gl.domElement.toDataURL('image/png').split(',')[1]:null;
  return {name,quality,triangles,calls,png};
}"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('html', type=Path)
    parser.add_argument('--png', type=Path, help='optional output directory for the raw captures')
    parser.add_argument('--quality', choices=['low', 'balanced', 'native', 'ultra'], default='native')
    parser.add_argument('--views', nargs='+', choices=list(VIEWS), default=['homes', 'block2', 'entry'])
    parser.add_argument('--width',type=int,default=1280)
    parser.add_argument('--height',type=int,default=800)
    args = parser.parse_args()
    if not (1 <= args.width <= 8192 and 1 <= args.height <= 8192):
        parser.error('Expected viewport width and height in range 1–8192')
    if args.png:
        args.png.mkdir(parents=True, exist_ok=True)
    source = args.html.read_text(encoding='utf-8')
    marker = 'ready=true;panel('
    if source.count(marker) != 1 or '<script src=' in source:
        parser.error('Expected a local single-file Pripyat build from tools/pack.py')
    with sync_playwright() as pw, TemporaryDirectory() as tmp:
        app = Path(tmp) / 'measured.html'
        app.write_text(source.replace(marker, 'window.localAudit=renderer;' + marker), encoding='utf-8')
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'])
        page = browser.new_page(viewport={'width': args.width, 'height': args.height}, offline=True)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text[:900]) if m.type == 'error' else None)
        page.goto(app.as_uri())
        page.wait_for_function('!!window.localAudit', timeout=90000)
        for name in args.views:
            measurement = page.evaluate(DRAW, dict(args=VIEWS[name], name=name,
                                                    quality=args.quality, save=bool(args.png)))
            png = measurement.pop('png')
            if png:
                (args.png / (name + '.png')).write_bytes(base64.b64decode(png))
            if errors or not measurement['triangles']:
                raise RuntimeError(errors or 'No geometry rendered')
            print(json.dumps(measurement), flush=True)
        browser.close()


if __name__ == '__main__':
    main()

