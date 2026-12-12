"""Fit oblique stereo pairs to the four Alexander Column reliefs. Offline by default."""

import argparse
import base64
import contextlib
import hashlib
import json
import tempfile
import time
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial import cKDTree

BASE = Path(__file__).resolve().parent
cv.setNumThreads(3)
cv.setRNGSeed(317)
W, H = 864, 504
# Coordinates measured in a display scaled to 800 px width, corners of inner frame
# clockwise from upper left; approximate camera offsets x right, y down, z forward (m)
# X/Z from inferred tilt, Y from typical shooting height, Z from plate and EXIF.
faces = {
    "N": [
        ("N14", [126, 218, 676, 216, 708, 512, 94, 514], [0, 4.7, 9.0]),
        ("N2", [214, 227, 665, 226, 688, 475, 199, 476], [0.5, 4.7, 12.5]),
        ("N1", [313, 229, 664, 240, 672, 439, 315, 438], [-5.65, 4.7, 24]),
        ("N9", [148, 240, 534, 215, 530, 457, 140, 467], [10.8, 4.7, 29]),
        ("N10", [89, 274, 496, 230, 496, 512, 82, 534], [13, 4.7, 23]),
    ],
    "E": [
        ("E0", [116, 217, 671, 216, 710, 517, 87, 518], [0, 4.7, 8.5]),
        ("E2", [133, 242, 657, 242, 659, 513, 131, 514], [0, 4.7, 15.7]),
        ("E1", [130, 256, 464, 190, 464, 378, 135, 413], [5.3, 4.7, 10.4]),
        ("N8", [50, 178, 457, 154, 459, 426, 51, 441], [42, 4.7, 70]),
    ],
    "S": [
        ("S0", [117, 233, 677, 234, 708, 530, 90, 531], [0, 4.7, 8.5]),
        ("S3", [155, 219, 656, 219, 656, 494, 154, 495], [0, 4.7, 19]),
        ("S10", [154, 274, 447, 234, 442, 444, 144, 460], [14, 4.7, 25]),
        ("S2", [281, 236, 624, 241, 623, 430, 284, 428], [-5, 4.7, 26]),
    ],
    "W": [
        ("W0", [120, 239, 672, 237, 705, 534, 90, 536], [0, 4.7, 8.6]),
        ("W6", [175, 148, 683, 194, 714, 465, 147, 435], [-2.35, 4.7, 9]),
        ("W2", [42, 116, 781, 114, 782, 513, 45, 515], [0, 4.7, 15]),
        ("W10", [246, 228, 544, 229, 546, 393, 246, 393], [0, 4.7, 32]),
    ],
}


def rectify(item, cache):
    tag, pix, _ = item
    im = cv.imread(str(cache / (tag + ".jpg")), 0)
    if im is None:
        raise ValueError(f"{tag}: cannot decode the source photo")
    m = cv.getPerspectiveTransform(
        np.float32(pix).reshape(4, 2) * im.shape[1] / 800,
        np.float32([[0, 0], [W, 0], [W, H], [0, H]]),
    )
    return cv.warpPerspective(im, m, (W, H), flags=cv.INTER_CUBIC)


def feat(im):
    gray = cv.createCLAHE(clipLimit=3.0, tileGridSize=(16, 10)).apply(im)
    kp, desc = cv.SIFT_create(
        nfeatures=13000, contrastThreshold=0.015
    ).detectAndCompute(gray, None)
    return np.float64([k.pt for k in kp]), np.sqrt(
        desc / (np.sum(desc, axis=1, keepdims=True) + 1e-8)
    )


def match(a, b):
    xy1, da = a
    xy2, db = b
    pairs = cv.FlannBasedMatcher({"algorithm": 1, "trees": 6}, {"checks": 96}).knnMatch(
        da, db, k=2
    )
    y = np.array(
        [[m.queryIdx, m.trainIdx] for m, n in pairs if m.distance < 0.79 * n.distance]
    )
    if len(y) < 8:
        raise ValueError("Too few SIFT matches for stereo")
    p, q = xy1[y[:, 0]], xy2[y[:, 1]]
    mask = np.linalg.norm(q - p, axis=1) < 140
    p, q = p[mask], q[mask]
    if len(p) < 8:
        raise ValueError("Too few matches close to the estimated plane")
    _, mask = cv.findFundamentalMat(p, q, cv.USAC_MAGSAC, 1.3, 0.9999, 10000)
    if mask is None or np.count_nonzero(mask) < 8:
        raise ValueError("Insufficient consensus for a fundamental matrix")
    mask = mask.ravel() != 0
    return p[mask], q[mask]


