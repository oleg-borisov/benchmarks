"""Rebuild one hand-fitted Serdobol granite figure; no photos needed at runtime.

The heights and transverse/sagittal profiles below are authoring points from
the views listed in NEW-HERMITAGE.md. They constrain a volumetric sculpt, not
a scan. +Z looks out of the bay, X across the shoulders. Feet are at Y=0.
"""
import base64
from pathlib import Path
import numpy as np
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
from manifold3d import Mesh, Manifold
from scipy.ndimage import binary_fill_holes

STEP = .0125
ORIGIN = np.array([-.91, -.12, -.77])
field = np.full((148, 440, 152), 1., 'f')


def grid(low, high):
    lo = np.maximum(0, np.floor((np.array(low) - ORIGIN) / STEP).astype(int))
    hi = np.minimum(field.shape, np.ceil((np.array(high) - ORIGIN) / STEP).astype(int) + 1)
    sl = tuple(slice(a, b) for a, b in zip(lo, hi))
    xyz = np.ogrid[sl]
    return field[sl], [v.astype('f') * STEP + c for v, c in zip(xyz, ORIGIN)]


def union(a, b, k=.025, cut=False):
    if cut:
        a[:] = -a
    t = np.maximum(k - np.abs(a - b), 0)
    a[:] = np.minimum(a, b) - t * t / (4 * k)
    if cut:
        a[:] = -a


def ell(p, r, k=.025, cut=False):
    a, xyz = grid(np.subtract(p, r) - .10, np.add(p, r) + .10)
    norm = sum(((axis - c) / width)**2 for axis, c, width in zip(xyz, p, r))
    union(a, (np.sqrt(norm) - 1) * min(r), k, cut)


def limb(a, b, r1, r2=None, k=.025, cut=False):
    r2 = r1 if r2 is None else r2
    pad = max(r1, r2) + .12
    region, xyz = grid(np.minimum(a, b) - pad, np.maximum(a, b) + pad)
    v = np.subtract(b, a)
    q = [axis - c for axis, c in zip(xyz, a)]
    u = np.clip(sum(c * t for c, t in zip(q, v)) / np.dot(v, v), 0, 1)
    radius = r1 + u * (r2 - r1)
    union(region, np.sqrt(sum((c - t * u)**2 for c, t in zip(q, v))) - radius, k, cut)


def loft(sections, k=.025):
    """Horizontal cuts: y, centre x, centre z, half width, half depth."""
    h, x, z, w, d = np.array(sections).T
    region, (X, Y, Z) = grid(((x-w).min()-.16, h[0]-.2, (z-d).min()-.16),
                             ((x+w).max()+.16, h[-1]+.2, (z+d).max()+.16))
    cx, cz, width, depth = (np.interp(Y, h, v).astype('f') for v in (x, z, w, d))
    sd = (np.sqrt(((X-cx)/width)**2 + ((Z-cz)/depth)**2) - 1) * np.minimum(width, depth)
    union(region, np.maximum(sd, np.maximum(h[0]-Y, Y-h[-1])), k)


# Left Atlas in the middle bay of 2H1A1491WI (resampled width 1400):
# profile at feet, calves, patella, hip, waist, chest, elbow, fingers,
# z = (u - 570) / 58.8. The 2H1A1446WI three-quarter view constrains
# the frontal silhouette: feet y=1085, knee y=808, hips y=580, elbow y=184.
for sign in [-1, 1]:
    def sx(v):
        return sign*v
    loft([(h, sx(x), z, w, d) for h, x, z, w, d in [
        (.055, .132, -.048, .11, .13), (.23, .137, -.036, .106, .129),
        (.35, .145, -.045, .106, .134), (.54, .162, -.063, .125, .158),
        (.81, .179, -.105, .159, .194), (1.01, .191, -.12, .179, .205),
        (1.21, .191, -.10, .184, .18), (1.38, .183, -.056, .148, .155),
        (1.51, .182, -.019, .155, .173), (1.68, .196, .003, .180, .205),
        (1.94, .214, .03, .209, .231), (2.19, .233, .045, .229, .26),
        (2.48, .232, .066, .235, .282), (2.67, .201, .086, .188, .235),
    ]], k=.017)
    ell((sx(.18), 1.48, .151), (.114, .118, .068), .035)
    ell((sx(.114), 1.661, .138), (.104, .168, .083), .038)
    ell((sx(.259), 1.021, -.228), (.121, .263, .119), .063)
    limb((sx(.166), .331, .059), (sx(.232), 1.311, .078), .029, .054, .033)
    ell((sx(.126), .107, -.022), (.121, .126, .172))
    limb((sx(.128), .17, .031), (sx(.182), .079, .241), .11, .089, .054)
    ell((sx(.183), .076, .267), (.142, .069, .138))
    for j in range(5):
        x, z = sx(.078+j*.051), .421-.006*j*j
        limb((x, .056, z-.094), (x, .049, z), .035, .043-.0037*j, .011)
    for j in range(3):
        limb((sx(.114+j*.039), .189, .125),
             (sx(.111+j*.052), .121, .307), .018, .012, .012)
    ell((sx(.184), .247, -.032), (.076, .077, .081), .052)

