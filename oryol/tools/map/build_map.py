#!/usr/bin/env python3
"""Build a self-contained ODbL vector extract for the Oryol walk (stdlib only)."""
import argparse
from datetime import datetime, timezone
import gzip
import hashlib
import json
import math
from pathlib import Path
import urllib.request
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
ORIGIN = (52.9660, 36.0710)
ZSCALE = 111320
XSCALE = ZSCALE * math.cos(math.radians(ORIGIN[0]))
BOUNDS = (-1100, -1080, 620, 930)
URL = 'https://api.openstreetmap.org/api/0.6/map?bbox=36.050,52.957,36.093,52.980'
CREDIT = '© OpenStreetMap contributors'
ODBL = 'https://opendatacommons.org/licenses/odbl/1-0/'
CATEGORIES = ('buildings', 'areas', 'ways', 'points', 'parts')

# Do not republish contributor IDs, contact details, editing notes or URLs.
KEYS = set('''
name name:ru addr:housenumber addr:street addr:place start_date
building building:part building:levels building:min_level building:material
building:colour building:color building:use building:architecture architecture
height min_height levels level layer material colour color
roof:levels roof:height roof:shape roof:material roof:colour roof:color
roof:orientation roof:direction roof:angle
amenity shop office tourism memorial memorial:subject historic artwork_type
religion denomination place man_made leisure sport landuse natural water
waterway leaf_type leaf_cycle genus species surface surface:colour lit
tree:ref diameter_crown age railway public_transport parking
highway area area:highway width est_width service lanes oneway footway
crossing crossing:markings crossing:island sidewalk cycleway handrail
ramp incline steps step_count bridge bridge:structure embankment tunnel
barrier fence_type wall entrance shelter_type backrest seats bench
information direction access foot bicycle junction traffic_signals
'''.split())
LINE = set('highway railway waterway barrier bridge man_made embankment'.split())
AREA = set('area:highway landuse leisure amenity place natural water tourism shop'.split())
POINT = set('name name:ru amenity highway shop office tourism memorial historic '
            'barrier entrance railway public_transport man_made natural place leisure'.split())


def tags(el):
    return {t.get('k'): t.get('v') for t in el.findall('tag') if t.get('k') in KEYS}


def xy(n):
    return (round((float(n.get('lon')) - ORIGIN[1]) * XSCALE, 2),
            round((ORIGIN[0] - float(n.get('lat'))) * ZSCALE, 2))


def inside(p, ring):
    """Odd-even rule, for a test point away from the boundary."""
    x, z = p
    hit = False
    a, b = ring[-1]
    for c, d in ring:
        if (b > z) != (d > z) and x < a + (c - a) * (z - b) / (d - b):
            hit = not hit
        a, b = c, d
    return hit


def touches(path, polygon=False):
    """Select whole features, never crop a facade or a water polygon."""
    left, top, right, bottom = BOUNDS
    if any(left <= x <= right and top <= y <= bottom for x, y in path):
        return True
    xs, ys = zip(*path)
    if max(xs) < left or min(xs) > right or max(ys) < top or min(ys) > bottom:
        return False
    for (x, y), (a, b) in zip(path, path[1:]):
        if any((x > edge) != (a > edge) and top <= y + (b-y)*(edge-x)/(a-x) <= bottom
               for edge in (left, right)):
            return True
        if any((y > edge) != (b > edge) and left <= x + (a-x)*(edge-y)/(b-y) <= right
               for edge in (top, bottom)):
            return True
    return polygon and inside((left, top), path)


def compact(path):
    clean = []
    for p in path:
        if not clean or p != clean[-1]:
            clean.append(p)
    return clean


def polygon_type(t):
    if t.get('building', 'no') != 'no':
        return 'buildings'
    if t.get('building:part', 'no') != 'no':
        return 'parts'
    if (t.keys() & AREA or t.get('area') == 'yes' or
            t.get('man_made') in ('bridge', 'pier') or t.get('waterway') == 'riverbank'):
        return 'areas'
    return None


def assemble(parts, rid):
    """Join OSM member ways by node ID, reversing segments where required."""
    pending = list(parts)
    while pending:
        chain = pending.pop(0).copy()
        while chain[0] != chain[-1]:
            for i, part in enumerate(pending):
                if chain[-1] == part[0]:
                    chain.extend(part[1:])
                elif chain[-1] == part[-1]:
                    chain.extend(part[-2::-1])
                else:
                    continue
                pending.pop(i)
                break
            else:
                raise ValueError(f'Unclosed multipolygon r{rid}: {chain[0]}..{chain[-1]}')
        yield chain


