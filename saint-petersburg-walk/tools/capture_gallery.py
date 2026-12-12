"""Capture stills from the actual production entry point (Python + Playwright)."""
import argparse
import base64
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def capture():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("indices", type=int, nargs="*", help="Capture only these zero-based views")
    parser.add_argument("--chromium", help="Path to a local Chromium executable")
    parser.add_argument("--software", action="store_true", help="Use SwiftShader instead of the GPU")
    parser.add_argument("--quality", choices=("low", "balanced", "high", "ultra"), default="ultra", help="Fixed quality for stills")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    dist = root / "dist"
    if not (dist / "index.html").is_file():
        parser.error("Build dist/ first: npm run build")
    gallery = root / "public" / "gallery"
    gallery.mkdir(exist_ok=True)
    handler = functools.partial(Quiet, directory=str(dist))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        flags = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] if args.software else []
        browser = pw.chromium.launch(executable_path=args.chromium, args=flags)
        page = browser.new_page(viewport={"width": 1152, "height": 672})
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.goto(f"http://127.0.0.1:{server.server_port}/?diagnostics&quality={args.quality}")
        page.wait_for_function("window.walkTest?.ready", timeout=120000)
        places = page.evaluate("walkTest.places")
        for i in args.indices or range(len(places)):
            if not 0 <= i < len(places):
                raise ValueError(f"No place with index {i}")
            data = page.evaluate("""i => {
                const {teleport, drawFrame, player, collider} = walkTest;
                teleport(i);
                if (!collider.clear(player.x, player.z)) throw new Error('Blocked viewpoint ' + i);
                drawFrame(0);
                return document.getElementById('world').toDataURL('image/webp', .90)
            }""", i)
            header, raw = data.split(",", 1)
            if header != "data:image/webp;base64" or errors:
                raise RuntimeError(f"Unable to render {i}: {header}, {errors}")
            (gallery / f"{i}.webp").write_bytes(base64.b64decode(raw))
            print(i, places[i]["name"])
        browser.close()
        server.shutdown()


if __name__ == "__main__":
    capture()
