"""Verify the licensed Bronze Horseman mesh. No network without --download."""

import argparse
import hashlib
import json
from pathlib import Path
import struct
from urllib.request import Request, urlopen

UID = "c6c1a656aa3d416ca4c8f75fb3034703"
MODEL = f"https://sketchfab.com/3d-models/the-bronze-horseman-{UID}"
URL = f"https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-043/{UID}.glb"
SHA = "d1e7bb53825888ee89f59f816656b1ee326a8bae502a7e7ed661ce6d9d37f7e6"
SIZE = 27_340_296
ATTRIBUTION = {
    "author": "kubarta (https://sketchfab.com/kubarta)",
    "source": MODEL,
    "license": "CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)",
    "title": "The Bronze Horseman",
}


def source(path, download=False):
    """Only accept the reviewed file, including its embedded author and licence."""
    if path.exists():
        data = path.read_bytes()
    elif download:
        req = Request(URL, headers={
            "User-Agent": "PetersburgWalk3D/0.1 (https://github.com/oleg-borisov/benchmarks)"
        })
        with urlopen(req, timeout=180) as stream:
            data = stream.read(SIZE + 1)
    else:
        raise FileNotFoundError(f"{path}: pass --download to retrieve the source GLB")

    if len(data) != SIZE or hashlib.sha256(data).hexdigest() != SHA:
        raise ValueError(f"{path}: expected the reviewed GLB with SHA-256 {SHA}")
    magic, version, size, length, chunk = struct.unpack_from("<4s3I4s", data)
    if (magic, version, size, chunk) != (b"glTF", 2, SIZE, b"JSON"):
        raise ValueError("Unexpected GLB header")
    doc = json.loads(data[20 : 20 + length])
    if doc["asset"]["extras"] != ATTRIBUTION:
        raise ValueError("Unexpected attribution or licence")
    if len(doc["meshes"]) != 10 or doc.get("images") or doc.get("textures"):
        raise ValueError("Expected ten texture-free parts")
    triangles = 0
    for mesh in doc["meshes"]:
        for p in mesh["primitives"]:
            ix = doc["accessors"][p["indices"]]
            if p["mode"] != 4 or ix["count"] % 3 or ix["componentType"] != 5125:
                raise ValueError("Unexpected triangle encoding")
            triangles += ix["count"] // 3
    if triangles != 998_568:
        raise ValueError(f"Unexpected face count: {triangles}")
    n, tag = struct.unpack_from("<I4s", data, 20 + length)
    if tag != b"BIN\0" or n != len(data) - 28 - length:
        raise ValueError("Unexpected binary chunk")
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("xb") as file:
            file.write(data)
    return doc, memoryview(data)[28 + length :]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("glb", type=Path, help="Local copy outside the repository")
    cli.add_argument("--download", action="store_true", help="Fetch the missing 27.3 MB GLB")
    args = cli.parse_args()
    source(args.glb, args.download)
    print(f"{SHA}  {args.glb}")
    print("10 meshes, 998568 triangles, no textures")
    print(json.dumps(ATTRIBUTION, ensure_ascii=False))
