from solve_geom import imgs, axis, local, r
from pathlib import Path
import json, pycolmap as pc, numpy as np
from collections import Counter
import shutil

im = Path("holdout/images")
im.mkdir(parents=True, exist_ok=True)
db = im.parent / "photos.db"
test = ["bc31", "bc26", "bc30", "bc12"]
if not db.exists():
    shutil.copy("sfm/photos.db", db)
    ex = pc.FeatureExtractionOptions()
    ex.max_image_size = 2300
    ex.num_threads = 2
    ex.use_gpu = False
    ex.sift.max_num_features = 8000
    rd = pc.ImageReaderOptions()
    rd.camera_model = "SIMPLE_RADIAL"
    pc.extract_features(
        db,
        im,
        camera_mode=pc.CameraMode.PER_IMAGE,
        reader_options=rd,
        extraction_options=ex,
        device=pc.Device.cpu,
    )
mt = pc.FeatureMatchingOptions()
mt.num_threads = 1
mt.use_gpu = False
mt.guided_matching = True
mt.sift.max_ratio = 0.78
op = pc.ImportedPairingOptions()
op.block_size = 1
pairs = im.parent / "pairs.txt"
pairs.write_text(
    "".join(f"{name}.jpg {other}.jpg\n" for name in test for other in imgs)
)
op.match_list_path = pairs
pc.match_image_pairs(db, matching_options=mt, pairing_options=op, device=pc.Device.cpu)
db = pc.Database.open(db)
for name in test:
    obj = db.read_image_with_name(name + ".jpg")
    c = db.read_camera(obj.camera_id)
    keys = db.read_keypoints(obj.image_id)[:, :2]
    votes = {}
    for a, o in imgs.items():
        g = db.read_two_view_geometry(obj.image_id, o.image_id)
        for i, j in g.inlier_matches:
            if o.points2D[j].has_point3D():
                votes.setdefault(i, Counter()).update([o.points2D[j].point3D_id])
    counts = []
    for i, dic in votes.items():
        if len(dic) > 1:
            continue
        j = list(dic)[0]
        counts.append((i, j))
    print("POINTS", name, len(counts))
    if len(counts) < 10:
        continue
    pairs = np.array(counts, dtype=int)
    a0 = keys[pairs[:, 0]]
    p0 = np.array([r.points3D[j].xyz for j in pairs[:, 1]])
    order = np.random.default_rng(1284).permutation(len(pairs))
    train = order[: int(len(order) * 0.75)]
    check = order[len(train) :]
    e = pc.AbsolutePoseEstimationOptions()
    e.estimate_focal_length = True
    e.ransac.max_error = 6
    e.ransac.random_seed = 56
    f = pc.AbsolutePoseRefinementOptions()
    f.refine_focal_length = True
    f.refine_extra_params = True
    p = pc.estimate_and_refine_absolute_pose(a0[train], p0[train], c, e, f)
    if p is None:
        continue
    pose = p["cam_from_world"]
    P = pose.matrix()
    R = P[:, :3] @ axis.T
    t = local(pose.inverse().translation)
    result = c.img_from_cam(p0 @ P[:, :3].T + P[:, 3])
    err = np.linalg.norm(result - a0, axis=1)
    print(
        "VALIDATE",
        name,
        len(train),
        p["num_inliers"],
        len(check),
        sum(err[check] < 6),
        np.quantile(err[check], [0.5, 0.75, 0.9]).round(3),
        c.params,
        t.round(2),
    )
    Path("holdout/" + name + ".json").write_text(
        json.dumps(
            dict(
                width=c.width,
                height=c.height,
                R=R.tolist(),
                t=t.tolist(),
                lens=c.params.tolist(),
                n=len(train),
                inliers=p["num_inliers"],
                check=len(check),
                errors=err[check].round(3).tolist(),
            ),
            indent=2,
        )
    )