def convert(xml, date, hash_value):
    root = ET.fromstring(xml)
    assert root.tag == 'osm'
    nodes = {n.get('id'): xy(n) for n in root.findall('node')}
    refs = {w.get('id'): [nd.get('ref') for nd in w.findall('nd')] for w in root.findall('way')}
    def points(ids):
        return compact(nodes[i] for i in ids)
    result = {'meta': {'origin': ORIGIN, 'bounds': BOUNDS, 'units': 'm', 'x': 'east',
                       'z': 'south', 'metersPerDegree': [ZSCALE, XSCALE],
                       'source': URL, 'retrieved': date, 'sourceSha256': hash_value,
                       'credit': CREDIT, 'copyright': 'https://www.openstreetmap.org/copyright',
                       'license': 'ODbL 1.0', 'licenseUrl': ODBL},
              **{name: [] for name in CATEGORIES}}

    def emit(group, fid, path, t, holes=None):
        entry = {'id': fid, 'p': path, 't': t}
        if holes:
            entry['holes'] = holes
        result[group].append(entry)

    outer_ways = set()
    for rel in root.findall('relation'):
        if not any(k.get('k') == 'type' and k.get('v') == 'multipolygon' for k in rel.findall('tag')):
            continue
        t, rid = tags(rel), rel.get('id')
        group = polygon_type(t)
        if not group:
            continue
        members = [m for m in rel.findall('member') if m.get('type') == 'way']
        outer = [m.get('ref') for m in members if m.get('role') in ('', 'outer')]
        inner = [m.get('ref') for m in members if m.get('role') == 'inner']
        if any(w not in refs for w in outer):
            raise ValueError(f'Get a larger source: incomplete outer ring r{rid}')
        shells = [points(chain) for chain in assemble([refs[w] for w in outer], rid)]
        if not any(touches(r, True) for r in shells):
            continue
        if any(w not in refs for w in inner):
            raise ValueError(f'Get a larger source: incomplete inner rings r{rid}')
        holes = [points(chain)[:-1] for chain in assemble([refs[w] for w in inner], rid)]
        outer_ways.update((key, group) for key in outer)
        for i, ring in enumerate(shells):
            if touches(ring, True):
                emit(group, f'r{rid}' + (f':{i}' if i else ''), ring[:-1], t,
                     [hole for hole in holes if inside(hole[0], ring)])
    for w in root.findall('way'):
        t, wid = tags(w), w.get('id')
        if not t:
            continue
        chain = refs[wid]
        group = polygon_type(t) if chain[0] == chain[-1] and t.get('area') != 'no' else None
        path = points(chain)
        if len(path) < 2 or not touches(path, bool(group)):
            continue
        if group and (wid, group) not in outer_ways:
            if len(set(path)) < 3:
                raise ValueError(f'Degenerate polygon w{wid}')
            emit(group, 'w'+wid, path[:-1], t)
        elif not group and t.keys() & LINE:
            # Closed linear fences and circular walkways must still return to their start.
            emit('ways', 'w'+wid, path, t)
    for n in root.findall('node'):
        nid = n.get('id')
        if not len(n) or not touches([nodes[nid]]):
            continue
        t = tags(n)
        if t.keys() & POINT:
            emit('points', 'n'+nid, nodes[nid], t)
    return result


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(data, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode() + b'\n'
    path.write_bytes(raw)
    print(f'{path.name}: {len(raw):,} bytes; SHA256 {hashlib.sha256(raw).hexdigest()}')


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent':'Oryol-Promenade/1.0 geodata-prep'})
    with urllib.request.urlopen(req, timeout=100) as response:
        return response.read()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--osm', type=Path, help='Use an already downloaded .osm or .osm.gz in place of the API')
    parser.add_argument('--date', help='UTC retrieval date for the provided source (YYYY-MM-DD)')
    parser.add_argument('--out', type=Path, default=ROOT/'data'/'map.json')
    args = parser.parse_args()
    raw = args.osm.read_bytes() if args.osm else get(URL)
    if raw.startswith(b'\x1f\x8b'):
        raw = gzip.decompress(raw)
    data = convert(raw, args.date or datetime.now(timezone.utc).date().isoformat(),
                   hashlib.sha256(raw).hexdigest())
    print(' '.join(f'{k}={len(data[k])}' for k in CATEGORIES))
    write_json(args.out, data)


if __name__ == '__main__':
    main()
