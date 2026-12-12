import pycolmap as pc, numpy as np

r = pc.Reconstruction("sfm/out/0")
ids = {o.name[:-4]: k for k, o in r.images.items()}
imgs = {o.name[:-4]: o for o in r.images.values()}
ref = "bc14"
im = imgs[ref]
if __name__ == "__main__":
    print(ids)


def photo(name):
    i = imgs[name]
    c = r.cameras[i.camera_id]
    return i.cam_from_world().matrix(), c


def ray(name, p):
    q, c = photo(name)
    return q[:3, :3].T @ np.r_[c.cam_from_img(np.asarray(p, dtype=float)), 1.0]


def pix(name, p):
    q, c = photo(name)
    return c.img_from_cam(p @ q[:3, :3].T + q[:, 3])


def center(name):
    return imgs[name].projection_center()


xyz = np.array([p.xyz for p in r.points3D.values()])
pids = list(r.points3D.keys())
quality = np.array([[p.track.length(), p.error] for p in r.points3D.values()])
uv = pix(ref, xyz)


def within(box):
    x, y, w, h = box
    return (uv[:, 0] > x) & (uv[:, 1] > y) & (uv[:, 0] < x + w) & (uv[:, 1] < y + h)


mask = within([209, 330, 415, 238]) & (quality[:, 1] < 1.4)


def fit(p):
    u, s, v = np.linalg.svd(p - p.mean(0), full_matrices=False)
    normal = v[-1]
    if np.dot(normal, center(ref) - p.mean(0)) < 0:
        normal = -normal
    d = normal @ p.mean(0)
    return normal, d


rng = np.random.default_rng(42)


def ransac(p, t=0.12):
    def score(i):
        n, d = fit(p[i])
        return np.abs(p @ n - d) < t

    best = max(
        [score(rng.choice(len(p), 3, replace=False)) for _ in range(1200)],
        key=lambda x: x.sum(),
    )
    for _ in range(8):
        n, d = fit(p[best])
        best = np.abs(p @ n - d) < t
    return n, d, best


n, d, best = ransac(xyz[mask], 0.14)


def plane(p, h=0, name=ref):
    v = ray(name, p)
    t = (d - n @ center(name) + h) / (n @ v)
    return center(name) + t * v


left = np.array([plane(p) for p in [[208, 309], [207, 562]]])
right = np.array([plane(p) for p in [[647, 315], [642, 576]]])
up = left[0] - left[1] + right[0] - right[1]
up = up / np.linalg.norm(up)
rightward = np.cross(up, n)
origin = plane([34, 555])
scale = 55.44 / (rightward @ (plane([1105, 589]) - origin))
axis = np.vstack([rightward, up, n])


def local(p):
    return (p - origin) @ axis.T * scale


def world(p):
    return p @ axis / scale + origin


def screen(p, name=ref):
    return pix(name, world(np.array(p, dtype=float)))


def onz(x, y, z=0, name=ref):
    return local(plane([x, y], z / scale, name))


def onplane(x, y, h, ax, name=ref):
    o = local(center(name))
    v = axis @ ray(name, [x, y])
    return o + v * (h - o[ax]) / v[ax]


def onx(x, y, a, name=ref):
    return onplane(x, y, a, 0, name)


def ony(x, y, a, name=ref):
    return onplane(x, y, a, 1, name)