# The rib cage leans back against the support, with a forward, bowed head.
loft([
    (2.15, 0, .068, .341, .173), (2.36, 0, .088, .435, .264),
    (2.63, 0, .105, .434, .306), (2.76, 0, .125, .417, .299),
    (2.92, 0, .14, .391, .286), (3.15, 0, .149, .425, .297),
    (3.36, 0, .141, .481, .319), (3.57, 0, .131, .52, .331),
    (3.84, 0, .115, .538, .337), (4.009, 0, .119, .532, .304),
    (4.16, 0, .162, .315, .212), (4.31, 0, .211, .178, .172)
], k=.068)
for s in [-1, 1]:
    ell((s*.219, 3.795, .403), (.224, .202, .124), .046)
    ell((s*.215, 3.745, -.116), (.293, .383, .117), .087)
    ell((s*.146, 3.311, .412), (.119, .337, .099), .048)
    ell((s*.135, 2.92, .404), (.166, .251, .077), .06)
    for j in range(4):
        h = 3.085 + j*.123
        limb((s*(.364+.031*j), h+.12, .289), (s*(.271+.031*j), h+.027, .379),
             .058, .026, .016)
    limb((s*.365, 3.634, -.023), (s*.535, 4.138, .164), .177, .165, .114)
    ell((s*.524, 4.062, .196), (.152, .217, .196), .071)
    limb((s*.51, 4.044, .218), (s*.556, 4.621, .631), .166, .121, .073)
    ell((s*.543, 4.344, .418), (.163, .253, .183), .042)
    # Bent elbow returning toward the beam. The space inside it is open.
    limb((s*.558, 4.618, .642), (s*.576, 4.687, .358), .125, .152, .05)
    limb((s*.576, 4.687, .357), (s*.591, 4.812, -.038), .146, .089, .044)
    limb((s*.591, 4.812, -.038), (s*.591, 4.899, -.122), .088, .092)
    ell((s*.588, 4.919, -.116), (.135, .111, .123))
    for j in range(4):
        x = s*(.499+j*.057)
        z = -.252+.012*abs(j-1)
        limb((x, 4.918, -.128), (x, 5.013, z), .037, .033, .012)
        limb((x, 5.013, z), (x, 5.086-.014*abs(j-1), z-.057), .033, .029, .008)
    limb((s*.509, 4.897, -.098), (s*.417, 4.954, -.186), .048, .033, .019)
ell((0., 2.983, .492), (.044, .034, .041), .011, True)

# Face proportions use the near-frontal head study by Никонико962; his
# illustrated crown, curls, brows and mouth are carved into one volume.
ell((0, 4.576, .232), (.277, .356, .274), .042)
ell((0, 4.395, .316), (.221, .211, .206), .035)
ell((0, 4.254, .389), (.128, .082, .119), .032)
for s in [-1, 1]:
    ell((s*.184, 4.445, .402), (.074, .1, .099), .032)
    ell((s*.111, 4.576, .512), (.096, .073, .059), .016, True)
    ell((s*.11, 4.57, .468), (.079, .044, .037), .009)
    limb((s*.024, 4.614, .511), (s*.156, 4.652, .474), .047, .036, .02)
    limb((s*.011, 4.351, .548), (s*.083, 4.342, .523), .021, .016, .009)
    ell((s*.243, 4.462, .275), (.053, .099, .063))
    for j in range(5):
        a = j*.069
        x = s*(.23+.039*np.sin(2.4*j))
        limb((x, 4.751-a, .378), (x+s*.031, 4.66-a, .409), .068, .046, .01)
    for j in range(6):
        a = .19+j*.366
        limb((s*.223*np.sin(a), 4.778, .213+.238*np.cos(a)),
             (s*.329*np.sin(a), 4.956-.185*(1-np.cos(a)), .211+.266*np.cos(a)),
             .099, .087, .016)
    for j in range(3):
        p = j*.059
        limb((s*p, 4.805, .464), (s*(p+.038), 4.73-.045*np.sin(2*j), .512+.015*j), .055, .043, .008)
        limb((s*(p+.038), 4.73-.045*np.sin(2*j), .512+.015*j), (s*(p-.009), 4.722-.042*np.sin(2*j), .54-.006*j), .032, .027, .009)