def field(p, pose):
    dx, dy, k = pose[:3]
    x, y = ((p - [W / 2, H / 2]) / [W, H]).T
    A = np.column_stack([np.ones(len(p)), x, y, x * y, x * x, y * y])
    return A @ pose[3:].reshape(2, 6).T, np.column_stack(
        [dx + k * W * x, dy + k * H * y]
    )


def motion(p, q, c1, c2):
    # In the rectified frame, separately fit direction of parallax and smooth
    # offsets from lens distortion and manual corner placement. Solve depth
    # along the vector, minimising the residual perpendicular to that vector.
    c1, c2 = np.array(c1), np.array(c2)
    # observed displacement from different viewing centres for a given relief depth
    d = (c1[:2] / c1[2] - c2[:2] / c2[2]) * [W / 5.24, H / 3.1]
    u = 1 / c2[2] - 1 / c1[2]
    guess = np.array([*d, u] + [0] * 12)

    def energy(v):
        off, m = field(p, v)
        a = q - p - off
        ep = (a[:, 0] * m[:, 1] - a[:, 1] * m[:, 0]) / np.linalg.norm(m, axis=1)
        # Priors on camera distances and residual shifts in hand measured image corners.
        return np.r_[
            ep, (v - guess) / [4, 4, 0.004, 1.3, 2, 2, 3, 3, 2, 1.3, 2, 2, 3, 2, 3]
        ]

    v = least_squares(energy, guess, loss="soft_l1", f_scale=0.6, max_nfev=100).x
    off, m = field(p, v)
    d = np.sum((q - p - off) * m, axis=1) / np.sum(m**2, axis=1)
    e = np.linalg.norm(q - p - off - m * d[:, None], axis=1)
    ix = (d > -0.50) & (d < 0.65) & (e < 1.6)
    p, d, e = p[ix], d[ix], e[ix]
    if len(d) < 12:
        raise ValueError("Insufficient matches after the consistency check")
    print(
        np.round(guess[:3], 3),
        np.round(v[:3], 3),
        "n",
        len(d),
        "depth",
        np.round(np.percentile(d, [2, 10, 50, 90, 98]), 3),
        "err",
        np.round(np.percentile(e, [50, 90]), 2),
        "offset",
        np.round(v[[3, 9]], 2),
        flush=True,
    )
    return v, p, d, e


def analyze(f, cache):
    ref = faces[f][0]
    img = rectify(ref, cache)
    a = feat(img)
    for alt in faces[f][1:]:
        print(f, alt[0], end=" ")
        other = rectify(alt, cache)
        p, q = match(a, feat(other))
        v, p, d, e = motion(p, q, ref[2], alt[2])
        np.savez(f + "-" + alt[0] + ".npz", v=v, p=p, d=d, e=e, image=other, ref=img)


anchors = {"N": "N1", "E": "N8", "S": "S3", "W": "W6"}


def align(a, b):
    # d_alt = s*d_anchor + quadratic in pixel coordinates. Shared matches only.
    dist, ix = cKDTree(a["p"]).query(b["p"])
    choose = dist < 2
    if np.count_nonzero(choose) < 8:
        raise ValueError("Insufficient shared details to align the two views")
    da = a["d"][ix[choose]]
    db = b["d"][choose]
    x, y = ((b["p"][choose] - [W / 2, H / 2]) / [W, H]).T
    A = np.column_stack([da, np.ones(len(x)), x, y, x * y, x * x, y * y])
    guess = np.array([1.0, 0, 0, 0, 0, 0, 0])

    def res(v):
        return np.r_[
            db - A @ v, (v - guess) * [0.02, 0.08, 0.08, 0.08, 0.16, 0.16, 0.16]
        ]

    model = least_squares(res, guess, loss="soft_l1", f_scale=0.012).x
    if not np.all(np.isfinite(model)) or model[0] <= 0.05:
        raise ValueError("Failed to estimate a positive relative depth scale")
    print(
        len(da),
        model.round(3),
        "res",
        np.round(np.median(np.abs(db - A @ model)), 4),
        end=" ",
        flush=True,
    )
    return model


def frequency(im):
    gray = cv.GaussianBlur(im.astype(np.float32), (3, 3), 0.65)
    high = gray - cv.GaussianBlur(gray, (15, 15), 3.0)
    norm = cv.blur(high * high, (15, 15))
    return np.clip(high / np.sqrt(norm + 1), -2.5, 2.5)


