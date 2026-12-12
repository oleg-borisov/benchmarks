#!/usr/bin/env python3
"""Build a small, static game layer from a local OSM /api/0.6/map.json export.

Usage (Python 3.10+, Shapely 2.1.2):
    python -m pip install shapely==2.1.2
    python tools/pripyat_osm.py --fetch
    python tools/pripyat_osm.py --input /path/to/map.json

The game uses the checked-in result, not a live mapping service. --fetch requests
one small city extract. Use a saved local input when iterating. Never commit the
raw API response: it includes unrelated features and contributor metadata.
"""
import argparse
import json
import math
from collections import Counter
from pathlib import Path
from urllib.request import Request, urlopen

from shapely import make_valid, orient_polygons, set_precision, union_all
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import polygonize


SOURCE = "https://api.openstreetmap.org/api/0.6/map.json?bbox=30.0398,51.3952,30.0750,51.4170"
CREDIT = "© OpenStreetMap contributors"
LICENSE = "https://opendatacommons.org/licenses/odbl/1-0/"
COPYRIGHT = "https://www.openstreetmap.org/copyright"
LAT, LON = 51.4061, 30.0574
EXTENT = 1200
TILE = box(-EXTENT, -EXTENT, EXTENT, EXTENT)
# Restrict street geometry to the urban core; do not model arrival routes.
STREETS = box(-1200, -1040, 1110, 775)
# Local WGS84 tangent-plane scale at Central Square, east +X and south +Z.
A, F = 6378137, 1 / 298.257223563
D = math.pi / 180
E2 = F * (2 - F)
K = 1 - E2 * math.sin(LAT * D) ** 2
DX = D * A * math.cos(LAT * D) / math.sqrt(K)
DZ = D * A * (1 - E2) / K ** 1.5

# Human-readable IDs for set dressing. Labels are display names, not transcribed
# inscriptions. Footprints come from the way/relation, not a hardcoded box.
FOCUS = {
    "r9198637": ("square", "Центральная площадь"),
    "r9198635": ("palace", "ДК «Энергетик»"),
    "w357266685": ("hotel", "Гостиница «Полесье»"),
    "w205936235": ("restaurant", "Ресторан «Полесье»"),
    "w776612520": ("restaurantAnnex", "Пристройка ресторана"),
    "w278811217": ("colonnade", "Колоннада"),
    "w84141252": ("cityHall", "Горисполком"),
    "w209650390": ("rainbow", "Магазин «Радуга»"),
    "w84141610": ("whiteHouse", "Белый дом"),
    "w84141435": ("post", "Городской узел связи"),
    "r4122139": ("market", "Торговый центр"),
    "w298037770": ("fountainNorth", "Фонтан"),
    "w298037769": ("fountainSouth", "Фонтан"),
    "r20250550": ("amusementPark", "Парк аттракционов"),
    "w205936308": ("wheel", "Колесо обозрения"),
    "w205936759": ("carousel", "Карусель"),
    "w278811221": ("autodrome", "Автодром"),
    "r10830285": ("swing", "Качели"),
    "w290587988": ("stadium", "Стадион «Авангард»"),
    "w84141566": ("grandstand", "Трибуна стадиона"),
    "w84141808": ("pool", "Бассейн «Лазурный»"),
    "r2815251": ("school3", "Школа № 3"),
    "w84141486": ("cinema", "Кинотеатр «Прометей»"),
    "w209878496": ("cafe", "Кафе «Припять»"),
    "w84141390": ("crestHouse", "Дом с гербом"),
    "w84141580": ("crestHouseWest", "Дом с гербом"),
}
RIDES = {"wheel", "carousel", "autodrome", "swing"}
BUILDING_TYPES = {
    "apartments", "residential", "dormitory", "school", "college", "kindergarten",
    "retail", "commercial", "hospital", "hotel", "grandstand", "detached", "house",
}
STREET_TYPES = {
    "footway", "path", "pedestrian", "service", "unclassified", "steps", "track",
    "living_street", "residential", "tertiary", "tertiary_link",
}
# Some mapped volumes sit within another building (the theatre and front wing
# of the palace); use one shell for the renderer and for collisions.
SKIP = {
    "r9198641", "w779158615", "r9198640", "w776370760",
    "w84141470", "w84141901", "w84141913", "w84141919", "w278118473",
    "w209878498", "w774861337", "w777611226", "w776568387",
}


def project(node):
    return ((node["lon"] - LON) * DX, (LAT - node["lat"]) * DZ)


def key(obj):
    return obj["type"][0] + str(obj["id"])


