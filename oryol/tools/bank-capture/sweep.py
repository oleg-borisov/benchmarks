"""Conservative front-facing plane sweep: only licensed Wikimedia photographs.
A match must be visible from two geometrically distinct baselines. This is a
patch depth estimate bounded by the fitted facade, not a city-wide depth scan.
"""

from solve_geom import axis, center, local, photo
import cv2, numpy as np

cv2.setNumThreads(2)
names = ["bc14", "bc11", "bc10", "bc19", "bc20", "bc21", "bc23", "rr-bank", "bc07"]
images = {
    name: cv2.imread("sfm/images/" + name + ".jpg", 0).astype(np.float32) / 255
    for name in names
}


def sample(name, P):
    q, c = photo(name)
    R = q[:, :3] @ axis.T
    t = local(center(name))
    f, x, y, k = c.params
    v = (P - t) @ R.T
    v = v[..., :2] / v[..., 2:]
    uv = (v * f * (1.0 + k * (v * v).sum(-1, keepdims=True)) + [x, y]).astype("f")
    return cv2.remap(
        images[name], uv, None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE
    )


def ncc(A, B):
    mean = lambda v: cv2.boxFilter(v, cv2.CV_32F, (9, 9), normalize=True)
    a, b = mean(A), mean(B)
    varA = (mean(A * A) - a * a).clip(0)
    varB = (mean(B * B) - b * b).clip(0)
    return (mean(A * B) - a * b) / np.sqrt((varA + 0.00013) * (varB + 0.00013))


def sweep(file, xc, yc, zc, u, v, normal, start, end, dx=0.064):
    cols = np.linspace(start[0], end[0], round((end[0] - start[0]) / dx) + 1)
    rows = np.linspace(start[1], end[1], round((end[1] - start[1]) / dx) + 1)
    X, Y = np.meshgrid(cols, rows)
    surface = [xc, yc, zc] + X[..., None] * np.array(u) + Y[..., None] * np.array(v)
    levels = np.arange(-15, 26) * 0.064
    scores = []
    for d in levels:
        P = surface + np.array(normal) * d
        ref = sample(names[0], P)
        matches = np.stack([ncc(ref, sample(k, P)) for k in names[1:]])
        # 19 / 20 are a zoom pair; 21 / 23 are nearly the same station. They
        # must not support one another as independent baselines.
        groups = np.stack(
            [
                matches[0],
                matches[1],
                matches[2:4].max(0),
                matches[4:6].max(0),
                matches[6],
                matches[7],
            ]
        )
        weights = np.array([1.0, 0.92, 0.93, 0.84, 0.83, 0.94])
        avg = np.sort((groups * weights[:, None, None]).astype("f"), axis=0)[-3:].mean(
            0
        )
        scores.append(avg)
    S = np.stack(scores)
    raw = S.max(0)
    arg = S.argmax(0)
    alt = np.where(abs(np.arange(len(levels))[:, None, None] - arg) >= 6, S, -1.0).max(
        0
    )
    agree = (raw > 0.57) & (raw - alt > 0.048) & (arg > 0) & (arg < len(levels) - 1)
    D = levels[arg]
    # Remove isolated depth spikes; weighted local parallax only.
    blur = lambda x: cv2.GaussianBlur(x.astype("f"), (7, 7), 1.2)
    mass = blur(agree)
    smooth = blur(agree * D) / mass.clip(0.001)
    agree &= (abs(smooth - D) < 0.16) & (mass > 0.4)
    valid = agree.sum()
    print(
        file,
        surface.shape,
        "valid",
        valid,
        "of",
        D.size,
        "fraction",
        round(valid / D.size, 4),
        "height",
        np.round(np.quantile(D[agree], [0.1, 0.25, 0.5, 0.75, 0.9]), 3),
    )
    np.savez_compressed(
        file,
        cols=cols,
        rows=rows,
        depth=D.astype("f"),
        mask=agree,
        conf=raw.astype("f"),
    )


sweep("front", 0, 0, 0, [1, 0, 0], [0, 1, 0], [0, 0, 1], [10.23, 0.32], [34.25, 12.95])
sweep(
    "side",
    34.49,
    0,
    0,
    [0, 0, 1],
    [0, 1, 0],
    [1, 0, 0],
    [-21.0, 0.85],
    [-0.35, 12.1],
    0.104,
)
sweep(
    "rear",
    0,
    0,
    -33.16,
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [33.5, 3.8],
    [48.04, 14.46],
    0.085,
)
