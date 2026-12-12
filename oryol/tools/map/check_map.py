#!/usr/bin/env python3
"""Offline consistency checks for the packaged vectors and surface elevations."""
from argparse import ArgumentParser
from json import loads
from math import dist, isfinite
from pathlib import Path
from build_map import ROOT, BOUNDS, ORIGIN, CATEGORIES, ODBL, inside, touches


def vertex_ok(p):
    return len(p) == 2 and all(isfinite(x) and round(x, 2) == x for x in p)


def check_ring(ring, fid):
    assert len(set(map(tuple, ring))) >= 3, fid
    assert ring[0] != ring[-1] and all(map(vertex_ok, ring)), fid
    area2 = sum(a*d-b*c for (a,b), (c,d) in zip(ring, ring[1:]+ring[:1]))
    assert abs(area2) > 0.01, fid


def verify(osm, dem):
    assert osm['meta']['origin'] == dem['meta']['origin'] == list(ORIGIN)
    assert osm['meta']['bounds'] == list(BOUNDS)
    assert osm['meta']['licenseUrl'] == ODBL
    assert 'Copernicus' in dem['meta']['credit']
    for group in CATEGORIES:
        assert len(osm[group]) == len({row['id'] for row in osm[group]})
        for row in osm[group]:
            fid, p, tags = row['id'], row['p'], row['t']
            assert fid[0] in 'nwr' and tags and all(isinstance(s, str) for s in tags.values()), fid
            if group == 'points':
                assert vertex_ok(p) and touches([p]), fid
            elif group == 'ways':
                assert len(p) >= 2 and all(map(vertex_ok, p)) and touches(p), fid
                assert all(a != b for a,b in zip(p,p[1:])), fid
            else:
                check_ring(p, fid)
                assert touches(p + [p[0]], True), fid
                for hole in row.get('holes', []):
                    check_ring(hole, fid)
                    assert inside(hole[0], p), fid
    features = {w['id']: w for group in CATEGORIES for w in osm[group]}
    assert features['w33918324']['t']['place'] == 'square'
    assert features['w102397038']['t']['building'] == 'church'
    assert features['r1393157']['holes']
    assert features['w33918328']['p'][0] == features['w33918329']['p'][-1]
    assert features['w33918329']['p'][0] == features['w1132715235']['p'][-1]
    assert features['n1914662175']['p'] in features['w181023086']['p']
    assert features['w181023082']['t']['waterway'] == 'waterfall'
    for axis, deck in [('w33918329','w1132715237'), ('w33918330','w1133543599')]:
        assert features[axis]['t']['bridge'] == 'yes'
        assert features[deck]['t']['man_made'] == 'bridge'
        points = features[axis]['p']
        length = sum(map(dist, points, points[1:]))
        print(f'{axis}: {length:.2f} m')
    assert dem['nx'] * dem['nz'] == len(dem['h'])
    for k, lo, hi in [('x', BOUNDS[0], BOUNDS[2]), ('z', BOUNDS[1], BOUNDS[3])]:
        assert dem[k+'0'] < lo and dem[k+'0'] + (dem['n'+k]-1)*dem['d'+k] > hi
    assert all(100 < h < 300 for h in dem['h'])
    print(f"OK: {sum(len(osm[c]) for c in CATEGORIES)} vector features, {len(dem['h'])} DSM samples")


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--dir', type=Path, default=ROOT/'data')
    args = parser.parse_args()
    verify(*(loads((args.dir/f'{key}.json').read_text(encoding='utf-8')) for key in ('map','dem')))
