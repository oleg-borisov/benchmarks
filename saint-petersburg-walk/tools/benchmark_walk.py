"""Fixed-resolution route through a production build; optional Python + Playwright."""
import argparse
import functools
import json
from http.server import ThreadingHTTPServer
from pathlib import Path
from statistics import mean, median
from threading import Thread

from playwright.sync_api import sync_playwright

from capture_gallery import Quiet


# Two warm-ups per start, then four walking and four turning frames. Keep the
# camera path independent of frame time; drawFrame(0) deliberately bypasses
# automatic resolution changes. Count shadows, mirrors and the final pass.
ROUTE = """index => {
    const {teleport, drawFrame, player, places, renderer} = walkTest;
    const gl = renderer.getContext(), pixel = new Uint8Array(4), result = [];
    renderer.info.autoReset = false;
    teleport(index);
    const start = places[index];
    for (let i = -2; i < 8; i++) {
        const step = i + 2;
        player.x = start.x - .114 * Math.sin(start.yaw) * step;
        player.z = start.z - .114 * Math.cos(start.yaw) * step;
        player.yaw = start.yaw + (i >= 4 ? .036 * step : 0);
        renderer.info.reset();
        const t = performance.now();
        drawFrame(0);
        // Wait for GPU completion, rather than reporting JS submission time.
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        const ms = performance.now() - t;
        if (gl.isContextLost()) throw Error('Lost WebGL context');
        const {calls, triangles} = renderer.info.render;
        if (i >= 0) result.push({index, i, ms, calls, triangles});
    }
    return result;
}"""


def benchmark():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dist", type=Path, default=Path(__file__).resolve().parents[1] / "dist")
    parser.add_argument("--chromium", help="Path to a local Chromium executable")
    parser.add_argument("--software", action="store_true", help="Use SwiftShader instead of the GPU")
    args = parser.parse_args()
    if not (args.dist / "index.html").is_file():
        parser.error("Build dist/ first: npm run build")
    handler = functools.partial(Quiet, directory=str(args.dist))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        flags = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] if args.software else []
        browser = pw.chromium.launch(executable_path=args.chromium, args=flags)
        page = browser.new_page(viewport={"width": 800, "height": 480})
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.goto(f"http://127.0.0.1:{server.server_port}/?diagnostics&quality=balanced")
        page.wait_for_function("window.walkTest?.ready", timeout=120000)
        frames = []
        for index in (0, 1, 2, 4, 5, 6):
            frames.extend(page.evaluate(ROUTE, index))
        size = page.locator("#world").evaluate("canvas => [canvas.width, canvas.height]")
        browser.close()
        server.shutdown()
    if errors or size != [800, 480]:
        raise RuntimeError(f"Unexpected run: {size}, {errors}")
    print(json.dumps({
        "size": size,
        "software_requested": args.software,
        "median_ms": median(frame["ms"] for frame in frames),
        "mean_draws": mean(frame["calls"] for frame in frames),
        "mean_triangles": mean(frame["triangles"] for frame in frames),
        "frames": frames,
    }, indent=2))


if __name__ == "__main__":
    benchmark()
