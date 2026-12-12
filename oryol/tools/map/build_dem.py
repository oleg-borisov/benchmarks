#!/usr/bin/env python3
"""Extract the native Copernicus GLO-30 DSM for Oryol; requires Pillow with libtiff."""
from argparse import ArgumentParser
from datetime import datetime, timezone
from hashlib import sha256
from io import BytesIO
from math import floor, ceil
from pathlib import Path
from PIL import Image

from build_map import ROOT, BOUNDS, ORIGIN, XSCALE, ZSCALE, get, write_json

TILE = 'Copernicus_DSM_COG_10_N52_00_E036_00_DEM'
URL = f'https://copernicus-dem-30m.s3.amazonaws.com/{TILE}/{TILE}.tif'
LICENSE = ('https://dataspace.copernicus.eu/explore-data/data-collections/'
           'copernicus-contributing-missions/collections-description/COP-DEM')
PRODUCT = 'Copernicus WorldDEM-30'
RIGHTS = ('© DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 '
          'provided under COPERNICUS by the European Union and ESA; all rights reserved.')
CREDIT = f'produced using {PRODUCT} {RIGHTS}'


def extract(raw, date):
    with Image.open(BytesIO(raw)) as im:
        if im.size != (2400, 3600) or im.mode != 'F':
            raise ValueError('Unexpected source dimensions or sample type')
        # RasterPixelIsPoint: the tie point is a grid sample, not the corner of a pixel.
        a, b, _, west, north, _ = im.tag_v2[33922]
        east_step, south_step, _ = im.tag_v2[33550]
        if (a, b, west, north) != (0, 0, 36, 53):
            raise ValueError('Unexpected GeoTIFF tie point')
        dx, dz = east_step * XSCALE, south_step * ZSCALE
        xstart, zstart = (west - ORIGIN[1]) * XSCALE, (ORIGIN[0] - north) * ZSCALE
        xmin, zmin, xmax, zmax = BOUNDS
        i0, i1 = floor((xmin - xstart) / dx) - 8, ceil((xmax - xstart) / dx) + 8
        j0, j1 = floor((zmin - zstart) / dz) - 8, ceil((zmax - zstart) / dz) + 8
        if not (0 <= i0 < i1 < im.width and 0 <= j0 < j1 < im.height):
            raise ValueError('Target lies outside tile')
        px = im.load()
        values = [round(px[i, j], 2) for j in range(j0, j1 + 1) for i in range(i0, i1 + 1)]
        if not all(100 < h < 300 for h in values):
            raise ValueError('Missing or out-of-range surface sample')
    return {
        'meta': {'source': URL, 'retrieved': date, 'sourceSha256': sha256(raw).hexdigest(),
                 'credit': CREDIT, 'licenseUrl': LICENSE, 'product': 'Copernicus DEM GLO-30 DSM',
                 'origin': ORIGIN, 'units': 'm', 'x': 'east', 'z': 'south',
                 'note': 'Reflecting surface, not bare ground. Values indexed h[j*nx+i].'},
        'x0': round(xstart + i0 * dx, 2), 'z0': round(zstart + j0 * dz, 2),
        'dx': round(dx, 8), 'dz': round(dz, 8),
        'nx': i1 - i0 + 1, 'nz': j1 - j0 + 1,
        'h': values
    }


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--tif', type=Path, help='Use a previously downloaded source tile')
    parser.add_argument('--date', help='UTC retrieval date for the provided source (YYYY-MM-DD)')
    parser.add_argument('--out', type=Path, default=ROOT/'data'/'dem.json')
    args = parser.parse_args()
    data = extract(args.tif.read_bytes() if args.tif else get(URL),
                   args.date or datetime.now(timezone.utc).date().isoformat())
    print({k:v for k,v in data.items() if k not in ('meta','h')})
    print('DSM range:', min(data['h']), '..', max(data['h']))
    write_json(args.out, data)


if __name__ == '__main__':
    main()
