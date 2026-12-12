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
    context = browser.new_context(
        viewport=size, is_mobile=mobile, has_touch=mobile, accept_downloads=True
    )
    portable = url.startswith('file:')
    if portable:
        context.set_offline(True)
    p = context.new_page()
    p.set_default_timeout(60000)
    problems = []
    p.on("pageerror", lambda exc: problems.append(str(exc)))
    p.on(
        "requestfailed", lambda req: problems.append(req.url + ": " + str(req.failure))
    )
    p.on("response", lambda r: problems.append(r.url) if r.status >= 400 else None)
    p.on(
        "console",
        lambda m: problems.append(m.text[:550]) if m.type == "error" else None,
    )
    p.on(
        "request",
        lambda r: (
            None
            if r.url.startswith((url, "data:", "blob:"))
            else problems.append(r.url)
        ),
    )

    def snap():
        return p.evaluate("window.oryolSnapshot()")

    def shoot(name):
        p.screenshot(path=folder / f"{label}-{name}.jpg", quality=94)

    start = time.perf_counter()
    # The default bank view contains animated water. Check that the HUD
    # stays idle using the same stationary, lengthwise deck shot as v2.
    p.goto(url + ("index.html" if portable else "") + "?test&metrics&place=alexander", wait_until="domcontentloaded")
    # The loopback edition deliberately forbids unsafe-eval. Playwright's
    # wait_for_function uses eval in the page; poll through locators instead.
    p.locator("#loading[hidden], #retry:not([hidden])").first.wait_for(
        state="attached", timeout=90000
    )
    assert p.locator("#loading").is_hidden(), problems
    s = snap()
    print(
        label,
        "ready",
        round(time.perf_counter() - start, 2),
        s["info"],
        s["render"],
        flush=True,
    )
    assert s["mode"] == "intro" and s["area"] == "deck"
    assert s["info"]["capture"] >= 37 and s["info"]["trees"] > 1800
    assert set(s["info"]["packs"]) >= {
        "bank",
        "rail",
        "lenina",
        "square",
        "cathedral",
        "yubileyny",
        "garden",
        "gostinaya",
        "quarter",
    }
    assert s["prefs"]["quality"] == "auto"
    assert s["render"]["triangles"] > 10000 and s["render"]["calls"] > 15
    # Test the rendered frame rather than demanding wasteful triangle counts.
    # Read the composited backing layer, not a WebGL buffer deliberately
    # discarded after presentation. No need to retain every frame for QA.
    assert p.evaluate("""async bytes => {
      const probe = document.createElement('canvas'), ctx = probe.getContext('2d')
      probe.width = 32; probe.height = 20
      const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:'image/png'}))
      ctx.drawImage(bitmap,0,0,32,20)
      bitmap.close()
      const levels = ctx.getImageData(0,0,32,20).data.filter((_,i) => i%4===1)
      return Math.max(...levels)-Math.min(...levels)>60
    }""", list(p.screenshot(type="png", clip={"x":0,"y":0,"width":200,"height":int(p.viewport_size["height"]*.58)})))
    assert p.evaluate("document.body.scrollWidth <= innerWidth")
    shoot("start")
    p.locator("#enter").click()
    assert snap()["mode"] == "walk"
    if not mobile:
        # Keep the optional HUD on; it should not spin a still scene.
        p.wait_for_timeout(650)
        idle = snap()["totalFrames"]
        p.wait_for_timeout(420)
        assert snap()["totalFrames"] == idle, "HUD wakes stationary render"
        assert not snap()["scheduled"], "idle Auto should not poll rAF"
    if mobile:
        # Simultaneous movement on the left and a look gesture on the right.
        cdp = context.new_cdp_session(p)

        def fingers(event, positions):
            cdp.send(
                "Input.dispatchTouchEvent",
                {
                    "type": event,
                    "touchPoints": [
                        {"id": i + 1, "x": x, "y": y}
                        for i, (x, y) in enumerate(positions)
                    ],
                },
            )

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
        live = snap()["draw"]
        print("auto in motion", live, flush=True)
        assert live["moving"] and live["scale"] <= 1
        p.keyboard.up("w")
        p.keyboard.press("f")
        p.keyboard.down("ArrowLeft")
        p.wait_for_timeout(400)
        p.keyboard.up("ArrowLeft")
    moved = snap()
    distance = math.hypot(s["x"] - moved["x"], s["z"] - moved["z"])
    print(
        label,
        "movement",
        round(distance, 2),
        "yaw",
        moved["yaw"],
        "pitch",
        moved["pitch"],
        flush=True,
    )
    assert distance > 0.12 and abs(s["yaw"] - moved["yaw"]) > 0.01
    assert moved["prefs"]["torch"] and abs(moved["pitch"]) < 0.32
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
    deadline = time.monotonic() + 60
    while snap()["draw"]["moving"]:
        assert time.monotonic() < deadline, "render never settled after pause"
        p.wait_for_timeout(80)
    assert snap()["draw"]["scale"] == 1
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
        p.locator("[data-option=quality]").select_option("native")
        p.wait_for_timeout(300)
        native = snap()["draw"]
        assert native["quality"] == "native" and native["scale"] == 1
        print("High resolution", native, flush=True)
        p.locator("[data-option=quality]").select_option("balanced")
        assert snap()["prefs"]["quality"] == "balanced"
        p.locator("[data-option=quality]").select_option("auto")
        p.locator("[data-option=torch]").uncheck()
        p.locator("#about").click()
        assert p.locator("#sources").is_visible()
        assert "COPERNICUS" in p.locator("#dem").inner_text()
        for link in [] if portable else [
            "data/map.json",
            "data/dem.json",
            "sources.html",
            "THREE-LICENSE.txt",
        ]:
            response = context.request.get(url + link)
            assert response.ok
            if link == "sources.html":
                assert "OpenStreetMap" in response.text()
        p.locator("#sources [data-settings]").click()
    p.locator("#panel [data-map]").click()
    assert snap()["mode"] == "atlas" and p.locator("#locations button").count() == 8
    assert "2020–2021" in p.locator("#locations button").nth(2).inner_text()
    shoot("map")
    for place in [6] if mobile else [6, 2, 5, 0, 7, 4, 1, 3]:
        if snap()["mode"] != "atlas":
            p.keyboard.press("m")
        p.locator("#locations button").nth(place).click()
        p.wait_for_timeout(1050)
        frame = snap()
        assert frame["mode"] == "walk" and abs(frame["pitch"]) < 0.34
        print(
            label,
            place,
            frame["area"],
            frame["render"]["triangles"],
            frame["render"]["calls"],
            flush=True,
        )
        shoot("view-" + str(place))
        if place in (1, 6):
            # Jump to a distant camera, no movement to repair the first view.
            # The central sky over the square and cathedral must not be clear black.
            region = {"x": round(size["width"] * .3), "y": 2,
                      "width": round(size["width"] * .4), "height": 75}
            assert p.evaluate("""async bytes => {
              const c = document.createElement('canvas'), ctx = c.getContext('2d')
              const sky = await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:'image/png'}))
              ctx.drawImage(sky,0,0,24,12)
              sky.close()
              const green = ctx.getImageData(0,0,24,12).data.filter((_,i) => i%4===1)
              return green.filter(x => x>35).length > .65*green.length
            }""", list(p.screenshot(type="png", clip=region))), "sky missing after map jump"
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
        print(
            "12 frames motion sample, FPS",
            round(11000 / (samples[-1] - samples[0]), 2),
            flush=True,
        )
    assert not problems, problems
    print(label, "PASS", round(time.perf_counter() - start, 2), flush=True)
    context.close()


