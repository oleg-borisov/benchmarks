"""Inventory publicly indexed camera locations. No photographs are downloaded.

Pass --online to fill missing cache entries. Never invoked by the web app.
Optional --index is a local discovery aid; file licence and subject still need
to be checked manually. The default report includes no photographer details.
"""

import argparse
import json
import time
from collections import Counter
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

BBOX = 30.294, 59.929, 30.338, 59.947
COMMONS = (
    "https://commons.wikimedia.org/w/api.php?action=query&list=geosearch&gsnamespace=6"
)
PANORAMAX = (
    "https://api.panoramax.xyz/api/search?bbox="
    + ",".join(map(str, BBOX))
    + "&limit=500"
)
HEADERS = {
    "User-Agent": "PetersburgWalk3D/0.1 (https://github.com/oleg-borisov/benchmarks; non-interactive architectural imagery sample)"
}


def read(path, url, online):
    if path.exists():
        data = json.loads(path.read_bytes())
        if "error" in data:
            raise ValueError(f"{path}: {data['error']}")
        return data
    if not online:
        raise FileNotFoundError(f"{path}: pass --online to retrieve missing data")
    for attempt in range(4):
        time.sleep(2)
        try:
            with urlopen(Request(url, headers=HEADERS), timeout=45) as stream:
                data = json.load(stream)
        except HTTPError as exc:
            if exc.code != 429 or attempt == 3:
                raise
            time.sleep(int(exc.headers.get("Retry-After", "35")))
            continue
        if data.get("error", {}).get("code") == "cirrussearch-too-busy-error":
            time.sleep(10 * (attempt + 1))
            continue
        if "error" in data:
            raise ValueError(data["error"])
        path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
        return data
    raise RuntimeError(f"Busy geosearch service: retry {url} later")


def discover(cache, online, index):
    west, south, east, north = BBOX
    cache.mkdir(parents=True, exist_ok=True)
    records = {}
    requests = []
    for i in range(6):
        for j in range(5):
            lat = south + (north - south) * (j + 0.5) / 5
            lon = west + (east - west) * (i + 0.5) / 6
            url = (
                COMMONS
                + f"&gscoord={lat:.6f}%7C{lon:.6f}&gsradius=294&gslimit=500&format=json"
            )
            entries = read(cache / f"grid{i}{j}.json", url, online)["query"][
                "geosearch"
            ]
            requests.append(
                {"lat": round(lat, 6), "lon": round(lon, 6), "hits": len(entries)}
            )
            for e in entries:
                if west <= e["lon"] <= east and south <= e["lat"] <= north:
                    records[e["pageid"]] = {k: e[k] for k in ("title", "lat", "lon")}
    if index is not None:
        index.write_text(
            json.dumps(records, ensure_ascii=False, sort_keys=True), encoding="utf-8"
        )
    data = read(cache / "pan.json", PANORAMAX, online)
    if any(link.get("rel") == "next" for link in data.get("links", [])):
        raise ValueError(
            "Panoramax result now paginated: do not report the first page as a census"
        )
    images = data["features"]
    return {
        "bbox": BBOX,
        "commons": {
            "api": COMMONS,
            "radiusMetres": 294,
            "limitPerCircle": 500,
            "pageIdsWithinBbox": len(records),
            "coordinatePairs": len({(r["lat"], r["lon"]) for r in records.values()}),
            "atLimit": sum(row["hits"] == 500 for row in requests),
            "queries": requests,
        },
        "panoramax": {
            "api": PANORAMAX,
            "pictures": len(images),
            "collections": len({p["collection"] for p in images}),
            "licences": dict(
                Counter(p["properties"].get("license", "unknown") for p in images)
            ),
            "itemUrls": [
                next(k["href"] for k in p["links"] if k["rel"] == "self")
                for p in images
            ],
        },
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--cache",
        type=Path,
        required=True,
        help="A dedicated folder outside the repository",
    )
    parser.add_argument(
        "--online",
        action="store_true",
        help="Retrieve missing entries, one request at a time",
    )
    parser.add_argument(
        "--index", type=Path, help="Optional local Commons page ID and coordinate index"
    )
    args = parser.parse_args()
    print(json.dumps(discover(args.cache, args.online, args.index), indent=2))