def dense(f):
    def load(tag):
        with np.load(f + "-" + tag + ".npz") as data:
            return dict(data)

    anchor = load(anchors[f])
    img = anchor["ref"]
    X, Y = np.meshgrid(np.arange(W), np.arange(H))
    pos = np.stack([X, Y], axis=-1).reshape(-1, 2)
    x = (X.astype(np.float32) - W / 2) / W
    y = (Y.astype(np.float32) - H / 2) / H
    refim = frequency(img)

    def blur(a):
        return cv.boxFilter(a, -1, (11, 11))

    norm1 = blur(refim * refim)
    z = np.linspace(-0.225, 0.38, 93, dtype="float32")
    # Each candidate surface predicts a sample in every secondary view.
    # Accumulate agreement of local high-pass patterns across these views.
    volume = np.zeros((len(z), H, W), np.float32)
    pts = []
    ds = []
    for alt in faces[f][1:]:
        tag = alt[0]
        b = load(tag)
        print(f, tag, end=" ", flush=True)
        c = align(anchor, b)
        off, m = field(pos, b["v"])
        px, py = (pos + off).T.reshape(2, H, W).astype("float32")
        bias = (
            c[1] + c[2] * x + c[3] * y + c[4] * x * y + c[5] * x * x + c[6] * y * y
        ).astype("float32")
        fx, fy = m.T.reshape(2, H, W).astype("float32")
        source = frequency(b["image"])
        for i, t in enumerate(z):
            dz = bias + np.float32(c[0]) * t
            im = cv.remap(source, px + fx * dz, py + fy * dz, cv.INTER_LINEAR)
            rho = blur(im * refim) / np.sqrt((norm1 + 0.01) * (blur(im * im) + 0.01))
            volume[i] += np.clip(rho - 0.04, 0, 1) ** 1.35
        p = b["p"]
        ix, iy = np.clip((p + 0.5).astype("int"), [0, 0], [W - 1, H - 1]).T
        d = (b["d"] - bias[iy, ix]) / c[0]
        pts.append(p)
        ds.append(d)
        baseline = np.linalg.norm(m.mean(axis=0))
        print(int(np.round(baseline)), "pix per m", flush=True)
    p = np.vstack(pts)
    d = np.concatenate(ds)
    good = (d > -0.25) & (d < 0.35)
    dist, ix = cKDTree(p[good]).query(pos, k=7)
    dist = dist.reshape(H, W, -1)
    # In weak or occluded areas, prefer depths near seven nearby sparse matches.
    prior = np.median(d[good][ix].reshape(H, W, -1), axis=2).astype("float32")
    prior = cv.GaussianBlur(prior, (11, 11), 3.0)
    radius = 0.045 + np.minimum(dist[:, :, 0].astype("float32") * 0.0009, 0.055)
    raw = np.max(volume, axis=0)
    score = np.zeros_like(raw) - 1
    depth = prior.copy()
    best = np.zeros_like(raw)
    for i, t in enumerate(z):
        reg = 0.115 * np.minimum(5.0, np.abs((t - prior) / radius) ** 1.18)
        val = volume[i] - reg
        choose = val > score
        score[choose] = val[choose]
        depth[choose] = t
        best[choose] = volume[i][choose]
    weight = np.clip((best - 0.21) / 0.65, 0, 1)

    estimate = weight * depth + (1 - weight) * prior
    estimate = cv.medianBlur(estimate, 5)
    estimate = cv.bilateralFilter(estimate, 9, 0.047, 3.8)
    coverage = (raw / (len(faces[f]) - 1) > 0.32) & (np.abs(depth - prior) < 0.095)
    errors = np.concatenate([load(alt[0])["e"] for alt in faces[f][1:]])
    print(
        f,
        "pts",
        len(p),
        "median residual, px",
        round(float(np.median(errors)), 3),
        "coverage",
        np.mean(coverage).round(3),
        flush=True,
    )
    np.savez("final-" + f + ".npz", estimate=estimate, ref=img)


names = {"S": "south", "N": "north", "E": "east", "W": "west"}


