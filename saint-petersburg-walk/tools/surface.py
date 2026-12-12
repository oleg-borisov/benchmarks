"""Resolve shoreline, bridge decks and paved regions before display (Shapely >= 2.1).
Run after build_geodata.py. ODbL 1.0; see GEODATA.md.
"""
import json, gzip
from pathlib import Path
import shapely as S
from osm_base import CORE, elements, rings

data = CORE/'data'
def load(name): return json.loads((data/(name+'.json')).read_text())
def group(geoms):
    return S.union_all(geoms,grid_size=.03) if geoms else S.Polygon()
def polygon(r): return S.make_valid(S.Polygon(r[0],r[1:]))
land = S.box(-1220,-887,1241,1119)
named = {k:[] for k in ('bridge','asphalt','foot','square','lawn','sidewalk','water')}
for a in load('areas'):
    typ=a['type']
    if typ=='square' and a['id']!='r1947508': continue
    idx = {'paved':'foot','parking':'asphalt','park':'lawn','garden':'lawn','grass':'lawn','forest':'lawn'}.get(typ,typ)
    if idx in named: named[idx].append(polygon(a['rings']))
for a in load('roads'):
    ln = S.LineString(a['path'])
    ix = 'foot' if a['type'] in ('path','footway','steps','pedestrian') else 'asphalt'
    # OSM ways are centre lines; widths are from tags/lanes or explicit fallbacks.
    width=max(.5,min(38,a['width']))
    poly=ln.buffer(width/2,quad_segs=2)
    named[ix].append(poly)
    if a.get('bridge'):named['bridge'].append(poly)
water=group(named['water'])
bridge=group(named['bridge'])
land=land.difference(water,grid_size=.03).union(bridge,grid_size=.03).buffer(0)
surfaces={}
for key in ['square','asphalt','foot','lawn','sidewalk']:
    print("bake",key, land.geom_type)
    geom=land if key=='sidewalk' else group(named[key]).intersection(land,grid_size=.03)
    geom=geom.buffer(0)
    surfaces[key]=geom
    land=land.difference(geom,grid_size=.03).buffer(0)
surfaces['bank']=water
surfaces['bridge']=bridge
# Clipping into local chunks reduces triangulation cost and stops a single
# distant road holding all city geometry inside the view frustum.
outdir=CORE/'public'/'data'
outdir.mkdir(exist_ok=True,parents=True)
for key,geom in surfaces.items():
    out=[]
    if key in ['bank','bridge']:
        out=[rings(p) for p in elements(geom) if p.area>.7]
    else:
        for i in range(-1300,1300,260):
            for j in range(-1040,1300,260):
                box=S.box(i,j,i+260,j+260)
                tile=geom.intersection(box,grid_size=.03)
                for p in elements(tile):
                    if p.area>.16: out.append(rings(p))
    raw = json.dumps(out,separators=(',',':')).encode()
    file=outdir/(key+'.bin')
    file.write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
    print(key,len(out),len(raw),file.stat().st_size)
