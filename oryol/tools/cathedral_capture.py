"""Offline, deterministic photo UV/visibility builder. No HTTP, no browser.

From oryol/: python tools/cathedral_capture.py /path/to/cc-photos [--bake]
Use the exact original/thumbnail names and SHA256s in control.json.
Atlas is CC BY-SA 4.0; see docs/cathedral-capture.md for authors and sources.
"""

import argparse
import hashlib
import json
import struct
import subprocess
import tempfile
from pathlib import Path

import cv2 as cv
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "cathedral-capture"
PADDING = 12


def atlas(folder):
    meta = json.loads((OUT / "control.json").read_text())
    width, height = meta["width"], meta["height"]
    sheet = np.zeros((height, width, 3), "uint8")
    occupied = np.zeros((height, width), bool)
    depth = bytearray()
    patches = sorted(meta["tiles"].items())
    for key, source in meta["sources"].items():
        if source["role"] != "texture":
            continue
        path = folder / source["input"]
        if hashlib.sha256(path.read_bytes()).hexdigest() != source["sha256"]:
            raise ValueError(f"not the calibrated photo: {path}")
        img = cv.imread(str(path))
        assert list(img.shape[1::-1]) == [source["width"], source["height"]]
        for name, patch in patches:
            if key != patch["source"]:
                continue
            x, y = patch["at"]
            w, h = patch["extent"]
            src = np.float32(patch["corners"])
            if np.any(src < 0) or np.any(src >= np.float32(img.shape[1::-1])):
                raise ValueError(name)
            transform = cv.getPerspectiveTransform(
                src, np.float32([[0, 0], [w - 1, 0], [w - 1, h - 1], [0, h - 1]])
            )
            plane = cv.warpPerspective(img, transform, (w, h), flags=cv.INTER_CUBIC)
            p = PADDING
            ys, xs = slice(y - p, y + h + p), slice(x - p, x + w + p)
            if occupied[ys, xs].any():
                raise ValueError(f"overlapping UV: {name}")
            occupied[ys, xs] = True
            sheet[ys, xs] = cv.copyMakeBorder(plane, p, p, p, p, cv.BORDER_REPLICATE)
    # A *shallow relief proxy*, never taken for triangulated depth. Local
    # contrast distinguishes raised ornaments from smooth surrounding plaster.
    for name, patch in patches:
        if "grid" not in patch:
            continue
        x, y = patch["at"]
        w, h = patch["extent"]
        cols, rows = patch["grid"]
        field = cv.cvtColor(sheet[y : y + h, x : x + w], cv.COLOR_BGR2GRAY).astype("f")
        local = cv.GaussianBlur(field, (0, 0), w / 14.0)
        edge = cv.GaussianBlur(abs(field - local), (0, 0), w / 40.0)
        d = cv.resize(edge, (cols + 1, rows + 1), interpolation=cv.INTER_AREA)
        d = np.clip(d / max(1, np.percentile(d, 95)), 0, 1)
        d[:, [0, -1]] = 0
        d[[0, -1], :] = 0
        depth += (d * 255 + 0.5).astype("u1").tobytes()
    (OUT / "relief.bin").write_bytes(depth)
    if not cv.imwrite(str(OUT / "material.webp"), sheet, [cv.IMWRITE_WEBP_QUALITY, 96]):
        raise OSError("WebP support is required")
    print(f"{len(patches)} patches; {width} x {height}, {len(depth)} relief samples")


