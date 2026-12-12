"""Verify the walk boundary, UI map and fallback gallery on the production build."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def verify():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--chromium")
    cli.add_argument("--software", action="store_true")
    args = cli.parse_args()
    dist = Path(__file__).resolve().parents[1] / "dist"
    if not (dist / "index.html").is_file():
        cli.error("Run npm run build first")
    flags = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] if args.software else []
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(dist))) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/"
        browser = pw.chromium.launch(executable_path=args.chromium, args=flags)
        page = browser.new_page(viewport={"width": 1000, "height": 650})
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)
        page.goto(url + "?diagnostics&quality=low&place=18")
        page.wait_for_function("window.walkTest?.ready", timeout=120000)
        result = page.evaluate("""() => {
          const {places, player, collider, jump}=walkTest;
          const bad=[[94.6,124.1],[-350,243],[304,321],[-192,-230],[104,10],[102.4,49.5]];
          const invalidStart = player.x===places[0].x&&player.z===places[0].z;
          const blocked=bad.filter(p=>!jump(...p)).length;
          const ok=places.filter(p=>collider.clear(p.x,p.z)).length;
          return {invalidStart, blocked, ok, count:places.length};
        }""")
        assert result == {"invalidStart": True, "blocked": 6, "ok": 8, "count": 8}, result
        page.locator("#overview").click()
        scope = page.locator("dialog.city-map[open]")
        scope.get_by_role("heading", name="Дворцовая площадь", exact=True).wait_for()
        assert scope.locator(".map-list button").count() == 8
        box = scope.locator("canvas").bounding_box()
        page.mouse.click(box["x"]+18, box["y"]+18)
        scope.get_by_text("Прогулка ограничена Дворцовой площадью.", exact=True).wait_for()
        scope.get_by_role("button", name="Штаб гвардейского корпуса").click()
        page.wait_for_function("walkTest.player.x===walkTest.places[4].x && walkTest.player.z===walkTest.places[4].z")

        page.goto(url + "?gallery&place=15")
        page.get_by_role("heading", name="Дворцовая площадь", exact=True).wait_for()
        assert page.locator(".stills-badge").inner_text().endswith("01 / 8")
        page.locator("[data-map]").click()
        page.locator("dialog.city-map[open]").get_by_role("button", name="Восточная сторона площади").click()
        page.get_by_role("heading", name="Восточная сторона площади", exact=True).wait_for()
        assert page.locator(".stills-badge").inner_text().endswith("08 / 8")
        assert not errors, errors
        print("Eight in-bounds starts, six rejected outside jumps, scoped map and gallery, no HTTP/JS errors.")
        browser.close()
        server.shutdown()


if __name__ == "__main__":
    verify()
