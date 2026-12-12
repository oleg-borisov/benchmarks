"""Reproduce the Guards Corps exterior fit. Offline only: Python + NumPy + SciPy.

Pixel picks on the 3700 x 2451 original by Alexei Fedorov, cropped at (255,744),
size 3300 x 1270, displayed at 1800 x 693. See GUARDS.md. No network or image IO.
"""
import json
import math
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

# OSM corner: (image x, pavement y, parapet y, belt y, granite top y).
# The deep re-entrant corner is partly hidden by a rainwater pipe.
CORNERS = {12: (89, 636, 248, 463, 618), 11: (969, 650, 34, 376, 621),
           10: (1078, 649, 90, 403, 622), 9: (1363, 651, 34, 382, 622)}
LOWER = [252, 304, 362, 425, 495, 570, 648]
SHAFTS = [139, 185, 233, 285, 343, 401, 467, 536, 612, 697, 787, 889]
UPPER = [165, 218, 269, 326, 384, 445, 513, 588, 669, 754, 843]


def local_frame():
    data = json.loads((Path(__file__).parents[1] / 'data/buildings.json').read_text())
    plan = np.array(next(b for b in data if b['id'] == 'w41289421')['rings'][0])
    unit = plan[11] - plan[12]
    dx, dz = unit / np.linalg.norm(unit)
    return (plan - plan[12]) @ np.array([[dx, -dz], [dz, dx]])


def project(camera, x, d, y=0):
    a, b, theta, f, u, v, h = camera[:7]
    s, c = math.sin(theta), math.cos(theta)
    scale = f / ((x-a)*s - (d-b)*c)
    return u + scale*((x-a)*c + (d-b)*s), v - scale*(y-h)


def fit():
    plan = local_frame()
    centre = plan[11, 0]/2

    def residuals(p):
        errors = []
        for i, (u, v, roof, belt, base) in CORNERS.items():
            x, d = plan[i]
            xx, yy = project(p, x, d)
            errors += [xx-u, yy-v, project(p, x, d, p[7])[1]-roof,
                       project(p, x, d, p[8])[1]-belt, project(p, x, d, p[9])[1]-base]
        # Floor centres from the second (normal) photograph, rounded to 5.15 m.
        errors += [project(p, centre+(i-3)*5.15, 0)[0]-x for i, x in enumerate(LOWER)]
        # 25 mm equivalent EXIF, horizontal crop offset and standing eye height
        # are soft priors, not known camera internals.
        return errors + [(p[4]-872)/8, (p[3]-1401)/21, (p[6]-1.6)*7]

    solution = least_squares(residuals, [92, 45, -.8, 1401, 872, 605, 1.6, 26, 11.55, 1.23],
                             loss='soft_l1')
    if not solution.success:
        raise RuntimeError(solution.message)
    pose = solution.x
    print('Camera a, b, bearing, f, u, v, eye:', pose[:7].round(4))
    print('Parapet / belt / granite (m):', pose[7:].round(3))
    print('Corner and lower-axis residuals (px):', solution.fun[:-3].round(1))
    for title, xs in [('ground windows', LOWER), ('shafts', SHAFTS), ('upper windows', UPPER)]:
        def fit_row(p):
            x = centre + (np.arange(len(xs)) - (len(xs)-1)*.5)*p[0]
            return project(pose, x, p[1])[0] - xs
        result = least_squares(fit_row, [5.1, 0])
        if not result.success:
            raise RuntimeError(result.message)
        print(title, 'pitch and depth (m)', result.x.round(4),
              'residuals (px)', result.fun.round(1))


def roofline():
    """Approximate roof silhouette from the 2026 pair; see GUARDS.md.

    Marks on the two 4928 × 3264 originals, uniformly reduced to 1200 px
    width. Coordinates are centres of the top edges, not image rectangles.
    The two endpoints of the parapet in each view register scale and tilt.
    """
    def rectify(points, a, b):
        u, v = np.array(points).T
        r = (u-a[0])/(b[0]-a[0])
        return r*65.28, (a[1]+r*(b[1]-a[1])-v)*65.28/(b[0]-a[0])

    near = rectify([(328.6, 256), (356.9, 250.5), (402.2, 260.4), (497.9, 262.6),
                    (530.6, 252.1), (592.6, 253.8), (637.9, 257.1), (682.2, 254.9),
                    (723.7, 255.4), (766.8, 253.8), (862.6, 252.7), (840.4, 201.2)],
                   (174, 266), (1041, 268))
    far = rectify([(343.6, 217.3), (348, 230.5), (407.8, 217.3), (495.7, 217.3),
                   (516.8, 211.7), (573.2, 211.7), (615.2, 213.4), (654, 210.6),
                   (691, 210.6), (732.5, 208.4), (820.5, 205.6), (797.8, 158.1)],
                  (201, 247), (930, 236))

    def reconstruct(p):
        # Nearly front-on photographs. Effective, not surveyed camera stations.
        # Equate the two apparent heights corrected for a common setback d.
        a, b, d1, d2 = p
        u1, y1 = near
        u2, y2 = far
        k1, k2 = (25.55+y1-1.6)/d1, (25.55+y2-1.6)/d2
        d = (y2-y1)/(k1-k2)
        return u1+d*(u1-a)/d1, u2+d*(u2-b)/d2, d, 25.55+y1+d*k1

    # Weak regularisation from 27 / 60 mm EXIF equivalents and facade widths.
    guess = np.array([32, 62, 67, 175])

    def residuals(p):
        x1, x2, _, _ = reconstruct(p)
        return np.r_[(x1-x2)/.25, (p-guess)/[3, 22, 8, 16]]

    solution = least_squares(residuals, guess, loss='soft_l1')
    if not solution.success:
        raise RuntimeError(solution.message)
    x1, x2, d, h = reconstruct(solution.x)
    print('11 caps + roof silhouette: station, setback, top, discrepancy (m)')
    print(np.column_stack(((x1+x2)/2, d, h, np.abs(x1-x2))).round(2))


if __name__ == '__main__':
    fit()
    roofline()
