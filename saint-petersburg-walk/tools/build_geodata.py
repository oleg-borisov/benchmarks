"""Rebuild the ODbL-derived map. Python 3.10+ and Shapely 2.1.2."""
import argparse
import collections
import hashlib
import time
import urllib.request
from osm_base import CORE, Extract, box, coords, xy, elements, rings, dump, number, Point, LineString, Polygon

SOURCES = {
    'west':'map?bbox=30.292,59.928,30.315,59.948',
    'east':'map?bbox=30.315,59.928,30.340,59.948',
    **{f'r{i}':f'relation/{i}/full' for i in [1201708,2599821,1114249,3298111,72500,1201709,1648987,1576203,15750440]}
}
URL = 'https://api.openstreetmap.org/api/0.6/'
CLIP = box(*xy(30.294,59.947),*xy(30.338,59.929))
DEFAULT_WIDTH = {
    'primary':13.5,'secondary':10,'tertiary':8.5,'unclassified':7,'residential':6,
    'living_street':5.5,'service':3.3,'primary_link':5.0,'secondary_link':4.5,
    'tertiary_link':4.0,'footway':2.1,'pedestrian':6,'path':1.5,'steps':2.5,'road':6,
}

def add(o,**fields):
    o.update({key:v for key,v in fields.items() if v is not None and v is not False and v!=''})
    return o

def polygon_type(t):
    if t.get('natural')=='water' or t.get('waterway')=='riverbank': return 'water'
    if t.get('man_made') in ('bridge','pier'): return 'bridge'
    if t.get('place')=='square': return 'square'
    if t.get('natural') in ('wood','scrub','shrubbery') or t.get('landuse')=='forest': return 'forest'
    if t.get('leisure') in ('park','garden'): return t['leisure']
    if (t.get('natural')=='grassland' or t.get('landuse') in ('grass','flowerbed','recreation_ground')
           or t.get('leisure') in ('common','playground','recreation_ground')): return 'grass'
    if t.get('natural')=='beach': return 'sand'
    if t.get('amenity')=='parking' and t.get('parking','surface')=='surface': return 'parking'
    if 'area:highway' in t or (t.get('area')=='yes' and 'highway' in t): return 'paved'

def build(d,out):
    buildings=[]; areas=[]; roads=[]; props=[]
    for i,t in sorted(d.polygons()):
        is_building=t.get('building') not in (None,'no','construction','bridge')
        kind = polygon_type(t)
        if not (is_building or kind): continue
        if t.get('location')=='underground' or (number(t.get('layer')) or 0)<0: continue
        raw=d.area(i)
        if raw.is_empty or not raw.intersects(CLIP): continue
        geom=raw if is_building else raw.intersection(CLIP)
        for part,p in enumerate(elements(geom)):
            if p.area<1: continue
            # Preserve alignment on shared walls and banks. Simplify only decorative planting patches.
            if kind in ('forest','grass','garden','park') and not is_building:
                p=p.simplify(0.10,preserve_topology=True)
            data=add({'id':i,'rings':rings(p)},name=t.get('name:ru',t.get('name')))
            if is_building:
                add(data,type=t['building'],height=number(t.get('height')),levels=number(t.get('building:levels')),
                    minHeight=number(t.get('min_height')),minLevel=number(t.get('building:min_level')),
                    material=t.get('building:material'),color=t.get('building:colour'),
                    roof=t.get('roof:shape'),roofColor=t.get('roof:colour'),roofMaterial=t.get('roof:material'),
                    street=t.get('addr:street'),number=t.get('addr:housenumber'))
                buildings.append(data)
            else:
                add(data,type=kind,surface=t.get('surface'),pier=t.get('man_made')=='pier')
                areas.append(data)
    for i,(nodes,t) in sorted(d.ways.items()):
        kind=t.get('highway')
        if kind not in DEFAULT_WIDTH or t.get('area')=='yes' or len(nodes)<2:continue
        if t.get('indoor')=='yes' or t.get('location')=='underground' or t.get('tunnel')=='yes':continue
        if (number(t.get('layer')) or 0)<0:continue
        width=number(t.get('width'))
        if not width or width<=0:
            lanes=number(t.get('lanes'))
            width=max(3.2,lanes*3.1+0.5) if lanes else DEFAULT_WIDTH[kind]
        for line in elements(LineString(d.line(i)).intersection(CLIP),'LineString'):
            if line.length<0.1:continue
            add_obj=add(dict(id='w'+i,type=kind,path=coords(line.coords),width=round(width,2)),
                name=t.get('name:ru',t.get('name')),bridge=t.get('bridge') not in (None,'no'),
                tunnel=t.get('tunnel')=='building_passage', surface=t.get('surface'))
            roads.append(add_obj)
    for i,t in sorted(d.node_tags.items()):
        kind=None
        if t.get('natural')=='tree':kind='tree'
        elif t.get('amenity') in ('bench','fountain','waste_basket'): kind=t['amenity']
        elif t.get('highway') in ('street_lamp','traffic_signals','bus_stop'):kind=t['highway']
        if not kind or not CLIP.contains(Point(d.nodes[i])):continue
        x,z=d.nodes[i]
        props.append(add(dict(id='n'+i,type=kind,x=round(x,2),z=round(z,2)),name=t.get('name'),height=number(t.get('height')),direction=number(t.get('direction'))))
    for i,t in sorted(d.polygons()):
        if t.get('amenity')!='fountain':continue
        p=d.area(i)
        if not p.is_empty and CLIP.contains(p.centroid):
            props.append(add(dict(id=i,type='fountain',x=round(p.centroid.x,2),z=round(p.centroid.y,2)),name=t.get('name')))
    for name,group in [('buildings',buildings),('roads',roads),('areas',areas),('props',props)]:
        dump(out/(name+'.json'),group)
        print(collections.Counter(o['type'] for o in group).most_common(20))
    for key in ('height','levels','color','material','roofColor','street'):
        print('buildings with '+key,sum(key in b for b in buildings))

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--download',action='store_true',help='Fetch missing files once. Not used by the browser.')
    parser.add_argument('--cache',type=type(CORE),default=CORE/'raw')
    parser.add_argument('--output',type=type(CORE),default=CORE/'data')
    args=parser.parse_args()
    args.cache.mkdir(parents=True,exist_ok=True)
    d=Extract()
    for part,endpoint in SOURCES.items():
        p=args.cache/(part+'.osm')
        if not p.exists() and args.download:
            req=urllib.request.Request(URL+endpoint,headers={'User-Agent':'PetersburgWalk geodata build/1.0 (github.com/oleg-borisov/benchmarks)'})
            with urllib.request.urlopen(req,timeout=120) as resp: content=resp.read()
            if b'</osm>' not in content[-64:]:raise ValueError('incomplete response for '+part)
            p.write_bytes(content)
            time.sleep(2)
        print(part,hashlib.sha256(p.read_bytes()).hexdigest())
        d.read(p)
    build(d,args.output)

if __name__=='__main__':main()
