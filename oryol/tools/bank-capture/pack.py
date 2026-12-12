"""Pack the fitted rig and conservative displacements, no recovered pixels are synthesised."""

from solve_geom import imgs, axis, center, local, photo, r
import cv2, numpy as np
from pathlib import Path
import base64, json, subprocess

root = Path("output")
out = root / "public/bank-capture"
out.mkdir(parents=True, exist_ok=True)
data = root / "src/capture"
data.mkdir(parents=True, exist_ok=True)
cameras = {}
roi = {
    "bc10": (0, 0, 757, 423),
    "bc21": (310, 275, 1738, 820),
    "bc14": (0, 0, 1200, 800),
    "bc20": (110, 680, 3200, 1570),
    "bc19": (0, 1140, 1030, 1040),
    "rr-look": (1780, 530, 3020, 1580),
    "bc11": (220, 702, 1990, 1170),
}
for name in imgs:
    P, c = photo(name)
    R = P[:, :3] @ axis.T
    t = local(center(name))
    cameras[name] = dict(
        R=R.round(10).flatten().tolist(),
        t=t.round(7).tolist(),
        lens=c.params.round(9).tolist(),
        size=[c.width, c.height],
    )
    if name in roi:
        x, y, w, h = roi[name]
        cameras[name]["crop"] = roi[name]
        subprocess.run(
            [
                "convert",
                "sfm/images/" + name + ".jpg",
                "-crop",
                f"{w}x{h}+{x}+{y}",
                "+repage",
                "-strip",
                "-quality",
                "94",
                str(out / (name + ".webp")),
            ],
            check=True,
        )
dct = {}
for name, cols, rows in [("front", 151, 80), ("side", 100, 55), ("rear", 85, 63)]:
    d = np.load(name + ".npz")
    mask = d["mask"]
    raw = d["depth"]
    # Large shifts can be fence, tree or difficult matching. Retain stereo
    # residuals only where neighbouring cells corroborate a shallow relief.
    weight = mask.astype("f")
    scale = 0.18 if name != "rear" else 0.115
    z = raw.clip(-0.33, 0.33) * (scale / 0.33)

    def pool(a):
        return cv2.resize(a, (cols, rows), interpolation=cv2.INTER_AREA)

    cover = pool(weight)
    valid = cover > 0.46
    field = pool(z * weight) / np.maximum(0.05, cover)
    # Blend into fitted plane at gaps and constrain edge seams.
    field = cv2.GaussianBlur((field * valid * cover).astype("f"), (3, 3), 0.79)
    field[[0, -1], :] = 0
    field[:, [0, -1]] = 0
    disp = np.round(field * 700).astype(np.int8)
    dct[name] = dict(
        cols=cols,
        rows=rows,
        samples=mask.size,
        valid=int(mask.sum()),
        active=int(valid.sum()),
        displacement=base64.b64encode(disp.tobytes()).decode(),
    )
    print(name, dct[name]["valid"], int(valid.sum()), disp.min(), disp.max())
points = []
for k in sorted(r.points3D):
    p = r.points3D[k]
    q = local(p.xyz)
    points.append(
        [*q.round(3).tolist(), *p.color.tolist(), p.track.length(), round(p.error, 4)]
    )
(out / "sparse.json").write_text(json.dumps(points, separators=(",", ":")) + "\n")
(data / "bank-rig.json").write_text(
    json.dumps(dict(cameras=cameras, depth=dct), ensure_ascii=False, indent=2) + "\n"
)

subprocess.run(
    [
        "convert",
        "guest.jpg",
        "-crop",
        "1700x850+0+0",
        "+repage",
        "-strip",
        "-quality",
        "92",
        str(out / "guest.webp"),
    ],
    check=True,
)

# High-pass brightness of the two actual grass samples. An artistic bump proxy,
# NOT a depth observation. The georeferenced ground/collision mesh remains flat.
turf = {}
for key in ["rr-look", "bc21"]:
    img = cv2.imread(str(out / (key + ".webp")), cv2.IMREAD_GRAYSCALE)
    x, y, w, h = (150, 700, 2210, 580) if key == "rr-look" else (370, 580, 1370, 200)
    a = cv2.resize(
        img[y : y + h, x : x + w], (384, 96), interpolation=cv2.INTER_AREA
    ).astype("f")
    signal = np.clip(np.round(a - cv2.GaussianBlur(a, (0, 0), 3)), -42, 42).astype(
        np.int8
    )
    turf[key] = dict(
        bounds=[x, y, w, h],
        grid=[384, 96],
        values=base64.b64encode(signal.tobytes()).decode(),
    )
(data / "turf.json").write_text(json.dumps(turf, separators=(",", ":")) + "\n")
