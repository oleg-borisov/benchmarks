from playwright.sync_api import sync_playwright
import os, time, statistics, math, json

with sync_playwright() as pw:
    b = pw.chromium.launch(
        executable_path=os.getenv("CHROMIUM") or None,
        args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
    )
    p = b.new_page(viewport={"width": 1120, "height": 690})
    p.on("pageerror", lambda e: print("ERROR", e, e.stack[:800], flush=True))
    p.on("requestfailed", lambda e: print("failed", e.url, e.failure, flush=True))
    t = time.time()
    p.goto(
        "http://127.0.0.1:4227/harness.html",
        wait_until="domcontentloaded",
        timeout=90000,
    )
    p.locator("#loading").wait_for(state="hidden", timeout=90000)
    print("ready", time.time() - t, flush=True)
    for idx in [3, 0, 6, "bank"]:
        print("CASE", idx, flush=True)
        d = p.evaluate(
            """index=>{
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
  }""",
            idx,
        )
        m = d["timing"]
        print(
            "SUMMARY",
            idx,
            "ms",
            statistics.median(m),
            "p95",
            sorted(m)[math.ceil(0.95 * len(m)) - 1],
            ">50",
            sum(t > 50 for t in m),
            "triangles",
            statistics.median(d["geometry"]),
            "calls",
            statistics.median(d["calls"]),
            d["w"],
            d["h"],
            flush=True,
        )
        print(json.dumps(d), flush=True)
    b.close()