limb((0, 4.624, .493), (0, 4.44, .581), .046, .052, .017)
ell((0, 4.43, .549), (.077, .042, .047), .015)
ell((0, 4.314, .531), (.073, .021, .026), .009)
ell((0, 4.333, .555), (.082, .012, .04), .006, True)

# Folded hide: a sloping hem, two superposed welts, a side fold, and
# irregular vertical fluting. None of these marks is a colour texture.
region, (X, Y, Z) = grid([-.63, 1.861, -.43], [.71, 3.046, .674])
a = np.arctan2(X/.495, (Z-.097)/.375)
r = np.sqrt((X/.495)**2 + ((Z-.097)/.375)**2)
c = np.cos(a)
draped = 2.733-.196*c+.063*np.sin(a+.3)-.021*np.cos(4*a)
hem = draped-.376+.071*np.sin(3*a)-.017*np.cos(23*a)
folds = .016*np.cos(41*a+1.6*np.sin((Y-X)*21))+.009*np.sin(59*a+Y*4)
profile = .413*(r-1.037)-folds+.063*(Y-2.346)
union(region, np.maximum(np.maximum(hem-Y, Y-draped), profile), .023)
for offset, width in [(0, .042), (-.111, .049)]:
    distance = np.hypot((r-1.041)*.413, Y-draped-offset+.019*np.sin(a*7)) - width - .005*np.sin(39*a)
    union(region, distance, .016)
limb((.472, 2.526, .103), (.54, 2.01, .044), .106, .081, .016)
# A flat contact on the plinth, not ten free-floating figures.
np.maximum(field, -np.arange(field.shape[1])[None, :, None]*STEP-ORIGIN[1], out=field)
vol = gaussian_filter(field, .701)
vol[binary_fill_holes(vol < 0) & (vol >= 0)] = -.007
points, faces, _, _ = marching_cubes(vol, 0, spacing=(STEP,)*3, allow_degenerate=False)
points = np.asarray(points, dtype='d') + ORIGIN
faces = np.asarray(faces, dtype='<u4', order='C')
solid = Manifold(Mesh(points.astype('f'), faces))
assert solid.volume() > 0
solid = max(solid.decompose(), key=lambda piece: piece.volume())


def model(tolerance):
    mesh = solid.simplify(tolerance).to_mesh()
    v = np.array(mesh.vert_properties[:, :3])
    f = mesh.tri_verts
    v[:, 1] -= v[:, 1].min()
    # Bowed, rather than level, gaze. Taper the pitch towards the neck.
    x, y, z = v.T
    t = .25*np.clip((y-4.1)*7, 0, 1)*np.clip((.46-np.abs(x))*11, 0, 1)
    y0, z0 = y-4.556, z-.279
    v[:, 1] = 4.556+np.cos(t)*y0-np.sin(t)*z0
    v[:, 2] = .279+np.sin(t)*y0+np.cos(t)*z0
    # The upper arms are slanted: the relief is narrower at the lintel.
    v[:, 0] *= 1-.049*np.clip((y-3.74)*1.5, 0, 1)
    print('Triangles:', len(f), 'Bounds:', v.min(0), v.max(0))
    assert len(v) < 65535
    buf = np.rint(v*5000).astype('<i2')
    raw = buf.tobytes()+f.astype('<u2').tobytes()
    data = base64.b64encode(raw).decode('ascii')
    lines = '\n'.join(data[i:i+144] for i in range(0, len(data), 144))
    return '{vertices:%d,data:`%s`}' % (len(v), lines)


target = Path(__file__).resolve().parents[1] / 'src' / 'atlantesData.js'
target.write_text(
    '// Generated by tools/atlantes.py. Authoring inputs and licence: NEW-HERMITAGE.md.\n'
    'export const atlantesNear='+model(.008)+'\nexport const atlantesFar='+model(.09)+'\n')
