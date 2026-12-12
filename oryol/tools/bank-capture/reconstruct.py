import pycolmap as pc, numpy as np, sqlite3
from pathlib import Path

w = Path("sfm")
im = w / "images"

w.mkdir(exist_ok=True)
db = w / "photos.db"
out = w / "out"
out.mkdir(exist_ok=True)
if not db.exists():
    ex = pc.FeatureExtractionOptions()
    ex.max_image_size = 2300
    ex.num_threads = 3
    ex.use_gpu = False
    ex.sift.max_num_features = 10500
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
    mt.num_threads = 3
    mt.use_gpu = False
    mt.guided_matching = True
    mt.sift.max_ratio = 0.78
    pc.match_exhaustive(db, matching_options=mt, device=pc.Device.cpu)
con = sqlite3.connect(db)
images = dict(con.execute("select image_id,name from images"))
print("nimages", len(images), flush=True)
for pi, n, config in con.execute(
    "select pair_id,rows,config from two_view_geometries order by rows desc"
):
    if n >= 25:
        a, b = divmod(pi, 2147483647)
        print(n, config, images[a], images[b])
op = pc.IncrementalPipelineOptions()
op.num_threads = 3
op.min_model_size = 3
op.random_seed = 859
op.max_runtime_seconds = 90
op.min_num_matches = 22
op.mapper.init_min_num_inliers = 45
op.mapper.init_min_tri_angle = 1.5
op.mapper.abs_pose_min_num_inliers = 22
op.mapper.abs_pose_min_inlier_ratio = 0.11
op.mapper.abs_pose_max_error = 6.0
op.ba_refine_extra_params = True
op.max_extra_param = 0.15
op.triangulation.ignore_two_view_tracks = False
models = pc.incremental_mapping(db, im, out, options=op)
for k, r in models.items():
    print("MODEL", k, r.summary())
    for i, v in r.images.items():
        print(i, v.name, r.cameras[v.camera_id], v.projection_center())
    print(
        "histogram",
        np.unique([p.track.length() for p in r.points3D.values()], return_counts=True),
    )
    r.write_text(out / str(k))
    r.export_PLY(out / ("rec" + str(k) + ".ply"))