def parts(geom, kind):
    if geom.is_empty:
        return
    if isinstance(geom, kind):
        yield geom
    elif hasattr(geom, "geoms"):
        for member in geom.geoms:
            yield from parts(member, kind)


def coordinates(line, closed=False):
    coords = list(line.coords)
    if closed:
        coords.pop()  # rings have an implicit last-to-first segment
    return [[round(x, 2), round(z, 2)] for x, z in coords]


def layer(obj):
    """Select civilian feature types only. Do not copy all tags or routes."""
    tags = obj.get("tags", {})
    oid = key(obj)
    kind = FOCUS.get(oid, (None,))[0]
    if oid in SKIP or any(k in tags for k in ("power", "military", "man_made", "emergency",
                                              "pipeline", "utility", "substation")):
        return None
    if tags.get("amenity") in {"police", "fire_station", "crematorium"}:
        return None
    if obj["type"] == "relation" and tags.get("type") != "multipolygon":
        return None
    if kind in RIDES:
        return "areas", "attraction"
    if kind in {"fountainNorth", "fountainSouth"}:
        return "areas", "fountain"
    b = tags.get("building")
    if b:
        if b in BUILDING_TYPES:
            return "buildings", b
        if b == "yes" and (kind or tags.get("building:levels") or tags.get("shop")):
            return "buildings", "yes"
        return None
    if tags.get("location") == "indoor" or tags.get("indoor"):
        return None
    sport = tags.get("leisure")
    if sport in {"park", "playground", "pitch", "stadium", "track"}:
        return "areas", sport
    natural = tags.get("natural")
    if natural in {"wood", "sand", "water"} and tags.get("water") != "wastewater":
        return "areas", natural
    land = tags.get("landuse")
    if land in {"forest", "grass"}:
        return "areas", "wood" if land == "forest" else land
    highway = tags.get("highway")
    if highway in STREET_TYPES:
        area = tags.get("area") == "yes" or obj["type"] == "relation"
        if area:
            return "areas", "pedestrian"
        if (tags.get("access") in {"private", "no"} or tags.get("tunnel")
                or tags.get("layer", "0").startswith("-")):
            return None
        return "roads", highway
    if tags.get("amenity") == "parking" and tags.get("access") not in {"private", "no"}:
        return "areas", "parking"
    return None


def build(raw):
    elements = raw["elements"]
    nodes = {e["id"]: project(e) for e in elements if e["type"] == "node"}
    ways = {e["id"]: e for e in elements if e["type"] == "way"}
    objects = {key(e): e for e in elements}
    result = {
        "attribution": CREDIT, "copyright": COPYRIGHT,
        "license": "ODbL-1.0", "licenseUrl": LICENSE,
        "origin": [LAT, LON], "extent": EXTENT,
        "landmarks": {}, "buildings": [], "roads": [], "areas": [],
        "lamps": [], "treeRows": [],
    }

    def line(way):
        return LineString([nodes[i] for i in way["nodes"]])

    def polygon(obj):
        if obj["type"] == "way":
            return Polygon(line(obj)) if obj["nodes"][0] == obj["nodes"][-1] else Polygon()
        # The API returns relations touching the box but not necessarily all
        # their members. Only use fully connected rings; never invent links.
        def rings(role):
            segments = [line(ways[m["ref"]]) for m in obj["members"]
                        if m["role"] == role and m["type"] == "way" and m["ref"] in ways]
            return union_all(list(polygonize(segments)))
        return rings("outer").difference(rings("inner"))

    industrial = union_all([make_valid(polygon(w)) for w in ways.values()
                            if w.get("tags", {}).get("landuse") == "industrial"])
    road_bounds = STREETS.difference(industrial)
    for obj in elements:
        tags = obj.get("tags", {})
        if obj["type"] == "node":
            x, z = nodes[obj["id"]]
            if tags.get("highway") == "street_lamp" and road_bounds.covers(Point(x, z)):
                result["lamps"].append([round(x, 2), round(z, 2)])
            continue
        if obj["type"] == "way" and tags.get("natural") == "tree_row":
            for row in parts(line(obj).intersection(road_bounds), LineString):
                result["treeRows"].append(coordinates(row))
            continue
        selected = layer(obj)
        if not selected:
            continue
        group, kind = selected
        oid = key(obj)
        if group == "roads":
            geometry = line(obj).intersection(road_bounds)
            shape = LineString
        else:
            geometry = make_valid(polygon(obj))
            # Two three-storey hospital wings were mapped as separate buildings
            # on top of a two-storey shell. Keep just the exposed lower volume.
            if oid == "w776620978":
                upper = [polygon(objects[i]) for i in ("w776620979", "w776620980")]
                geometry = geometry.difference(union_all(upper))
            if group == "buildings" and (not TILE.covers(geometry)
                    or industrial.contains(geometry.representative_point())):
                continue
            if group == "areas":
                geometry = geometry.intersection(TILE)
            shape = Polygon
        # Remove collinear door nodes from long facades. Preserve corners and
        # courtyards, repair touching holes and normalize exterior orientation.
        if not geometry.is_empty:
            geometry = set_precision(geometry.simplify(0.13, preserve_topology=True), 0.01)
        for i, g in enumerate(parts(geometry, shape)):
            if (group == "roads" and g.length < 0.3) or (group != "roads" and g.area < 1):
                continue
            feature = {"id": oid if i == 0 else f"{oid}:{i}", "type": kind}
            if group == "roads":
                feature["points"] = coordinates(g)
                if "width" in tags and tags["width"].isnumeric():
                    feature["width"] = int(tags["width"])
                if tags.get("oneway") == "yes":
                    feature["oneway"] = True
                if "name" in tags:
                    feature["name"] = tags["name"]
            else:
                g = orient_polygons(g, exterior_cw=True)
                feature["points"] = coordinates(g.exterior, closed=True)
                if g.interiors:
                    feature["holes"] = [coordinates(h, closed=True) for h in g.interiors]
            if group == "buildings":
                level_source = objects["r9198641"]["tags"] if oid == "r9198635" else tags
                n = level_source.get("building:levels", "")
                if n.isnumeric() and int(n) > 0:
                    feature["levels"] = int(n)
                for k, field in [("roof:colour", "roofColor"), ("building:colour", "color")]:
                    if k in tags:
                        feature[field] = tags[k]
            if oid in FOCUS:
                label, name = FOCUS[oid]
                if label in result["landmarks"]:
                    raise ValueError(f"{label} now has multiple parts; review its footprint")
                feature["landmark"] = label
                feature["name"] = name
                left, top, right, bottom = g.bounds
                x, z = (left + right) / 2, (top + bottom) / 2
                if label == "square":
                    x, z = 0, 0
                result["landmarks"][label] = {
                    "x": round(x, 1), "z": round(z, 1), "name": name, "id": oid
                }
            result[group].append(feature)
    return result


