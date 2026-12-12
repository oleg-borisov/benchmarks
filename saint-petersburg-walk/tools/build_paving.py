"""Build the Palace Square inlay from the OSM ground and aerial references.

Run after surface.py. No imagery in the output, only locally computed polygons.
Lengths are estimated in the coordinate system of src/landmarks.js. See PAVING.md.
"""
import gzip
import json
from pathlib import Path
import shapely as S
from shapely.affinity import rotate
from osm_base import rings

ROOT = Path(__file__).resolve().parents[1] / 'public' / 'data'
AZIMUTH = 36.04
PITCH = 6.10


def build(footprint):
    """Clip the double border, grid, dark fields and forecourt only once."""
    # The long axis is perpendicular to the palace; the cap faces the arch.
    s = PITCH
    cap = S.Point(0, 7.50*s).buffer(6.95*s)
    shoulders = S.box(-13.42*s, -8.48*s, 13.42*s, .36*s)
    outer = cap.union(shoulders).convex_hull.buffer(-2*s).buffer(2*s, quad_segs=8)
    court = outer.buffer(-2.83)
    def frame(half):
        return S.box(-half, -half, half, half)
    edge = outer.difference(outer.buffer(-.89)).union(outer.buffer(-1.99).difference(court))
    # A square double band encloses the base of the column. The flagstones
    # inside the fence are not a continuation of the open square.
    edge = edge.union(frame(4*s+.53).difference(frame(4*s-.53)))
    edge = edge.union(frame(4*s-1.64).difference(frame(4*s-2.50)))
    foundation = frame(12.12)
    inlay = court.difference(frame(4*s+.53)).union(frame(4*s-2.50)).difference(foundation)
    def bars(first, halfwidth):
        strips = []
        for n in range(first, 15, 2):
            c = n*s
            strips.extend((S.box(c-halfwidth, -100, c+halfwidth, 100),
                           S.box(-100, c-halfwidth, 100, c+halfwidth)))
        return S.union_all(strips).intersection(inlay)
    broad = bars(-12, .53)
    narrow = bars(-13, .298).difference(broad)
    # Keep an explicit polygon per dark cell: rings then come from the same
    # metre-aligned repeat, even for cells cut short by an oblique edge.
    gray = broad.union(edge)
    dark = outer.difference(gray).difference(narrow).difference(foundation)
    assert rotate(footprint, AZIMUTH, origin=(0, 0)).contains(outer)
    asphalt = footprint.difference(rotate(outer, -AZIMUTH, origin=(0, 0)))
    # Node all shared edges *before* rounding into the city coordinate format.
    # Otherwise T-junctions at the intersections leave slivers of open sky
    # or overlapping coplanar pavement in the foreground.
    shapes = {key: rotate(part, -AZIMUTH, origin=(0, 0)) for key, part in
              [('gray', gray), ('rose', narrow), ('diabase', dark), ('base', foundation)]}
    shapes['asphalt'] = asphalt
    network = S.union_all([part.boundary for part in shapes.values()])
    faces = S.get_parts(S.polygonize([network]))
    result = {'metres': s, 'azimuth': AZIMUTH}
    polygons = []
    for key, shape in shapes.items():
        S.prepare(shape)
        result[key] = [rings(p) for p in faces if shape.contains(p.representative_point())]
        polygons.extend(S.Polygon(p[0], p[1:]) for p in result[key])
    assert S.coverage_is_valid(polygons)
    assert S.coverage_union_all(polygons).equals(footprint)
    return result


if __name__ == '__main__':
    source = json.loads(gzip.decompress((ROOT/'square.bin').read_bytes()))
    square = S.union_all([S.Polygon(p[0], p[1:]) for p in source])
    output = build(square)
    raw = json.dumps(output, separators=(',', ':')).encode()
    file = ROOT/'square-paving.bin'
    file.write_bytes(gzip.compress(raw, compresslevel=9, mtime=0))
    print(file.name, file.stat().st_size, 'bytes;', len(output['diabase']), 'dark fields including borders')
