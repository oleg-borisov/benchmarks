"""Verify extracted release ZIPs, not the contents of an uncompressed build dir.

For archives produced locally by tools/package.py. Execute only the known
loopback server from this checkout, once its exact bytes have been verified.
"""
import argparse
import contextlib
import hashlib
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import zipfile

from playwright.sync_api import sync_playwright
from browser_smoke import evidence, test
from localhost import MANIFEST, STARTERS, allowed


def unpack(path, root, portable):
    with zipfile.ZipFile(path) as archive:
        names = archive.namelist()
        assert len(names) == len(set(names)) and names == sorted(names)
        assert not archive.testzip()
        assert all(allowed(n) or n in {MANIFEST, "README.txt"} or
                   (not portable and n in STARTERS) for n in names)
        assert "index.html" in names
        archive.extractall(root)
    manifest = (root / MANIFEST).read_text(encoding="utf-8").splitlines()
    rows = [line.split("  ", 1) for line in manifest]
    assert [row[1] for row in rows] == [n for n in names if n != MANIFEST]
    for checksum, name in rows:
        assert hashlib.sha256((root / name).read_bytes()).hexdigest() == checksum, name
    sha = hashlib.sha256(path.read_bytes()).hexdigest()
    print(path.name, len(names), path.stat().st_size, sha, "CRC + checksums OK", flush=True)


@contextlib.contextmanager
def launcher(root, portable):
    if portable:
        yield root.resolve().as_uri() + "/"
    else:
        script = root / "localhost.py"
        assert script.read_bytes() == Path(__file__).with_name("localhost.py").read_bytes()
        proc = subprocess.Popen(
            [sys.executable, "-I", "-B", str(script)], cwd=root, stdout=subprocess.PIPE, text=True
        )
        try:
            url = proc.stdout.readline().strip()
            assert re.fullmatch(r"http://127\.0\.0\.1:[0-9]+/", url), url
            yield url
        finally:
            proc.terminate()
            proc.wait(timeout=10)


def run(archive, portable, out):
    with tempfile.TemporaryDirectory(prefix="Орёл 3D ") as tmp:
        root = Path(tmp)
        unpack(archive, root, portable)
        out.mkdir(parents=True, exist_ok=True)
        with launcher(root, portable) as url, sync_playwright() as pw:
            browser = pw.chromium.launch(
                executable_path=os.getenv("CHROMIUM") or None,
                args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
            )
            try:
                # The launch path used by a double-click has NO query string.
                p = browser.new_page(viewport={"width": 960, "height": 540}, offline=portable)
                errors = []
                p.on("pageerror", lambda e: errors.append(str(e)))
                p.on("requestfailed", lambda r: errors.append(r.url[:200]))
                p.on("request", lambda r: None if r.url.startswith((url,"blob:","data:")) else errors.append(r.url[:200]))
                p.goto(url + ("index.html" if portable else ""), wait_until="domcontentloaded")
                p.locator("#enter").wait_for(state="visible", timeout=120000)
                p.screenshot(path=out / "entry.jpg", quality=94)
                assert not errors, errors
                print("Default entry PASS", flush=True)
                p.close()
                evidence(browser, url, out)
                test(browser, url, False, out)
                test(browser, url, True, out)
            finally:
                browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archives", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--only", choices=["offline", "localhost"])
    args = parser.parse_args()
    for edition in [args.only] if args.only else ["offline", "localhost"]:
        run(args.archives / ("Oryol-" + edition + ".zip"), edition == "offline", args.out / edition)
