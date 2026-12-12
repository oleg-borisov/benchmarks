"""Reproduce the *estimates* behind the Palace Square perimeter inserts.

Only control measurements are stored, not a resampled orthophoto. Fit a ground
homography to the 5272-px Bulykin oblique (see PAVING.md). Use only points at
ground level. Requires numpy, shapely. Run after tools/build_paving.py.
"""
from pathlib import Path
import math
import gzip
import json
import numpy as np
from shapely import Point, Polygon
from shapely.affinity import rotate

ROOT = Path(__file__).resolve().parents[1]
# Marker coordinates on the 1800-pixel preview of the 3800-wide crop starting
# at (600,1220). First 14 are outside post feet, last 4 are fence post bases.
CONTROLS = {
    73: (232, 124), 72: (322, 122), 71: (534, 114), 64: (628, 110), 65: (774, 104),
    67: (1057, 92), 68: (1157, 89), 69: (1350, 81), 70: (1449, 75), 63: (1548, 77),
    62: (1624, 126), 61: (1735, 194), 53: (1788, 616), 48: (161, 752),
    601: (818, 275), 609: (986, 266), 630: (1014, 332), 652: (832, 342),
}
# Visible paired dark slots, picked on the original. Do not invent a periodic
# row through pedestrians, moving shadows, or the area hidden by sculpture.
SLOTS = [(3805, 1753), (3618, 1598), (2743, 1578), (2156, 1603), (1123, 1906),
         (1303, 2107), (1643, 2333), (2087, 2627), (3361, 2523), (3601, 2197), (3740, 1952)]


def project(h, point):
    x, y, d = h @ [*point, 1]
    return np.array([x / d, y / d])


def solve(points):
    matrix, target = [], []
    for (x, y), (a, b) in points:
        matrix.extend([[x, y, 1, 0, 0, 0, -a*x, -a*y], [0, 0, 0, x, y, 1, -b*x, -b*y]])
        target.extend([a, b])
    return np.append(np.linalg.lstsq(matrix, target, rcond=None)[0], 1).reshape(3, 3)


if __name__ == '__main__':
    square = json.loads(gzip.decompress((ROOT / 'public/data/square-paving.bin').read_bytes()))
    props = {int(p['id'][1:]): p for p in json.loads((ROOT / 'data/props.json').read_text())
             if p['type'] == 'street_lamp'}
    correspondences = []
    for key, xy in CONTROLS.items():
        p = props[(11126126000 if key < 100 else 5888448000) + key]
        ground = rotate(Point(p['x'], p['z']), square['azimuth'], origin=(0, 0))
        correspondences.append((ground.coords[0], np.array(xy) * (3800/1800) + [600, 1220]))
    inverse = np.linalg.inv(solve(correspondences))
    errors = [np.linalg.norm(project(inverse, uv) - local) for local, uv in correspondences]
    print('Control residuals (not independent validation), mean %.3f m, max %.3f m' %
          (np.mean(errors), max(errors)))
    # Fit the detected marks to the modelled 1.10 m strip. The raw point
    # estimate and the magnitude of the correction are reported separately.
    border = max((Polygon(p[0], p[1:]) for p in square['diabase'] if len(p) > 1),
                 key=lambda poly: poly.length)
    center = rotate(border, square['azimuth'], origin=(0, 0)).exterior
    center = Polygon(center).buffer(-.55).exterior
    print('Coordinates for src/squareDrainage.js: [U,V,yaw] in metres and radians')
    for pixel in SLOTS:
        raw = Point(project(inverse, pixel))
        t = center.project(raw)
        x, y = center.interpolate(t).coords[0]
        a, b = [center.interpolate(t + d).coords[0] for d in (-.18, .18)]
        angle = -math.atan2(b[1] - a[1], b[0] - a[0])
        print('[%.3f,%.3f,%.3f], // %.2f,%.2f -> snap %.2f m' %
              (x, y, angle, raw.x, raw.y, raw.distance(center)))