def finish(f):
    with np.load("final-" + f + ".npz") as data:
        h = data["estimate"].astype("float32")
        img = data["ref"].astype("float32") / 255.0
    # Approximate fine modelling from the residual lighting, without replacing
    # the low-frequency stereo. Bound this term in the unscaled coordinates.
    gray = img - cv.GaussianBlur(img, (0, 0), 9)
    slope = np.gradient(cv.GaussianBlur(h, (0, 0), 4.0) * W / 5.24)
    strong = np.vstack([s.clip(-0.65, 0.65).ravel() for s in slope])
    light = np.linalg.lstsq(strong.T, gray.ravel(), rcond=None)[0]
    light /= max(0.001, np.linalg.norm(light))
    y, x = np.meshgrid(np.fft.fftfreq(H), np.fft.fftfreq(W), indexing="ij")
    k = 2 * np.pi * (x * light[1] + y * light[0])
    quad = 4 * np.pi * np.pi * (x**2 + y**2)
    residual = np.fft.ifft2(
        np.fft.fft2(gray) * (-1j * k) / (k * k + 0.28 * quad + 0.025)
    ).real
    h += np.clip(residual * 0.035, -0.0085, 0.0085).astype("float32")
    # Align the base of each unscaled stereo solution with the bronze field.
    # Restrict implausible high excursions close to bent or occluded margins.
    low, high = np.percentile(h, [1, 99])
    h = np.clip((h - low) / (high - low), 0, 1.08) * 0.33
    h = cv.resize(h, (193, 113), interpolation=cv.INTER_AREA)
    h = cv.GaussianBlur(h, (3, 3), 0.52)
    edge = np.minimum.outer(
        np.minimum(np.arange(113), np.arange(112, -1, -1)),
        np.minimum(np.arange(193), np.arange(192, -1, -1)),
    )
    h = h * (0.37 + 0.63 * np.clip(edge / 3.0, 0, 1))
    # Store rows bottom up, with 0 reserved for absent samples by castGeometry.
    code = 1 + np.clip(np.rint(h[::-1] * 254 / 0.36), 0, 254).astype(np.uint8)
    pix = np.float32(faces[f][0][1]).reshape(4, 2) / [800, 600]
    pix[:, 1] = 1 - pix[:, 1]
    matrix = cv.getPerspectiveTransform(
        np.float32([[0, 1], [1, 1], [1, 0], [0, 0]]), pix.astype("float32")
    )
    return {
        "w": 192,
        "h": 112,
        "depth": 0.36,
        "back": 0.105,
        "uv": [[0, 0], [1, 0], [1, 1], [0, 1]],
        "projection": matrix.round(8).ravel().tolist(),
        "bytes": base64.b64encode(code.tobytes()).decode("ascii"),
    }


def write(output):
    values = {names[f]: finish(f) for f in faces}
    intro = "// Generated with tools/column_stereo/reconstruct.py. Geometry data CC BY-SA 4.0.\n// Authors and original views: COLUMN-STEREO.md.\n"
    output.write_text(
        intro
        + "export const columnProfiles = "
        + json.dumps(values, separators=(",", ":"))
        + "\n"
    )


def originals(cache, fetch):
    manifest = json.loads((BASE / "sources.json").read_text(encoding="utf-8"))
    cache.mkdir(parents=True, exist_ok=True)
    for key, item in manifest.items():
        photo = cache / (key + ".jpg")
        if not photo.exists():
            if not fetch:
                raise FileNotFoundError(
                    f"{photo}: pass --download to retrieve the missing original from Wikimedia Commons"
                )
            req = Request(
                item["original"],
                headers={
                    "User-Agent": "PetersburgWalk3D/0.1 (https://github.com/oleg-borisov/benchmarks; non-interactive architectural imagery sample)"
                },
            )
            for attempt in range(4):
                time.sleep(2)
                try:
                    with urlopen(req, timeout=90) as stream:
                        data = stream.read()
                    break
                except HTTPError as exc:
                    if exc.code != 429 or attempt == 3:
                        raise
                    time.sleep(int(exc.headers.get("Retry-After", "35")))
            if hashlib.sha256(data).hexdigest() != item["sha256"]:
                raise ValueError(f"Original changed: {key}")
            photo.write_bytes(data)
        if hashlib.sha256(photo.read_bytes()).hexdigest() != item["sha256"]:
            raise ValueError(f"Wrong source in cache: {key}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--cache", type=Path, required=True, help="Dedicated folder for 17 source JPEGs"
    )
    parser.add_argument(
        "--download",
        action="store_true",
        help="Opt in to obtaining missing JPEGs from Commons",
    )
    parser.add_argument(
        "--output", type=Path, default=BASE.parents[1] / "src/column-stereo-data.js"
    )
    args = parser.parse_args()
    cache = args.cache.resolve()
    output = args.output.resolve()
    originals(cache, args.download)
    with tempfile.TemporaryDirectory() as work, contextlib.chdir(work):
        for f in faces:
            analyze(f, cache)
        for f in faces:
            dense(f)
        write(output)


if __name__ == "__main__":
    main()
