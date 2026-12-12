#!/usr/bin/env python3
"""Build the two bench payloads, offline. See PHONE.md for provenance.

The payphone is an original procedural asset, not a converted model.
The reader is intentionally narrow: static indexed triangles from the
hash-checked MrUnity upload; no loader or remote requests at runtime.
"""
import argparse
import base64
import hashlib
import io
import json
from pathlib import Path
import struct
import numpy as np
from PIL import Image

EXPECTED = "d45e55ce25fd957f7b389f6f89fcc6b985b1313a393a3b10fa32b11839f59eb5"
TARGET = Path(__file__).resolve().parents[1] / "objects"
HEADER = """/* Old Bench 3D SCAN [FREE] — MrUnity, CC BY 4.0
https://sketchfab.com/3d-models/old-bench-3d-scan-free-73fbd872c8594b48ab2f2a2503763767
https://creativecommons.org/licenses/by/4.0/
Source GLB via Objaverse (database ODC-By 1.0): https://huggingface.co/datasets/allenai/objaverse
Aligned, scaled, quantized; WebP normals; adjusted finish. See tools/PHONE.md. */
"""
COMPONENT = {5126: "<f4", 5125: "<u4", 5123: "<u2", 5121: "u1"}


def b64(data):
    return base64.b64encode(data).decode("ascii")


def build(source, target):
    data = source.read_bytes()
    if hashlib.sha256(data).hexdigest() != EXPECTED:
        raise ValueError("Unexpected GLB. Use the exact source described in PHONE.md")
    size = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:20+size])
    raw = data[28+size:]

    def buf(index):
        v = doc["bufferViews"][index]
        off = v.get("byteOffset", 0)
        return raw[off:off+v["byteLength"]]

    def array(index):
        a = doc["accessors"][index]
        dim = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]
        dtype = np.dtype(COMPONENT[a["componentType"]])
        view = a["bufferView"]
        stride = doc["bufferViews"][view].get("byteStride", dim*dtype.itemsize)
        return np.ndarray((a["count"], dim), dtype, buffer=buf(view),
                          offset=a.get("byteOffset", 0), strides=(stride, dtype.itemsize))

    # Flatten the single-child FBX hierarchy, preserving its Y-up orientation.
    transform = np.eye(4)
    node_id, = doc["scenes"][doc.get("scene", 0)]["nodes"]
    while True:
        node = doc["nodes"][node_id]
        transform = transform @ np.array(node.get("matrix", np.eye(4))).reshape(4, 4).T
        if "mesh" in node:
            break
        node_id, = node["children"]
    prim, = doc["meshes"][node["mesh"]]["primitives"]
    a = {k: array(v) for k, v in prim["attributes"].items()}
    # Major edge of the minimum-area footprint of this scan runs diagonally.
    # Rotate its slats onto X; the short backrest is now at -Z.
    angle = 1.1653309787558694
    s, c = np.sin(angle), np.cos(angle)
    rot = np.array([[c,0,s], [0,1,0], [-s,0,c]])
    turn = rot @ transform[:3, :3]
    pos = (a["POSITION"] @ turn.T + rot @ transform[:3, 3]) / 1000
    pos[:, [0,2]] -= (pos.max(axis=0)+pos.min(axis=0))[[0,2]] / 2
    pos[:, 1] -= pos[:, 1].min()
    normal = a["NORMAL"] @ turn.T
    tangent = a["TANGENT"].astype(np.float64)
    tangent[:, :3] = tangent[:, :3] @ turn.T
    uv = a["TEXCOORD_0"]
    indices = array(prim["indices"]).ravel()
    assert indices.max() < len(pos) < 65536
    assert np.abs(pos).max() < 1 and uv.min() >= 0 and uv.max() <= 1

    def signed(values):
        return np.rint(values * 32767).astype("<i2").tobytes()

    packed = b"".join([signed(pos), signed(normal), signed(tangent),
                       np.rint(uv*65535).astype("<u2").tobytes(), indices.astype("<u2").tobytes()])
    jpeg = buf(doc["images"][0]["bufferView"])   # untouched original 1024² photograph
    normal_map = Image.open(io.BytesIO(buf(doc["images"][1]["bufferView"])))
    webp = io.BytesIO()
    normal_map.save(webp, format="WEBP", quality=99, method=6)
    payload = dict(credits=doc["asset"]["extras"], vertices=len(pos), triangles=len(indices)//3,
                   geometry=b64(packed), normal="data:image/webp;base64,"+b64(webp.getvalue()))
    text = [
        "window.BENCH_SCAN={color:'data:image/jpeg;base64,"+b64(jpeg)+"'};\n",
        "Object.assign(window.BENCH_SCAN,"+json.dumps(payload, separators=(",",":"))+");\n"
    ]
    target.mkdir(exist_ok=True, parents=True)
    for i, body in enumerate(text):
        dest = target / f"bench-{i}.js"
        blob = (HEADER + body).encode("utf-8")
        assert len(blob) < 500_000
        dest.write_bytes(blob)
        print(dest.name, len(blob), hashlib.sha256(blob).hexdigest())
    print(payload["vertices"], "vertices;", payload["triangles"], "triangles; bounds (m):", np.ptp(pos, axis=0))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", type=Path)
    cli.add_argument("--target", type=Path, default=TARGET)
    args = cli.parse_args()
    build(args.source, args.target)
