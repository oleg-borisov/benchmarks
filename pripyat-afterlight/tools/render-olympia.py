#!/usr/bin/env python3
"""Offline WebGL A/B. The only A/B switch is the new Olympia replacing the fallback."""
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
  const {renderer:r,player} = window.olympiaTest;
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
  const paths={};
  if(r.city.olympiaBounds){
    const A=.6621448092701101,C=Math.cos(A),S=Math.sin(A);
    const at=(x,z)=>[-180.5+C*x+S*z,-293.97-S*x+C*z];
    const route=(name,...pts)=>{
      let n=0;
      for(let i=1;i<pts.length;i++){
        const [u,v]=pts[i-1],[a,b]=pts[i],N=1+Math.ceil(Math.hypot(u-a,v-b)/.055);
        for(let j=0;j<=N;j++){
          const [sx,sz]=at(u+(a-u)*j/N,v+(b-v)*j/N);
          if(!player.field.free(sx,sz,.36))throw new Error('Blocked path '+name+' '+sx+','+sz);
          if(name==='arcade'&&Math.abs(player.field.groundY(sx,sz)-player.field.groundY(...at(20,-22)))>.02)
            throw new Error('Uneven landing '+name);
          n++;
        }
      }
      paths[name]=n;
    };
    route('northApproach',[2.07,-35.13],[8.69,-28.19],[8.69,-26.63]);
 route('arcade',[8.69,-26.63],[8.69,-22.561],[30.47,-22.561],[32.31,-22.561],[37.33,-22.561]);
 route('entrance',[37.33,-22.561],[37.33,-24.29],[31.81,-24.29],[31.81,-27.1],[31.12,-27.1]);
 route('canopy',[37.99,2.01],[45.18,2.01],[45.18,4.02]);
 route('westEnd',[2.07,-35.13],[3.64,-36.47],[4.47,-26.26],[4.47,-22.69]);
  }
  return {
    paths,
    active:!!r.city.olympiaBounds,
    sceneReady:document.querySelectorAll('[data-inspect="olympia"]').length===1,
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
    parser.add_argument('--survey', action='store_true', help='use the smoothed municipal terrain for both views')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    view = json.loads(subprocess.check_output(['node', str(HERE / 'check-olympia.cjs')]))['pinhole']
    if args.survey:
        # Same foundation for the old and new buildings.
        view["position"][1] += json.loads(subprocess.check_output(
            ['node', str(HERE / 'check-olympia.cjs')]))['survey']['datum']
    html = bundle()
    marker = 'ready=true;panel('
    model = 'window.buildOlympia=function('
    if html.count(marker) != 1 or html.count(model) != 1:
        raise RuntimeError('Update test hooks; refusing a false A/B comparison.')
    html = html.replace(marker, 'window.olympiaTest={renderer,player};'+marker)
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
            f.write_text(html if label == 'after' else html.replace(model, 'window.disabledOlympia=function('),
                         encoding='utf-8')
            page.goto(f.as_uri()+('?terrain=survey' if args.survey else '')+'#olympia')
            page.wait_for_function('!!window.olympiaTest||!document.querySelector("#atlas").hidden', timeout=150000)
            if errors or not page.evaluate('!!window.olympiaTest'):
                raise RuntimeError(f'{label}: walk failed to start: {errors}')
            out = page.evaluate(RENDER, view)
            if errors or not out['sceneReady'] or not out['clear'] or out['active'] != (label == 'after'):
                raise RuntimeError(f'{label}: bad camera, fallback, landmark or renderer: {errors}')
            (args.output / (label + '.png')).write_bytes(base64.b64decode(out.pop('bytes')))
            results[label] = out
            if label == 'after':
                import math
                a = .6621448092701101
                def pose(x,z,y,u,v,h,fov):
                    ca,sa=math.cos(a),math.sin(a)
                    return {**view, 'position':[-180.5+ca*x+sa*z,y+view['position'][1]-1.75569144,-293.97-sa*x+ca*z],
                            'yaw':a+math.atan2(x-u,z-v), 'pitch':math.atan2(h-y,math.hypot(u-x,v-z)),
                            'roll':0, 'fov':fov}
                for key,cam in [('entry',pose(39.057,-23.623,1.66,30.47,-22.75,2.482,42)),
                                ('arcade',pose(16.34,-22.672,1.997,29.382,-23.32,1.997,57)),
                                ('side',pose(63.195,-9.41,1.75,46.81,-9.544,2.37,48)),
                                ('corner',pose(-2.486,-31.757,1.726,4.55,-22.52,2.32,56))]:
                    sample=page.evaluate(RENDER,cam)
                    if errors:
                        raise RuntimeError(f'{key}: {errors}')
                    (args.output / (key+'.png')).write_bytes(base64.b64decode(sample.pop('bytes')))
                    results[key]={**sample,'view':cam}
            page.close()
        browser.close()
    if results['before']['matrix'] != results['after']['matrix']:
        raise RuntimeError('Camera drift')
    (args.output / 'camera.json').write_text(json.dumps({'pinhole': view, **results}, indent=2))
    print('Same camera, no WebGL errors, clear viewpoint. See', args.output)


if __name__ == '__main__':
    main()
