"""Loopback-only viewer for the extracted Oryol-localhost edition. Python 3.9+."""

import argparse
import hashlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
import stat
import webbrowser

TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json",
    ".csv": "text/csv; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".jpg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".bin": "application/octet-stream",
}
MANIFEST = "SHA256SUMS.txt"
STARTERS = {"localhost.py", "start-windows.cmd", "start-mac-linux.command"}
FOLDERS = {
    "assets", "data", "heritage", "m", "trees", "views",
    "bank-capture", "cathedral-capture", "garden-capture", "gostinaya-capture",
    "lenina-capture", "quarter-capture", "rail-capture", "square-capture",
    "yubileyny-capture",
}
PAGES = {
    "index.html", "coverage.html", "coverage.js", "compare.html",
    "compare.js", "sources.html", "THREE-LICENSE.txt", "material.html",
}


def allowed(name):
    """Portable relative names only. No encoded separators, devices or extra trees."""
    if name in PAGES:
        return True
    folder, _, leaf = name.partition("/")
    return (
        folder in FOLDERS
        and bool(re.fullmatch(r"[a-zA-Z0-9_-]+\.[a-z]+", leaf))
        and leaf.lower() not in {"rd11.webp", "side-check.jpg"}
        and not re.fullmatch(r"(?i:con|prn|aux|nul|com[0-9]|lpt[0-9])\..*", leaf)
        and Path(leaf).suffix in TYPES
        and ((folder == "assets") == (Path(leaf).suffix in {".js", ".css"}))
        and Path(leaf).suffix != ".html"
    )


def ensure_plain(path, directory=False):
    st = path.lstat()
    attrs = getattr(st, "st_file_attributes", 0)
    if (
        attrs & (stat.FILE_ATTRIBUTE_HIDDEN | stat.FILE_ATTRIBUTE_REPARSE_POINT)
        or not (stat.S_ISDIR if directory else stat.S_ISREG)(st.st_mode)
    ):
        raise ValueError(f"Not a plain {'directory' if directory else 'file'}: {path}")


def snapshot(root):
    """Check once; no filesystem paths are ever resolved from an HTTP request."""
    ensure_plain(root, True)
    manifest = root / MANIFEST
    ensure_plain(manifest)
    files = {}
    seen = set()
    for line in manifest.read_text(encoding="utf-8").splitlines():
        digest, _, name = line.partition("  ")
        if (
            not re.fullmatch("[0-9a-f]{64}", digest)
            or not (allowed(name) or name in STARTERS or name == "README.txt")
            or name.casefold() in seen
        ):
            raise ValueError("Invalid archive manifest")
        seen.add(name.casefold())
        path = root / name
        ensure_plain(path.parent, True)
        ensure_plain(path)
        data = path.read_bytes()
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(f"Checksum mismatch: {name}")
        if allowed(name):
            files["/" + name] = (TYPES[path.suffix], data)
    if "/index.html" not in files:
        raise ValueError("Missing index.html")
    files["/"] = files["/index.html"]
    return files


class Viewer(BaseHTTPRequestHandler):
    timeout = 12

    def log_message(self, *args):
        pass

    def allowed_origin(self):
        host = f"127.0.0.1:{self.server.server_port}"
        origin = "http://" + host
        return (
            self.headers.get_all("Host") == [host]
            and self.headers.get_all("Origin", [origin]) == [origin]
            and all(value.startswith(origin + "/") for value in self.headers.get_all("Referer", []))
            and self.headers.get_all("Sec-Fetch-Site", ["none"]) in (["none"], ["same-origin"])
        )

    def do_GET(self):
        if not self.allowed_origin():
            return self.send_error(403)
        # Exact byte-for-byte path lookup. No path joining, redirects or listing.
        item = self.server.files.get(self.path.partition("?")[0])
        if item is None:
            return self.send_error(404)
        mime, data = item
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cache-Control", "no-store")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; connect-src 'self' blob: data:; "
            "img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; "
            "object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
        )
        self.end_headers()
        if self.command == "GET":
            self.wfile.write(data)

    do_HEAD = do_GET


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--open", action="store_true", help="open in your default browser")
    parser.add_argument("--port", type=int, default=0, help="default: an available port")
    args = parser.parse_args()
    if not 0 <= args.port <= 65535:
        parser.error("port must be 0..65535")
    try:
        # Keep the application directory, including the final component,
        # un-resolved so lstat can reject a symlink or NTFS junction.
        files = snapshot(Path(__file__).absolute().parent)
        with ThreadingHTTPServer(("127.0.0.1", args.port), Viewer) as server:
            server.files = files
            url = f"http://127.0.0.1:{server.server_port}/"
            print(url, flush=True)
            print("Press Ctrl+C to stop the local viewer.", flush=True)
            if args.open:
                webbrowser.open(url)
            server.serve_forever()
    except KeyboardInterrupt:
        pass
    except (OSError, ValueError) as error:
        parser.exit(1, f"Cannot start: {error}\n")


if __name__ == "__main__":
    main()
