"""Refuse to mix resized Commons thumbnails with a calibrated image set."""

from pathlib import Path
import json, hashlib

root = Path(__file__).resolve().parents[2]
manifest = json.loads((root / "src/capture/bank-sources.json").read_bytes())
failed = []
for k, v in manifest.items():
    folder = "holdout/images" if v["role"] == "validation" else "sfm/images"
    p = Path(k + ".jpg") if k == "guest" else Path(folder, k + ".jpg")
    if not p.exists() or hashlib.sha256(p.read_bytes()).hexdigest() != v["sha256"]:
        failed.append(f"{p} · {v['dimensions']} · {v['url']}")
if failed:
    raise SystemExit("Missing or unverified photos:\n" + "\n".join(failed))
print(f"Verified {len(manifest)} source files")