def validate(data):
    missing = {name for name, _ in FOCUS.values()} - set(data["landmarks"])
    if missing:
        raise ValueError(f"Missing landmarks: {missing}; inspect the new extract")
    for point in data["lamps"]:
        if not TILE.covers(Point(point)):
            raise ValueError(f"Street lamp outside the urban area: {point}")
    for row in data["treeRows"]:
        if not TILE.covers(LineString(row)):
            raise ValueError(f"Tree row outside the urban area: {row}")
    print("landmarks", len(data["landmarks"]), "lamps", len(data["lamps"]),
          "tree rows", len(data["treeRows"]))
    seen = set()
    for group in ("buildings", "roads", "areas"):
        for it in data[group]:
            if it["id"] in seen:
                raise ValueError(f"Duplicate feature {it['id']}")
            seen.add(it["id"])
            if group == "roads":
                g = LineString(it["points"])
            else:
                g = Polygon(it["points"], it.get("holes", []))
                if g.exterior.is_ccw or any(not h.is_ccw for h in g.interiors):
                    raise ValueError(f"Incorrect winding for {it['id']}")
            if g.is_empty or not g.is_valid or not TILE.covers(g):
                raise ValueError(f"Invalid geometry {it['id']}")
            if group == "buildings" and g.covers(Point(0, 0)):
                raise ValueError("Central square no longer clear")
        print(group, len(data[group]), Counter(it["type"] for it in data[group]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--input", type=Path, help="Local copy of the OSM JSON extract")
    source.add_argument("--fetch", action="store_true", help="Refresh once from the OSM map API")
    parser.add_argument("--output", type=Path,
                        default=Path(__file__).resolve().parents[1] / "pripyat-map.js")
    args = parser.parse_args()
    if args.fetch:
        request = Request(SOURCE, headers={"User-Agent": "PripyatAfterlight/1.0 (architecture study)"})
        with urlopen(request, timeout=60) as response:
            raw = json.load(response)
    else:
        raw = json.loads(args.input.read_bytes())
    data = build(raw)
    validate(data)
    note = f"// {CREDIT} | {COPYRIGHT} | ODbL 1.0 {LICENSE}\n"
    body = json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    args.output.write_text(f"{note}window.PRIPYAT_MAP={body};\n", encoding="utf-8")


if __name__ == "__main__":
    main()