def bake():
    """Ray-cast diffuse sky visibility for the original three reference LODs."""
    import time

    from embreex import rtcore_scene
    from embreex.mesh_construction import TriangleMesh

    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "mesh.bin"
        subprocess.run(["node", "--input-type=module", "-e", DUMP, str(path)], cwd=ROOT, check=True)
        src = path.read_bytes()
    data = []
    off = 0
    while off < len(src):
        n, k = struct.unpack_from("<II", src, off)
        off += 8
        pp, nn = np.frombuffer(src, "<f4", n * 6, offset=off).reshape(2, n, 3)
        off += n * 24
        ii = np.frombuffer(src, "<i4", k, offset=off).reshape(-1, 3)
        off += 4 * k
        data.append((pp, nn, ii))
    print("meshes", len(data))

    def unit(a):
        return a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-8)

    def cast(subsets):
        scene = rtcore_scene.EmbreeScene()
        mesh = []  # Keep the buffers alive across Embree intersection calls.
        for i in subsets:
            if i in (26, 31, 33, 38):
                continue  # Leaf cards & fence masks may occlude vast spans in the proxy LODs.
            p, n, a = data[i]
            mesh.append(TriangleMesh(scene, np.ascontiguousarray(p), np.ascontiguousarray(a)))
        # Imperceptible offset above each actual face, and a slight pull away from
        # polygon ends so a large wall that terminates inside a cornice doesn't
        # sample darkness along its entire length.
        for i in subsets:
            t = time.time()
            p, n, a = data[i]
            if i in (26, 31, 33, 38):
                yield np.full(len(p), 255, np.uint8)
                continue
            cg = p[a].mean(axis=1)
            ctr = np.zeros_like(p)
            for j in range(3):
                np.add.at(ctr, a[:, j], cg)
            ctr /= np.maximum(1, np.bincount(a.flat, minlength=len(p)))[:, None]
            d = ctr - p
            scale = np.linalg.norm(d, axis=1, keepdims=True)
            d *= np.minimum(0.75, (0.95 + scale * 0.12) / (scale + 0.001))
            off = np.minimum(0.045, 0.005 + scale * 0.006)
            origin = p + d * 0.335 + n * off
            # Cosine-weighted Fibonacci hemisphere oriented along face normal.
            u = unit(
                np.cross(
                    n,
                    np.where(
                        (abs(n[:, 1]) < 0.9)[:, None],
                        np.array([[0, 1, 0]], "f"),
                        np.array([[1, 0, 0]], "f"),
                    ),
                )
            )
            v = np.cross(n, u)
            cnt = 72 if i < 28 else 36
            occ = np.zeros(len(p), "f")
            for j in range(cnt):
                rr = np.sqrt((j + 0.5) / cnt)
                dr = (
                    (rr * np.cos(j * 2.39996323)) * u
                    + (rr * np.sin(j * 2.39996323)) * v
                    + np.sqrt(1 - rr**2) * n
                ).astype("f")
                seg = scene.run(origin, dr, query="DISTANCE")
                occ += 1 / (1 + seg / 0.93)
            ao = np.clip(1.0 - occ / cnt, 0, 1)
            print(i, len(ao), round(ao.mean(), 3), round(time.time() - t, 2), flush=True)
            yield (ao * 255 + 0.5).astype("u1")

    out = bytearray(b"ORAO")
    out += struct.pack("<I", len(data))
    for sub in (range(28), range(28, 35), range(35, 40)):
        for ao in cast(sub):
            out += struct.pack("<I", len(ao))
            out += ao.tobytes()
    (OUT / "sky.bin").write_bytes(out)


DUMP = """
import {buildCathedral} from './src/cathedral.js';
import {createLand} from './src/land.js';
import {readFileSync, writeFileSync} from 'node:fs';
const get=(s)=>JSON.parse(readFileSync('./data/'+s+'.json','utf8')),map=get('map'),land=createLand(map,get('dem'));
const g=buildCathedral({},land.ground);
const output=[];
for (const m of g.children){
  const {position, normal} = m.geometry.attributes, indices = m.geometry.index;
  output.push(
    Buffer.from(new Uint32Array([position.count, indices.count]).buffer),
    Buffer.from(position.array.buffer), Buffer.from(normal.array.buffer),
    Buffer.from(new Uint32Array(indices.array).buffer)
  );

}
writeFileSync(process.argv[1], Buffer.concat(output));
"""


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("folder", type=Path)
    cli.add_argument("--bake", action="store_true")
    args = cli.parse_args()
    atlas(args.folder)
    if args.bake:
        bake()