def evidence(browser, url, folder):
    """Visit real public pages, including their links under a non-root base."""
    for width in (1120, 390):
        p = browser.new_page(viewport={"width": width, "height": 850})
        portable = url.startswith("file:")
        if portable:
            p.context.set_offline(True)
        problems = []
        p.on("pageerror", lambda exc: problems.append(str(exc)))
        p.on(
            "requestfailed",
            lambda req: problems.append(req.url + ": " + str(req.failure)),
        )
        p.on("response", lambda r: problems.append(r.url) if r.status >= 400 else None)
        p.on(
            "request",
            lambda r: (
                None
                if r.url.startswith((url, "data:", "blob:"))
                else problems.append(r.url)
            ),
        )
        p.goto(url + "coverage.html")
        p.locator("#details h2").wait_for()
        assert "банк" in p.locator("#details h2").inner_text().lower()
        assert "151" in p.locator("#summary").inner_text()
        assert p.locator("#list button").count() == 158
        assert p.evaluate("document.body.scrollWidth <= innerWidth")
        p.screenshot(path=folder / f"survey-{width}.jpg", quality=90)
        p.select_option("#filter", "gaps")
        assert p.locator("#list button").count() == 4
        p.select_option("#filter", "removed")
        assert p.locator("#list button").count() == 1
        assert "30А" in p.locator("#details h2").inner_text()
        p.select_option("#filter", "")
        p.select_option("#area", "all")
        assert p.locator("#list button").count() == 1010
        p.fill("#search", "w1212664645")
        assert p.locator("#list button").count() == 1
        p.goto(url + "compare.html")
        assert p.locator("figure img").evaluate_all(
            "imgs => imgs.map(i=>i.naturalWidth)"
        ) == [960, 960]
        assert p.evaluate("document.body.scrollWidth <= innerWidth")
        p.screenshot(path=folder / f"comparison-{width}.jpg", quality=90)
        p.locator("#mesh").click()
        assert p.locator("#wipe").input_value() == "0"
        p.locator("#photo").click()
        assert p.locator("#wipe").input_value() == "100"
        p.goto(url + "sources.html#photographic-coverage")
        assert p.locator("section[id$=-capture]").count() == 10
        assert "2020–2021" in p.locator("#cinema-capture").inner_text()
        assert "08:15" in p.locator("#cinema-validation").inner_text()
        assert "03:06" in p.locator("#route-validation").inner_text()
        assert p.locator("#route-validation video, #route-validation iframe").count() == 0
        assert p.locator("#cinema-validation video, #cinema-validation iframe").count() == 0
        assert p.locator("#photographic-coverage").count() == 1
        assert p.evaluate("document.body.scrollWidth <= innerWidth")
        assert p.locator('#square-capture a[href*="curid=137918378"]').count() >= 1
        assert p.evaluate("Array.from(document.images).every(i=>i.naturalWidth>0)")
        assert not p.evaluate(
            """Array.from(document.links).filter(a=>a.getAttribute('href').startsWith('#')&&!document.getElementById(a.hash.slice(1))).map(a=>a.hash)"""
        )
        if portable:
            # Exercise the actual projected material via the separate evidence tab.
            p.locator('a[href*="material.html?file="]').first.click()
            # The placeholder can have a CSS size before its blob is decoded.
            assert p.locator('img[src^="blob:"]').first.evaluate(
                "async img => { await img.decode(); return img.naturalWidth > 0 }"
            )
            assert p.locator("#save").get_attribute("href").startswith("blob:")
            assert p.locator("#save").get_attribute("download")
        if not portable and width == 1120:
            hrefs = p.evaluate(
                "Array.from(new Set(Array.from(document.links,a=>a.href.split('#')[0]).filter(url=>url.startsWith(location.origin))))"
            )
            for link in hrefs:
                r = p.request.get(link)
                assert r.ok, (link, r.status)
        assert not problems, problems
        print("evidence", width, "PASS", flush=True)
        p.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path)
    parser.add_argument("--mobile-only", action="store_true")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp, serve() as url, sync_playwright() as pw:
        out = args.out or Path(tmp)
        out.mkdir(parents=True, exist_ok=True)
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM") or None,
            args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
        )
        try:
            if not args.mobile_only:
                evidence(browser, url, out)
                test(browser, url, False, out)
            test(browser, url, True, out)
        finally:
            browser.close()
