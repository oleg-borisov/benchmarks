"""Reproduce the two-plane check in VIDEO-SOURCES.md. No network access.

The optional JPEG is a scaled, cropped, annotated adaptation of Pierre André
Leclercq's 2018 film (CC BY-SA 4.0); keep its footer and accompanying notice.
Numerical analysis needs numpy only; --video additionally needs OpenCV.
"""
import argparse
import hashlib
from pathlib import Path

import numpy as np


SOURCE = "https://commons.wikimedia.org/wiki/File:Saint_Petersburg_Winter_Palace_Embankment_facade_en_2018.ogv"
SHA256 = "a52ff7e52943f88356091fb7f075c5426963f81b412b0db42c3c40913b7e12ae"
# Horizontal crop origin; x and y of the crowns, x and y of their sills;
# independent check points: intrados apex, lintel ends, road bridge cartouche.
# Screen space, x right/y down, measured manually in a 1920x1080 decode.
CONTROLS = {
    6: (1030, [336, 414, 493, 576, 661, 751], [253, 246, 239, 233, 225, 219],
        [337, 416, 494, 578, 664, 754], [342, 338, 332, 326, 320, 316],
        [[496, 391], [711, 404], [811, 400], [406, 472]]),
    13: (650, [264, 331, 397, 464, 533, 602], [271, 269, 267, 265, 263, 262],
         [264, 331, 397, 465, 533, 602], [348, 347, 345, 344, 343, 342],
         [[398, 398], [566, 414], [643, 413], [349, 471]]),
    19: (80, [323, 391, 458, 524, 590, 654], [405, 406, 407, 408, 409, 410],
         [322, 391, 458, 523, 590, 653], [481, 482, 483, 483, 484, 485],
         [[456, 534], [622, 552], [692, 552], [441, 608]]),
}


def points(t):
    x, u, v, s, h, check = CONTROLS[t]
    return np.array([*zip(u, v), *zip(s, h), *check], dtype=float) + [x, 0]


def fit(p, q):
    """Fit the eight free coefficients of a planar projective transform."""
    c, d = p.mean(0), q.mean(0)
    x, y = (p - c).T
    u, v = (q - d).T
    one = np.ones_like(x)
    zero = np.zeros_like(x)
    m = np.vstack([np.column_stack([x, y, one, zero, zero, zero, -x*u, -y*u]),
                   np.column_stack([zero, zero, zero, x, y, one, -x*v, -y*v])])
    a, _, rank, _ = np.linalg.lstsq(m, np.concatenate([u, v]), rcond=None)
    if rank != 8:
        raise ValueError("Degenerate controls")
    h = np.append(a, 1).reshape(3, 3)

    def transfer(pixels):
        v = np.column_stack([pixels - c, np.ones(len(pixels))]) @ h.T
        return d + v[:, :2] / v[:, 2:]

    return transfer


def analyse():
    target = points(13)
    # Units: one window pitch horizontally, opening height vertically.
    grid = np.array([(i, j) for j in [1, 0] for i in range(-2, 4)], dtype=float)
    results = {}
    for t in CONTROLS:
        p = points(t)
        rect = fit(p[:12], grid)(p[12:15])
        print(f"{t:02d}s  rectified crown + lintel ends:", rect.round(3).tolist())
        if t == 13:
            continue
        diff = fit(p[:12], target[:12])(p) - target
        rms = np.sqrt(np.mean(np.sum(diff[:12]**2, axis=1)))
        check = np.linalg.norm(diff[12:15], axis=1)
        results[t] = diff[-1]
        print(f"     RMS {rms:.2f} px; held-out distances {check.round(2).tolist()} px; "
              f"bridge residual {diff[-1].round(2).tolist()} px")
        if rms >= 2 or check.max() >= 5:
            raise ValueError("Bad facade registration")
    if not results[6][0] < -20 < 20 < results[19][0]:
        raise ValueError("Lost expected two-sided parallax")
    return results


def proof(movie, out, results):
    import cv2 as cv

    if hashlib.sha256(movie.read_bytes()).hexdigest() != SHA256:
        raise ValueError("Use the pinned Commons VP9 transcode in VIDEO-SOURCES.md")
    cap = cv.VideoCapture(str(movie))
    if not cap.isOpened() or abs(cap.get(cv.CAP_PROP_FPS) - 25) > .001:
        raise ValueError("Expected 25 fps")
    frames = []
    for i in range(19 * 25 + 1):
        ok, image = cap.read()
        if not ok or image.shape[:2] != (1080, 1920):
            raise ValueError(f"Invalid frame {i}")
        if i not in (150, 325, 475):
            continue
        t = i // 25
        p = points(t)
        x, y = (p[12] - [426, 290]).astype(int)
        # Keep all 16 marks in the crop, including the western door jamb.
        x = min(x, 1920-884)
        panel = image[y:y+476, x:x+884].copy()
        for j, point in enumerate(p.astype(int)):
            xy = tuple((point - [x, y]).tolist())
            color = (15, 209, 250) if j < 12 else (90, 233, 94) if j < 15 else (255, 118, 255)
            cv.circle(panel, xy, 7, (18, 19, 21), 4, cv.LINE_AA)
            cv.circle(panel, xy, 7, color, 2, cv.LINE_AA)
        title = f"{t:02d} s   /   " + ("reference" if t == 13 else f"bridge dx {results[t][0]:+.1f} px")
        header = np.full((62, 884, 3), 28, np.uint8)
        cv.putText(header, title, (24, 42), cv.FONT_HERSHEY_SIMPLEX, .91, (245, 245, 245), 2, cv.LINE_AA)
        frames.append(np.vstack([header, panel]))
    cap.release()
    result = np.hstack(frames)
    footer = np.full((152, result.shape[1], 3), 28, np.uint8)
    for i, line in enumerate([
        "Gold: 12 window controls.  Green: 3 held-out points.  Violet: separate road bridge.  dx after registration to 13 s.",
        "Pierre Andre Leclercq, 2018. Cropped and annotated stills / CC BY-SA 4.0 / https://creativecommons.org/licenses/by-sa/4.0/",
        SOURCE,
    ]):
        cv.putText(footer, line, (25, 37+45*i), cv.FONT_HERSHEY_SIMPLEX, .91, (233, 235, 238), 2, cv.LINE_AA)
    if not cv.imwrite(str(out), np.vstack([result, footer]), [cv.IMWRITE_JPEG_QUALITY, 94]):
        raise OSError(out)
    print(out)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--video", type=Path)
    cli.add_argument("--output", type=Path, default=Path("winter-canal-proof.jpg"))
    args = cli.parse_args()
    shifts = analyse()
    if args.video:
        proof(args.video, args.output, shifts)
