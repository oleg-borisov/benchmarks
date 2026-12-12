"""Reproduce the four cinema verification views against local Vite, without
adding a camera-control endpoint to the built site. Requires Python Playwright.
"""

import argparse
import os
from pathlib import Path
from playwright.sync_api import sync_playwright


# x, z, target x, target z, pitch radians, vertical field of view in degrees.
# These are virtual controls, not GPS fixes for the source cameras.
VIEWS = [
    ("front", "Улица Ленина", "Портик и входная площадка", [-431.4, -149.58, -406.86, -152.78, .138, 49]),
    ("left", "Северный подход", "Колоннада и боковой спуск", [-419, -172.4, -405.47, -150.65, .226, 57]),
    ("right", "Южный подход", "Угловая опора и три проёма", [-412, -127.6, -404.5, -146, .191, 60]),
    ("back", "Со двора", "Эркер и боковые крылья", [-338.09, -157.18, -367.09, -157.22, .215, 54]),
]

HARNESS = """
import {makeWorld} from '/src/world.js'
const {rig,render,route}=await makeWorld(document.querySelector('#city'),()=>{},true)
rig.resize('native')
document.querySelectorAll('body main >*:not(canvas)').forEach(el=>el.style.display='none')
const opts={quality:'native',lens:0,exposure:0,motion:0,sharpness:.55,shafts:true,
  bounce:true,sound:false,dusk:false,torch:false,reflections:true}
window.cinemaView=([x,z,a,b,tilt,f])=>{
  const loc=route.locate(x,z)
  if(!loc) throw Error('Outside the walkable area: '+x+', '+z)
  rig.camera.position.set(x,loc.y+1.66,z)
  rig.camera.rotation.set(tilt,Math.atan2(x-a,z-b),0,"YXZ")
  rig.camera.fov=f
  rig.camera.updateProjectionMatrix()
  render(opts,0,true)
  return [x,z,loc.y,loc.area,rig.renderer.info.render.triangles]
}
"""


def sheet(browser, out):
    tiles = "".join(
        f'<section><img src="{file}.jpg"><p><i>{i:02}</i><b>{name}</b>{label}</p></section>'
        for i, (file, name, label, _) in enumerate(VIEWS, 1)
    )
    html = """<!doctype html><html lang="ru"><meta charset="utf-8"><style>
    * {box-sizing:border-box}
    body {margin:0;padding:24px 28px 22px;background:#172025;color:#fff4e3;font:17px Arial,sans-serif}
    header {display:flex;justify-content:space-between;align-items:baseline;margin:0 0 16px}
    h1 {margin:0;font:36px Georgia,serif;letter-spacing:-.4px}
    header span {color:#bcd3d5;font-size:20px}
    main {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 16px}
    img {display:block;width:100%;height:auto}
    p {margin:9px 0 0;color:#dce7e5;display:flex;align-items:baseline;gap:12px}
    b {font-weight:500;color:#f1d7b1;font-size:20px}
    i {font-size:15px;color:#a3b8bd;font-style:normal;letter-spacing:1.6px}
    footer {margin-top:19px;border-top:1px solid #40565a;padding-top:12px;line-height:1.55;font-size:14px;color:#c4cfcf}
    </style>
    <header><h1>«Победа» &nbsp;·&nbsp; Орёл, Ленина, 22</h1>
    <span>3D-реконструкция до ремонта &nbsp;·&nbsp; 2020–2021</span></header>
    <main>""" + tiles + """</main>
    <footer>Четыре вида одной модели в WebGL 2. Не фотоскан: высоты, кровля и скрытые стороны оценены.
    Кадры видеозаписей в лист не включены.<br>
    © OpenStreetMap contributors &nbsp;·&nbsp; Фактуры: loyna / Wikimedia Commons, CC BY-SA 3.0; Poly Haven, CC0
    &nbsp;·&nbsp; Виды: CC BY-SA 4.0 &nbsp;·&nbsp; Полный перечень: «Как собран город» → «Кинотеатр».</footer></html>"""
    index = out / "sheet.html"
    index.write_text(html, encoding="utf-8")
    page = browser.new_page(viewport={"width": 1512, "height": 350})
    page.goto(index.resolve().as_uri())
    assert page.evaluate("Array.from(document.images).every(i=>i.naturalWidth===1100)")
    page.screenshot(path=out / "cinema-proof.jpg", full_page=True, quality=92)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path(".cache/cinema"))
    parser.add_argument("--port", type=int, default=5173, help="Local Vite server port")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM") or None,
            args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
        )
        page = browser.new_page(viewport={"width": 1100, "height": 660})
        issues = []
        page.on("pageerror", lambda exc: issues.append(str(exc)))
        page.on("requestfailed", lambda req: issues.append(req.url))
        page.on("console", lambda m: issues.append(m.text) if m.type == "error" else None)
        page.route(
            "**/src/main.js*",
            lambda route: route.fulfill(content_type="text/javascript", body=HARNESS),
        )
        page.goto(f"http://127.0.0.1:{args.port}/")
        page.wait_for_function("typeof window.cinemaView === 'function'", timeout=90000)
        for file, _, _, pose in VIEWS:
            print(file, page.evaluate("pose=>window.cinemaView(pose)", pose), flush=True)
            page.screenshot(path=args.out / (file + ".jpg"), quality=94)
        assert not issues, issues
        sheet(browser, args.out)
        browser.close()


if __name__ == "__main__":
    main()
