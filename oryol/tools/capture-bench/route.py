"""Measure fixed, prewarmed WebGL movement on an unmodified local Oryol Git checkout.
This runs a local Vite server and intercepts the application entry for this test only.
"""
import argparse
import contextlib
import json
import math
import os
from pathlib import Path
import socket
import statistics
import subprocess
import time
from playwright.sync_api import sync_playwright


@contextlib.contextmanager
def serve(root):
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    command = ["node", "node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", str(port), "--strictPort"]
    proc = subprocess.Popen(command, cwd=root)
    try:
        for _ in range(120):
            if proc.poll() is not None:
                raise RuntimeError("Vite refused the test port")
            try:
                with socket.create_connection(("127.0.0.1", port), timeout=.4):
                    break
            except OSError:
                time.sleep(.2)
        else:
            raise TimeoutError("Local Vite server")
        yield f"http://127.0.0.1:{port}/"
    finally:
        proc.terminate()
        proc.wait(timeout=10)


def run(root, out):
    source = (root / "tools/capture-bench/entry.js").read_text(encoding="utf-8")
    # Use the same entry and hardware-independent scenarios on both checkouts.
    results = {}
    with serve(root) as url, sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM") or None,
            args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
        )
        page = browser.new_page(viewport={"width": 1120, "height": 690})
        problems = []
        page.on("pageerror", lambda e: problems.append(str(e)))
        page.on("requestfailed", lambda r: problems.append(r.url))
        page.on("console", lambda m: problems.append(m.text) if m.type == "error" else None)
        page.route("**/src/main.js*", lambda r: r.fulfill(content_type="text/javascript", body=source))
        page.goto(url, wait_until="domcontentloaded", timeout=90000)
        page.locator("#loading").wait_for(state="hidden", timeout=120000)
        for label, idx in [
            ("alexander", 3), ("lenina", 0), ("cathedral", 6), ("bank", "bank"),
            ("square", 1), ("jubilee", 5), ("cinema", 2), ("river", 4), ("park", 7)
        ]:
            d = page.evaluate(STEPS, idx)
            m = d["timing"]
            d["median"] = round(statistics.median(m), 2)
            d["p95"] = sorted(m)[math.ceil(.95 * len(m)) - 1]
            d["over50"] = sum(x > 50 for x in m)
            print(label, d["median"], d["p95"], d["over50"], statistics.median(d["geometry"]), statistics.median(d["calls"]), flush=True)
            assert d["w"] == 437 and d["h"] == 269
            results[label] = d
        assert not problems, problems
        browser.close()
    out.write_text(json.dumps(results, indent=2) + "\n", encoding="utf-8")


STEPS = """
index=>{
    const {rig,render}=debugWorld, gl=rig.renderer.getContext(), px=new Uint8Array(4)
    function flush(){gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)}
    opts.quality='low';opts.reflections=false;rig.resize('low',.5)
    rig.camera.fov=66;rig.camera.updateProjectionMatrix()
    visit(index==='bank'?{id:'bank',at:ALEX.from(5.43,-4.76),aim:[-317.65,265.96],tilt:-.078}:index)
    flush()
    const pos=rig.camera.position.clone(), y=rig.camera.rotation.y
    function step(i) {
      rig.camera.position.copy(pos)
      rig.camera.rotation.y=y+(index===3?.85:.19)*i/24
      rig.camera.translateZ(-i*.073)
      render(opts,i*.02,false,true);flush()
    }
    for(let i=0;i<24;i+=3)step(i)
    const timing=[],geometry=[],calls=[]
    for(let i=0;i<24;i++){
      const then=performance.now();step(i);timing.push(+(performance.now()-then).toFixed(2))
      geometry.push(rig.renderer.info.render.triangles);calls.push(rig.renderer.info.render.calls)
    }
    return {fov:rig.camera.fov,w:gl.drawingBufferWidth,h:gl.drawingBufferHeight,timing,geometry,calls}
  }
"""


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--root", type=Path, default=Path.cwd(), help="oryol/ folder after npm ci")
    cli.add_argument("--out", type=Path, required=True)
    args = cli.parse_args()
    run(args.root, args.out)
