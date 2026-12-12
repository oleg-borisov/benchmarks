"""Measure visible geometry through the production walk camera, from the square."""
import argparse
import base64
import functools
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

from capture_gallery import Quiet


# Three estimated cameras, a geotagged panorama, two open-square views,
# two narrow gaps, and one negative control looking away from the subject.
ADM = "Главное Адмиралтейство"
VIEWS = [
    ("01", -141.87, 17.66, -239, 56, .123, ADM),
    ("02", -176.96, 49.38, -239, 56, .117, ADM),
    ("03", -189.19, 54.64, -239, 56, .123, ADM),
    ("panorama", -150, 93.72, -239, 56, .09, ADM),
    ("west", -22, 14, -295, 10, .056, ADM),
    ("dome", -158, 60, -352, 278, .073, "Исаакиевский собор"),
    ("east", 86, -51, 222, -112, .069, "Фасад / Мойка, 20 • Певческая капелла"),
    ("north", 8, -27, 46, -194, .106, "Фасад / Малый Эрмитаж"),
    ("away", -150, 93.72, 0, 0, .065, ADM),
]

# The two RGBA readbacks are done at a fixed clock; do not time this path.
# This is a conservative test of screen contribution, not semantic segmentation.
CHECK = """([x,z,a,b,pitch,name,save])=>{
    const {player,camera,renderer,collider,drawFrame,scene}=walkTest;
    if(!collider.clear(x,z)) throw Error('Obstructed camera');
    Object.assign(player,{x,z,pitch,yaw:Math.atan2(x-a,z-b)});
    drawFrame(0);
    const gl=renderer.getContext(), w=gl.drawingBufferWidth, h=gl.drawingBufferHeight;
    const read=()=>{
        drawFrame(0);
        const pixels=new Uint8Array(w*h*4);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        if(gl.isContextLost()) throw Error('Lost WebGL context');
        return pixels;
    };
    const seen=read(), image=save?renderer.domElement.toDataURL('image/png').split(',')[1]:null;
    const matches=[];
    scene.traverseVisible(obj=>{if(obj.name===name||obj.name.startsWith(name+' / ')) matches.push(obj)});
    if(!matches.length) throw Error('Missing: '+name);
    let hidden;
    try{for(const obj of matches)obj.visible=false; hidden=read()}
    finally{for(const obj of matches)obj.visible=true}
    let pixels=0;
    for(let i=0;i<seen.length;i+=4){
        if(Math.max(Math.abs(seen[i]-hidden[i]),Math.abs(seen[i+1]-hidden[i+1]),
          Math.abs(seen[i+2]-hidden[i+2]))>=8) pixels++;
    }
    return {image,pixels,w,h,eye:camera.position.y};
}"""


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium")
    parser.add_argument("--software", action="store_true")
    parser.add_argument("--output", type=Path, help="Optional directory for original views only")
    parser.add_argument("views", nargs="*", help="Optional subset, e.g. 01 02 west east")
    args = parser.parse_args()
    dist = Path(__file__).resolve().parents[1] / "dist"
    if not (dist / "index.html").is_file():
        parser.error("Build dist/ first: npm run build")
    chosen = [v for v in VIEWS if not args.views or v[0] in args.views]
    if not chosen or set(args.views) - {v[0] for v in VIEWS}:
        parser.error("Unknown view")
    if args.output:
        args.output.mkdir(parents=True, exist_ok=True)
    handler = functools.partial(Quiet, directory=str(dist))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        flags = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"] if args.software else []
        browser = pw.chromium.launch(executable_path=args.chromium, args=flags)
        page = browser.new_page(viewport={"width": 800, "height": 480})
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.goto(f"http://127.0.0.1:{server.server_port}/?diagnostics&quality=balanced")
        page.wait_for_function("window.walkTest?.ready", timeout=120000)
        page.evaluate("""() => {
            const {renderer,options,update}=walkTest;
            options.reflections=false; update('reflections');
            renderer.shadowMap.autoUpdate=false;
        }""")
        for key, *view in chosen:
            result = page.evaluate(CHECK, [*view, bool(args.output)])
            if args.output:
                (args.output / (key + ".png")).write_bytes(base64.b64decode(result["image"]))
            n = result["pixels"]
            print(key, n, f"{100*n/(result['w']*result['h']):.3f}%", flush=True)
            if (n > 0) == (key == "away") or abs(result["eye"] - 1.69) > .01:
                errors.append(f"{key}: changed={n}, eye={result['eye']}")
        browser.close()
        if errors:
            raise RuntimeError(errors)


if __name__ == "__main__":
    run()
