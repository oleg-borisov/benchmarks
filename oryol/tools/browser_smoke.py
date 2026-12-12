"""Optional smoke test. Requires Playwright for Python plus Chromium, and npm run build."""
import argparse
import contextlib
import functools
import http.server
import math
import os
from pathlib import Path
import tempfile
import threading
import time

from playwright.sync_api import sync_playwright


class Static(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


@contextlib.contextmanager
def serve():
    """Exercise relative URLs at /dist/, not at the server root."""
    root = Path(__file__).resolve().parents[1]
    assert (root / "dist/index.html").exists(), "Run npm run build first"
    handler = functools.partial(Static, directory=str(root))
    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        worker = threading.Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/dist/"
        finally:
            server.shutdown()
            worker.join()


def test(browser, url, mobile, folder):
    label = "mobile" if mobile else "desktop"
    size = {"width": 390, "height": 844} if mobile else {"width": 1120, "height": 690}
    context = browser.new_context(viewport=size, is_mobile=mobile, has_touch=mobile, accept_downloads=True)
    p = context.new_page()
    p.set_default_timeout(60000)
    problems = []
    p.on("pageerror", lambda exc: problems.append(str(exc)))
    p.on("requestfailed", lambda req: problems.append(req.url + ": " + str(req.failure)))
    p.on("response", lambda r: problems.append(r.url) if r.status >= 400 else None)
    p.on("console", lambda m: problems.append(m.text[:550]) if m.type == "error" else None)
    p.on("request", lambda r: None if r.url.startswith((url, "data:", "blob:")) else problems.append(r.url))

    def snap():
        return p.evaluate("window.oryolSnapshot()")

    def shoot(name):
        p.screenshot(path=folder / f"{label}-{name}.jpg", quality=94)

    start = time.perf_counter()
    p.goto(url + "?test&metrics", wait_until="domcontentloaded")
    p.locator("#loading").wait_for(state="hidden", timeout=90000)
    s = snap()
    print(label, "ready", round(time.perf_counter()-start, 2), s["info"], s["render"], flush=True)
    assert s["mode"] == "intro" and s["area"] == "deck"
    assert s["info"]["fronts"] == 27 and s["info"]["trees"] > 1800
    assert s["prefs"]["quality"] == "auto"
    assert s["render"]["triangles"] > 10000 and s["render"]["calls"] > 15
    # Test the rendered frame rather than demanding wasteful triangle counts.
    assert p.evaluate("""() => {
      const probe = document.createElement('canvas'), ctx = probe.getContext('2d')
      probe.width = 32; probe.height = 20
      ctx.drawImage(document.querySelector('#city'),0,0,32,20)
      const levels = ctx.getImageData(0,0,32,20).data.filter((_,i) => i%4===1)
      return Math.max(...levels)-Math.min(...levels)>60
    }""")
    assert p.evaluate("document.body.scrollWidth <= innerWidth")
    shoot("start")
    p.locator("#enter").click()
    assert snap()["mode"] == "walk"
    if not mobile:
        # Keep the optional HUD on; it should not spin a still scene.
        p.wait_for_timeout(650)
        idle = snap()['totalFrames']
        p.wait_for_timeout(420)
        assert snap()['totalFrames'] == idle, "HUD wakes stationary render"
    if mobile:
        # Simultaneous movement on the left and a look gesture on the right.
        cdp = context.new_cdp_session(p)
        def fingers(event, positions):
            cdp.send("Input.dispatchTouchEvent", {"type": event, "touchPoints": [
                {"id": i+1, "x": x, "y": y} for i,(x,y) in enumerate(positions)
            ]})
        fingers("touchStart", [(81, 689), (267, 575)])
        fingers("touchMove", [(81, 628), (315, 562)])
        p.wait_for_timeout(1450)
        fingers("touchEnd", [])
        p.locator("#torch").tap()
        p.locator("#crouch").tap()
        assert p.locator("#crouch").get_attribute("aria-pressed") == "true"
    else:
        p.keyboard.down("w")
        p.wait_for_timeout(1550)
        live = snap()['draw']
        print('auto in motion',live,flush=True)
        assert live['moving'] and live['scale'] <= 1
        p.keyboard.up("w")
        p.keyboard.press("f")
        p.keyboard.down("ArrowLeft")
        p.wait_for_timeout(400)
        p.keyboard.up("ArrowLeft")
    moved = snap()
    distance = math.hypot(s["x"]-moved["x"], s["z"]-moved["z"])
    print(label, "movement", round(distance, 2), "yaw", moved["yaw"], "pitch", moved["pitch"], flush=True)
    assert distance > .12 and abs(s["yaw"]-moved["yaw"]) > .01
    assert moved["prefs"]["torch"] and abs(moved["pitch"]) < .32
    shoot("walk")
    if mobile:
        p.locator("#pause").tap()
    else:
        if p.evaluate("!!document.pointerLockElement"):
            p.evaluate("document.exitPointerLock()")
            p.wait_for_timeout(700)
        if snap()["mode"] == "walk":
            p.keyboard.press("Escape")
    p.locator("#panel").wait_for(state="visible")
    p.wait_for_function("!window.oryolSnapshot().draw.moving")
    assert snap()['draw']['scale'] == 1
    shoot("panel")
    if not mobile:
        with p.expect_download() as save:
            p.locator("#still").click()
        photo = folder / "camera.jpg"
        save.value.save_as(photo)
        assert photo.stat().st_size > 25000 and photo.read_bytes()[:2] == b"\xff\xd8"
        p.locator("[data-option=quality]").select_option("ultra")
        p.locator("[data-option=dusk]").check()
        p.wait_for_timeout(800)
        assert snap()["prefs"]["quality"] == "ultra" and snap()["prefs"]["dusk"]
        shoot("ultra-evening")
        p.locator("[data-option=dusk]").uncheck()
        p.locator("[data-option=quality]").select_option("balanced")
        assert snap()['prefs']['quality'] == 'balanced'
        p.locator("[data-option=quality]").select_option("auto")
        p.locator("[data-option=torch]").uncheck()
        p.locator("#about").click()
        assert p.locator("#sources").is_visible()
        assert "COPERNICUS" in p.locator("#dem").inner_text()
        for link in ["data/map.json", "data/dem.json", "sources.html", "THREE-LICENSE.txt"]:
            response = context.request.get(url + link)
            assert response.ok
            if link == "sources.html":
                assert "OpenStreetMap" in response.text()
        p.locator("#sources [data-settings]").click()
    p.locator("#panel [data-map]").click()
    assert snap()["mode"] == "atlas" and p.locator("#locations button").count() == 8
    shoot("map")
    for place in ([6] if mobile else [6, 2, 5, 0, 7, 4, 1, 3]):
        if snap()["mode"] != "atlas":
            p.keyboard.press("m")
        p.locator("#locations button").nth(place).click()
        p.wait_for_timeout(1050)
        frame = snap()
        assert frame["mode"] == "walk" and abs(frame["pitch"]) < .34
        print(label, place, frame["area"], frame["render"]["triangles"], frame["render"]["calls"], flush=True)
        shoot("view-" + str(place))
    if not mobile:
        # Steady-state render interval on this browser, not a hardware target.
        p.keyboard.down("ArrowRight")
        samples = p.evaluate("""async () => {
          const times = [];
          for (let n=0; n<12; n++) {
            await new Promise(resolve=>requestAnimationFrame(resolve));
            times.push(performance.now());
          }
          return times;
        }""")
        p.keyboard.up("ArrowRight")
        print("12 frames motion sample, FPS", round(11000/(samples[-1]-samples[0]), 2), flush=True)
    assert not problems, problems
    print(label, "PASS", round(time.perf_counter()-start, 2), flush=True)
    context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path)
    parser.add_argument("--mobile-only", action="store_true")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp, serve() as url, sync_playwright() as pw:
        out = args.out or Path(tmp)
        out.mkdir(parents=True, exist_ok=True)
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,
                                     args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        try:
            if not args.mobile_only:
                test(browser, url, False, out)
            test(browser, url, True, out)
        finally:
            browser.close()
