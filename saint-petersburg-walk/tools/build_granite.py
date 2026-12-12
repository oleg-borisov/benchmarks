"""Clip the 1220 / 610 mm Palace Square granite units and build their bevels.

Run after build_paving.py (Shapely >= 2.1 / GEOS >= 3.10). The derived
mesh shares the source OSM footprint. See PAVING.md and GEODATA.md.
"""
import array
import sys
import gzip
import json
from pathlib import Path
import math
import shapely as S
from shapely.affinity import rotate

DATA = Path(__file__).resolve().parents[1] / 'public' / 'data'


def stone(polygon, x, z):
    # Work in world metres until the last step. Reject cuts too narrow for
    # a real joint on both sides rather than emitting inverted triangles.
    base = polygon.buffer(-.0025, join_style='mitre').simplify(.0006)
    if base.is_empty or base.area < .001 or base.geom_type != 'Polygon':
        return None
    top = base.buffer(-.0045, join_style='mitre')
    if top.is_empty or top.geom_type != 'Polygon':
        return None
    # Emit clockwise when viewed on a map (+Z south). A fixed topological
    # triangulation of the edge ring also handles concave and mitred cuts.
    def key(ax, az):
        return round((ax-x)*1000), round((az-z)*1000)
    upper = {key(*p) for p in top.exterior.coords}
    result = []
    for shape in [top, base.difference(top)]:
        for tri in S.get_parts(S.constrained_delaunay_triangles(shape)):
            points = [key(*p) for p in tri.exterior.coords[:3]]
            a, b, c = points
            cross = (b[0]-a[0])*(c[1]-a[1]) - (c[0]-a[0])*(b[1]-a[1])
            if not cross:
                continue
            if cross > 0:
                points.reverse()
            result.extend((u, int((u,v) in upper), v) for u, v in points)
    return tuple(result)


def build(square):
    pitch = square['metres']/10
    shapes, instances = {}, []
    for material, name in enumerate(['gray', 'rose', 'base']):
        # Broad grey cross-courses span the full width of a granite band. A
        # 610-mm grid left two spurious slivers along each edge of every grey
        # ribbon. Keep the 610-mm placement basis, but cut every second row.
        stride = 2 if name == 'gray' else 1
        span = pitch * stride
        for rings in square[name]:
            path = rotate(S.Polygon(rings[0], rings[1:]), square['azimuth'], origin=(0, 0))
            left, top, right, bottom = path.bounds
            S.prepare(path)
            for i in range(math.floor(left/span+.5), math.ceil(right/span+.5)):
                for j in range(math.floor(top/span+.5), math.ceil(bottom/span+.5)):
                    x, z = i*span, j*span
                    box = S.box(x-span/2,z-span/2,x+span/2,z+span/2)
                    if not path.intersects(box):
                        continue
                    for part in S.get_parts(path.intersection(box)):
                        if part.geom_type != 'Polygon':
                            continue
                        mesh = stone(part, x, z)
                        if mesh:
                            identifier = shapes.setdefault(mesh, len(shapes))
                            instances.append([i*stride, j*stride, material, identifier])
    return {'pitch': pitch, 'shapes': list(shapes), 'slabs': instances}


if __name__ == '__main__':
    source = json.loads(gzip.decompress((DATA/'square-paving.bin').read_bytes()))
    result = build(source)
    # Little-endian signed words: magic, pitch (mm), shape and slab counts,
    # then triangle soups (count, [x_millimetres*2 + raised, z_millimetres])
    # and four-word placements. No transient nested JSON arrays on mobile.
    words = array.array('h', [0x4731, round(result['pitch']*1000), len(result['shapes']), len(result['slabs'])])
    for shape in result['shapes']:
        words.append(len(shape))
        for x, raised, z in shape:
            words.extend([x*2+raised, z])
    for placement in result['slabs']:
        words.extend(placement)
    if sys.byteorder != 'little':
        words.byteswap()
    raw = words.tobytes()
    file = DATA/'granite-joints.bin'
    file.write_bytes(gzip.compress(raw, compresslevel=9, mtime=0))
    print(len(result['shapes']), 'unique cuts;', len(result['slabs']), 'slabs;', file.stat().st_size, 'bytes')
