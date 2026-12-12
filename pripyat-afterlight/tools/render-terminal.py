#!/usr/bin/env python3
"""Offline WebGL A/B. The only A/B switch is the new terminal replacing the fallback."""
import argparse
import base64
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright
from pack import bundle

HERE = Path(__file__).resolve().parent
RENDER = """view => {
  const {renderer:r,player} = window.terminalTest;
  const [x,y,z] = view.position;
  const pose = {x,y,z,yaw:view.yaw,pitch:view.pitch,roll:view.roll};
  r.place(false);
  r.resize('native');
  r.finish.uniforms.lens.value = 0;
  r.cam.fov = view.fov;
  r.cam.updateProjectionMatrix();
  r.draw(pose,1.2);
  for(let i=0;i<35;i++)r.city.stream.litter.update(x,z,'native');
  r.draw(pose,1.2);
  return {
    active:!!r.city.terminalBounds,
    sceneReady:document.querySelectorAll('[data-inspect="terminal"]').length===1,
    clear:player.field.free(x,z,.51),
    bytes:r.gl.domElement.toDataURL('image/png').split(',')[1],
    triangles:r.stats.triangles,
    calls:r.stats.calls,
    matrix:r.cam.projectionMatrix.clone().multiply(r.cam.matrixWorldInverse).toArray()
  };
}"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--chromium', type=Path, help='optional path to an installed Chromium')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    view = json.loads(subprocess.check_output(['node', str(HERE / 'check-terminal.cjs')]))['pinhole']
    html = bundle()
    marker = 'ready=true;panel('
    model = 'window.buildRiverTerminal=function('
    if html.count(marker) != 1 or html.count(model) != 1:
        raise RuntimeError('Update test hooks; refusing a false A/B comparison.')
    html = html.replace(marker, 'window.terminalTest={renderer,player};'+marker)
    results = {}
    with TemporaryDirectory() as folder, sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=str(args.chromium.resolve()) if args.chromium else None,
            args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'])
        for label in ('before', 'after'):
            page = browser.new_page(viewport=dict(width=view['size'][0], height=view['size'][1]))
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda e: errors.append(e.text) if e.type == 'error' else None)
            f = Path(folder) / (label + '.html')
            f.write_text(html if label == 'after' else html.replace(model, 'window.disabledTerminal=function('),
                         encoding='utf-8')
            page.goto(f.as_uri()+'#terminal')
            page.wait_for_function('!!window.terminalTest||!document.querySelector("#atlas").hidden', timeout=150000)
            if errors or not page.evaluate('!!window.terminalTest'):
                raise RuntimeError(f'{label}: walk failed to start: {errors}')
            out = page.evaluate(RENDER, view)
            if errors or not out['sceneReady'] or not out['clear'] or out['active'] != (label == 'after'):
                raise RuntimeError(f'{label}: bad camera, fallback, landmark or renderer: {errors}')
            (args.output / (label + '.png')).write_bytes(base64.b64decode(out.pop('bytes')))
            results[label] = out
            page.close()
        browser.close()
    if results['before']['matrix'] != results['after']['matrix']:
        raise RuntimeError('Camera drift')
    (args.output / 'camera.json').write_text(json.dumps({'pinhole': view, **results}, indent=2))
    print('Same camera, no WebGL errors, clear viewpoint. See', args.output)


if __name__ == '__main__':
    main()
